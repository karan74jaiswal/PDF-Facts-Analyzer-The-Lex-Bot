from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from pypdf import PdfReader
import io
import re
import logging
from datetime import datetime
import json
import os
from dataclasses import dataclass
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()


# Configure logging
logging.basicConfig(
    level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="PDF Facts Analyzer API",
    description="Extract structured facts from PDF documents using AI",
    version="1.0.0",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Data models
class FactPointer(BaseModel):
    """A pointer/instruction for fact extraction"""

    id: str = Field(..., description="Unique identifier for this pointer")
    instruction: str = Field(
        ..., description="The fact to extract, e.g., 'List all dates'"
    )


class TextSnippet(BaseModel):
    """A snippet of text extracted from the PDF"""

    text: str
    page: int
    char_start: int
    char_end: int
    context: Optional[str] = None
    confidence: Optional[float] = None


class FactResult(BaseModel):
    """Result for a single fact pointer"""

    pointer_id: str
    instruction: str
    snippets: List[TextSnippet]
    rationale: str
    success: bool
    error: Optional[str] = None


class AnalysisResponse(BaseModel):
    """Complete analysis response"""

    document_name: str
    total_pages: int
    processing_time: float
    results: List[FactResult]


@dataclass
class PDFPage:
    """Represents a page in the PDF with text and metadata"""

    number: int
    text: str
    char_offset: int


class PDFProcessor:
    """Handles PDF text extraction with position tracking"""

    @staticmethod
    def extract_text_with_positions(pdf_file: bytes) -> List[PDFPage]:
        """Extract text from PDF with page and character position tracking"""
        try:
            pdf_reader = PdfReader(io.BytesIO(pdf_file))
            pages = []
            char_offset = 0

            for page_num, page in enumerate(pdf_reader.pages, start=1):
                text = page.extract_text()
                pages.append(
                    PDFPage(number=page_num, text=text, char_offset=char_offset)
                )
                char_offset += len(text)

            logger.info(f"Extracted {len(pages)} pages, total chars: {char_offset}")
            return pages

        except Exception as e:
            logger.error(f"PDF extraction failed: {str(e)}")
            raise HTTPException(
                status_code=400, detail=f"Failed to extract PDF text: {str(e)}"
            )


class LLMAnalyzer:
    """Uses LLM to intelligently extract facts from text"""

    def __init__(self):
        # Initialize OpenAI API (can also support OpenAI)
        api_key = os.getenv("OPENAI_API_KEY", "")
        if api_key:
            self.client = OpenAI()
            self.use_llm = True
            logger.info("LLM analyzer initialized with OpenAI")
        else:
            self.use_llm = False
            logger.warning("No API key found, using rule-based extraction")

    def analyze_fact(self, instruction: str, pages: List[PDFPage]) -> Dict[str, Any]:
        """Analyze document to extract requested fact"""

        # Combine all text with page markers
        full_text = "\n\n".join(
            [f"[PAGE {page.number}]\n{page.text}" for page in pages]
        )

        if self.use_llm:
            return self._llm_extract(instruction, full_text, pages)
        else:
            return self._rule_based_extract(instruction, full_text, pages)

    def _llm_extract(
        self, instruction: str, full_text: str, pages: List[PDFPage]
    ) -> Dict[str, Any]:
        """Use OpenAI to extract facts intelligently"""

        prompt = f"""You are analyzing a PDF document to extract specific facts.

Document Content:
{full_text[:15000]}  # Limit for token efficiency

Task: {instruction}

Please analyze the document and return a JSON response with:
{{
    "found": true/false,
    "snippets": [
        {{"text": "extracted text", "page": page_number, "context": "surrounding context"}},
        ...
    ],
    "rationale": "Brief explanation of what you found and why"
}}

If the requested information is not found, set "found" to false and explain in rationale.
Return ONLY valid JSON, no other text."""

        try:
            message = self.client.chat.completions.create(
                model="gpt-4.1",
                max_tokens=2000,
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
            )

            response_text = message.choices[0].message.content

            # Parse JSON from response
            # Handle markdown code blocks if present
            if "```json" in response_text:
                response_text = (
                    response_text.split("```json")[1].split("```")[0].strip()
                )
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0].strip()

            result = json.loads(response_text)

            # Enrich snippets with character positions
            enriched_snippets = []
            for snippet in result.get("snippets", []):
                page_num = snippet.get("page", 1)
                text = snippet.get("text", "")

                # Find position in original text
                page = next((p for p in pages if p.number == page_num), None)
                if page:
                    start_idx = page.text.find(text)
                    if start_idx != -1:
                        enriched_snippets.append(
                            {
                                "text": text,
                                "page": page_num,
                                "char_start": page.char_offset + start_idx,
                                "char_end": page.char_offset + start_idx + len(text),
                                "context": snippet.get("context", ""),
                                "confidence": 0.9,
                            }
                        )

            return {
                "success": result.get("found", False),
                "snippets": enriched_snippets,
                "rationale": result.get("rationale", "Analysis complete"),
            }

        except Exception as e:
            logger.error(f"LLM extraction failed: {str(e)}")
            return self._rule_based_extract(instruction, full_text, pages)

    def _rule_based_extract(
        self, instruction: str, full_text: str, pages: List[PDFPage]
    ) -> Dict[str, Any]:
        """Fallback rule-based extraction for common patterns"""

        snippets = []
        rationale = "Using pattern-based extraction"

        instruction_lower = instruction.lower()

        # Date extraction
        if any(word in instruction_lower for word in ["date", "when", "time"]):
            date_pattern = r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4}\b"
            snippets = self._find_pattern(date_pattern, pages)
            rationale = f"Found {len(snippets)} date(s) using pattern matching"

        # Email extraction
        elif "email" in instruction_lower or "contact" in instruction_lower:
            email_pattern = r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b"
            snippets = self._find_pattern(email_pattern, pages)
            rationale = f"Found {len(snippets)} email address(es)"

        # Amount/price extraction
        elif any(
            word in instruction_lower
            for word in ["amount", "price", "cost", "value", "total"]
        ):
            amount_pattern = r"\$[\d,]+(?:\.\d{2})?|\b\d+(?:,\d{3})*(?:\.\d{2})?\s*(?:USD|dollars?)\b"
            snippets = self._find_pattern(amount_pattern, pages)
            rationale = f"Found {len(snippets)} monetary value(s)"

        # Name extraction (basic - looks for capitalized phrases)
        elif any(
            word in instruction_lower for word in ["name", "who", "person", "signed"]
        ):
            name_pattern = r"\b[A-Z][a-z]+ [A-Z][a-z]+(?:\s[A-Z][a-z]+)?\b"
            snippets = self._find_pattern(name_pattern, pages)
            rationale = f"Found {len(snippets)} potential name(s)"

        # General keyword search
        else:
            keywords = [word for word in instruction_lower.split() if len(word) > 3]
            for keyword in keywords[:3]:  # Limit to 3 keywords
                snippets.extend(self._find_keyword_context(keyword, pages))
            rationale = f"Found {len(snippets)} occurrence(s) of related terms"

        return {
            "success": len(snippets) > 0,
            "snippets": snippets[:10],  # Limit results
            "rationale": rationale,
        }

    def _find_pattern(self, pattern: str, pages: List[PDFPage]) -> List[Dict[str, Any]]:
        """Find regex pattern across all pages"""
        snippets = []

        for page in pages:
            for match in re.finditer(pattern, page.text, re.IGNORECASE):
                start, end = match.span()
                context_start = max(0, start - 50)
                context_end = min(len(page.text), end + 50)

                snippets.append(
                    {
                        "text": match.group(),
                        "page": page.number,
                        "char_start": page.char_offset + start,
                        "char_end": page.char_offset + end,
                        "context": page.text[context_start:context_end],
                        "confidence": 0.7,
                    }
                )

        return snippets

    def _find_keyword_context(
        self, keyword: str, pages: List[PDFPage]
    ) -> List[Dict[str, Any]]:
        """Find keyword with surrounding context"""
        snippets = []

        for page in pages:
            start = 0
            while True:
                idx = page.text.lower().find(keyword.lower(), start)
                if idx == -1:
                    break

                context_start = max(0, idx - 100)
                context_end = min(len(page.text), idx + 100)
                snippet_start = max(0, idx - 20)
                snippet_end = min(len(page.text), idx + len(keyword) + 20)

                snippets.append(
                    {
                        "text": page.text[snippet_start:snippet_end].strip(),
                        "page": page.number,
                        "char_start": page.char_offset + snippet_start,
                        "char_end": page.char_offset + snippet_end,
                        "context": page.text[context_start:context_end],
                        "confidence": 0.5,
                    }
                )

                start = idx + 1
                if len(snippets) >= 5:  # Limit per keyword
                    break

        return snippets


# Initialize services
pdf_processor = PDFProcessor()
llm_analyzer = LLMAnalyzer()


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "PDF Facts Analyzer API",
        "version": "1.0.0",
        "llm_enabled": llm_analyzer.use_llm,
    }


@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_pdf(file: UploadFile = File(...), pointers: str = Form(...)):
    """
    Main endpoint: Analyze PDF and extract facts based on pointers

    Args:
        file: PDF file upload
        pointers: JSON string of fact pointers

    Returns:
        Analysis results with extracted snippets for each pointer
    """
    start_time = datetime.now()

    try:
        # Validate file type
        if not file.filename.endswith(".pdf"):
            raise HTTPException(status_code=400, detail="File must be a PDF")

        # Parse pointers
        try:
            pointers_list = json.loads(pointers)
            fact_pointers = [FactPointer(**p) for p in pointers_list]
        except json.JSONDecodeError:
            raise HTTPException(
                status_code=400, detail="Invalid JSON in pointers field"
            )

        # Read PDF
        pdf_content = await file.read()
        logger.info(f"Processing PDF: {file.filename}, size: {len(pdf_content)} bytes")

        # Extract text with positions
        pages = pdf_processor.extract_text_with_positions(pdf_content)

        # Analyze each pointer
        results = []
        for pointer in fact_pointers:
            logger.info(f"Analyzing pointer: {pointer.instruction}")

            try:
                analysis = llm_analyzer.analyze_fact(pointer.instruction, pages)

                results.append(
                    FactResult(
                        pointer_id=pointer.id,
                        instruction=pointer.instruction,
                        snippets=[TextSnippet(**s) for s in analysis["snippets"]],
                        rationale=analysis["rationale"],
                        success=analysis["success"],
                    )
                )
            except Exception as e:
                logger.error(f"Error analyzing pointer {pointer.id}: {str(e)}")
                results.append(
                    FactResult(
                        pointer_id=pointer.id,
                        instruction=pointer.instruction,
                        snippets=[],
                        rationale="",
                        success=False,
                        error=str(e),
                    )
                )

        processing_time = (datetime.now() - start_time).total_seconds()

        return AnalysisResponse(
            document_name=file.filename,
            total_pages=len(pages),
            processing_time=processing_time,
            results=results,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


def main():
    print("Hello from backend!")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)


if __name__ == "__main__":
    main()

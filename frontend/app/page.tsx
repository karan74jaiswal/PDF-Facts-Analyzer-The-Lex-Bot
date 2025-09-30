"use client";

import { useState } from "react";
import { FileUpload } from "@/components/FileUpload";
import { PointerInput } from "@/components/PointerInput";
import { ResultsDisplay } from "@/components/ResultsDisplay";
import { Loader2, FileText, Sparkles } from "lucide-react";

interface FactPointer {
  id: string;
  instruction: string;
}

interface TextSnippet {
  text: string;
  page: number;
  char_start: number;
  char_end: number;
  context?: string;
  confidence?: number;
}

interface FactResult {
  pointer_id: string;
  instruction: string;
  snippets: TextSnippet[];
  rationale: string;
  success: boolean;
  error?: string;
}

interface AnalysisResponse {
  document_name: string;
  total_pages: number;
  processing_time: number;
  results: FactResult[];
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [pointers, setPointers] = useState<FactPointer[]>([
    { id: "1", instruction: "List all dates mentioned in the document" },
    { id: "2", instruction: "Who are the signatories or parties involved?" },
    {
      id: "3",
      instruction: "What is the total contract value or monetary amount?",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!file) {
      setError("Please upload a PDF file");
      return;
    }

    if (pointers.length === 0) {
      setError("Please add at least one fact pointer");
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("pointers", JSON.stringify(pointers));

      const response = await fetch("http://localhost:8000/analyze", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Analysis failed");
      }

      const data: AnalysisResponse = await response.json();
      setResults(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10 shadow-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                PDF Facts Analyzer
              </h1>
              <p className="text-sm text-slate-600">
                AI-powered document intelligence
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-7xl">
        {/* Introduction Card */}
        <div className="mb-8 p-6 bg-white rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-blue-100 rounded-xl">
              <Sparkles className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 mb-2">
                How it works
              </h2>
              <p className="text-slate-600 leading-relaxed">
                Upload any PDF document and define the facts you want to
                extract. Our AI-powered system will intelligently locate,
                extract, and present the information with precise page numbers
                and character positions.
              </p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Panel - Input */}
          <div className="space-y-6">
            {/* File Upload */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                1. Upload Document
              </h3>
              <FileUpload file={file} onFileChange={setFile} />
            </div>

            {/* Fact Pointers */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                2. Define Fact Pointers
              </h3>
              <PointerInput
                pointers={pointers}
                onPointersChange={setPointers}
              />
            </div>

            {/* Analyze Button */}
            <button
              onClick={handleAnalyze}
              disabled={loading || !file}
              className="w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Analyze Document
                </>
              )}
            </button>

            {/* Error Display */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-red-800 text-sm font-medium">{error}</p>
              </div>
            )}
          </div>

          {/* Right Panel - Results */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              3. Extraction Results
            </h3>
            {!results && !loading && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                  <FileText className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-slate-500 text-sm">
                  Results will appear here after analysis
                </p>
              </div>
            )}
            {loading && (
              <div className="flex flex-col items-center justify-center py-16">
                <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                <p className="text-slate-600 font-medium">
                  Processing document...
                </p>
                <p className="text-slate-500 text-sm mt-2">
                  This may take a few moments
                </p>
              </div>
            )}
            {results && <ResultsDisplay results={results} />}
          </div>
        </div>

        {/* Footer Stats */}
        {results && (
          <div className="mt-8 p-6 bg-white rounded-2xl shadow-sm border border-slate-200">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">
                  {results.total_pages}
                </div>
                <div className="text-sm text-slate-600">Pages Analyzed</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-indigo-600">
                  {results.results.filter((r) => r.success).length}/
                  {results.results.length}
                </div>
                <div className="text-sm text-slate-600">Facts Found</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600">
                  {results.processing_time.toFixed(2)}s
                </div>
                <div className="text-sm text-slate-600">Processing Time</div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

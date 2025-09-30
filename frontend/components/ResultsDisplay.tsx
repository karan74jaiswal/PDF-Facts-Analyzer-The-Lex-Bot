"use client";

import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronRight,
  MapPin,
  FileText,
} from "lucide-react";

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

interface ResultsDisplayProps {
  results: AnalysisResponse;
}

export function ResultsDisplay({ results }: ResultsDisplayProps) {
  const [expandedResults, setExpandedResults] = useState<Set<string>>(
    new Set()
  );
  const [expandedSnippets, setExpandedSnippets] = useState<Set<string>>(
    new Set()
  );

  const toggleResult = (id: string) => {
    const newExpanded = new Set(expandedResults);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedResults(newExpanded);
  };

  const toggleSnippet = (key: string) => {
    const newExpanded = new Set(expandedSnippets);
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpandedSnippets(newExpanded);
  };

  return (
    <div className="space-y-3 max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
      {results.results.map((result) => {
        const isExpanded = expandedResults.has(result.pointer_id);

        return (
          <div
            key={result.pointer_id}
            className="border border-slate-200 rounded-xl overflow-hidden bg-white hover:shadow-sm transition-shadow"
          >
            {/* Header */}
            <button
              onClick={() => toggleResult(result.pointer_id)}
              className="w-full px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors text-left"
            >
              <div className="pt-0.5 flex-shrink-0">
                {result.success ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-500" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 leading-snug">
                  {result.instruction}
                </p>
                <div className="flex items-center gap-3 mt-1.5">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      result.success
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {result.success
                      ? `${result.snippets.length} found`
                      : "Not found"}
                  </span>
                  {result.success && result.snippets.length > 0 && (
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Pages{" "}
                      {[...new Set(result.snippets.map((s) => s.page))].join(
                        ", "
                      )}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-1 flex-shrink-0">
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                )}
              </div>
            </button>

            {/* Expanded Content */}
            {isExpanded && (
              <div className="px-4 pb-4 border-t border-slate-100 bg-slate-50/50">
                {/* Rationale */}
                <div className="mt-3 mb-3 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                  <p className="text-xs font-medium text-blue-900 mb-1">
                    Analysis
                  </p>
                  <p className="text-sm text-blue-800 leading-relaxed">
                    {result.rationale}
                  </p>
                </div>

                {/* Snippets */}
                {result.snippets.length > 0 ? (
                  <div className="space-y-2">
                    {result.snippets.map((snippet, idx) => {
                      const snippetKey = `${result.pointer_id}-${idx}`;
                      const isSnippetExpanded =
                        expandedSnippets.has(snippetKey);

                      return (
                        <div
                          key={idx}
                          className="bg-white border border-slate-200 rounded-lg overflow-hidden"
                        >
                          {/* Snippet Header */}
                          <div className="px-3 py-2 flex items-center justify-between bg-slate-50">
                            <div className="flex items-center gap-2 text-xs text-slate-600">
                              <FileText className="w-3.5 h-3.5" />
                              <span className="font-medium">
                                Page {snippet.page}
                              </span>
                              <span className="text-slate-400">•</span>
                              <span>
                                Pos {snippet.char_start}-{snippet.char_end}
                              </span>
                              {snippet.confidence && (
                                <>
                                  <span className="text-slate-400">•</span>
                                  <span
                                    className={`font-medium ${
                                      snippet.confidence > 0.8
                                        ? "text-green-600"
                                        : snippet.confidence > 0.6
                                        ? "text-yellow-600"
                                        : "text-orange-600"
                                    }`}
                                  >
                                    {(snippet.confidence * 100).toFixed(0)}%
                                    confidence
                                  </span>
                                </>
                              )}
                            </div>

                            {snippet.context && (
                              <button
                                onClick={() => toggleSnippet(snippetKey)}
                                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                              >
                                {isSnippetExpanded ? "Hide" : "Show"} context
                              </button>
                            )}
                          </div>

                          {/* Snippet Text */}
                          <div className="px-3 py-3">
                            <p className="text-sm text-slate-900 font-medium leading-relaxed">
                              &quot;{snippet.text}&quot;
                            </p>
                          </div>

                          {/* Context (expandable) */}
                          {isSnippetExpanded && snippet.context && (
                            <div className="px-3 pb-3 pt-0">
                              <div className="p-3 bg-slate-50 rounded border border-slate-200">
                                <p className="text-xs font-medium text-slate-600 mb-2">
                                  Surrounding Context:
                                </p>
                                <p className="text-xs text-slate-700 leading-relaxed">
                                  {snippet.context}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center">
                    <p className="text-sm text-slate-500">
                      {result.error ||
                        "No matching information found in the document"}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

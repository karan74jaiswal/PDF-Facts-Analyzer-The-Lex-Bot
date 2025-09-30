"use client";

import { Plus, Trash2, GripVertical } from "lucide-react";

interface FactPointer {
  id: string;
  instruction: string;
}

interface PointerInputProps {
  pointers: FactPointer[];
  onPointersChange: (pointers: FactPointer[]) => void;
}

export function PointerInput({
  pointers,
  onPointersChange,
}: PointerInputProps) {
  const addPointer = () => {
    const newPointer: FactPointer = {
      id: Date.now().toString(),
      instruction: "",
    };
    onPointersChange([...pointers, newPointer]);
  };

  const updatePointer = (id: string, instruction: string) => {
    onPointersChange(
      pointers.map((p) => (p.id === id ? { ...p, instruction } : p))
    );
  };

  const removePointer = (id: string) => {
    if (pointers.length > 1) {
      onPointersChange(pointers.filter((p) => p.id !== id));
    }
  };

  const suggestions = [
    "List all dates mentioned in the document",
    "Who are the signatories or parties involved?",
    "What is the total contract value or monetary amount?",
    "Extract all email addresses and phone numbers",
    "What is the effective date of this agreement?",
    "List all company names mentioned",
    "What are the key terms and conditions?",
    "Find all addresses and locations",
  ];

  return (
    <div className="space-y-4">
      {/* Pointers List */}
      <div className="space-y-3">
        {pointers.map((pointer, index) => (
          <div key={pointer.id} className="group relative">
            <div className="flex items-center gap-2">
              <div className="opacity-40 group-hover:opacity-100 transition-opacity">
                <GripVertical className="w-4 h-4 text-slate-400" />
              </div>

              <div className="flex-1">
                <textarea
                  value={pointer.instruction}
                  onChange={(e) => updatePointer(pointer.id, e.target.value)}
                  placeholder={`Fact pointer ${
                    index + 1
                  }: e.g., "List all dates in the document"`}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm text-black"
                  rows={2}
                />
              </div>

              <button
                onClick={() => removePointer(pointer.id)}
                disabled={pointers.length === 1}
                className="opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
                title="Remove pointer"
              >
                <Trash2 className="w-4 h-4 text-red-500 hover:text-red-600" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Button */}
      <button
        onClick={addPointer}
        className="w-full py-2.5 px-4 border-2 border-dashed border-slate-300 rounded-lg text-slate-600 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 transition-all duration-200 flex items-center justify-center gap-2 text-sm font-medium"
      >
        <Plus className="w-4 h-4" />
        Add Another Pointer
      </button>

      {/* Suggestions */}
      <div className="pt-4 border-t border-slate-200">
        <p className="text-xs font-medium text-slate-600 mb-2">
          💡 Suggested pointers:
        </p>
        <div className="flex flex-wrap gap-2">
          {suggestions.slice(0, 4).map((suggestion, index) => (
            <button
              key={index}
              onClick={() => {
                const emptyPointer = pointers.find((p) => !p.instruction);
                if (emptyPointer) {
                  updatePointer(emptyPointer.id, suggestion);
                } else {
                  onPointersChange([
                    ...pointers,
                    {
                      id: Date.now().toString(),
                      instruction: suggestion,
                    },
                  ]);
                }
              }}
              className="px-3 py-1.5 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-700 rounded-full text-xs transition-colors"
            >
              {suggestion.slice(0, 40)}...
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

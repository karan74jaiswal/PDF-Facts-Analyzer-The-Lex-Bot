"use client";

import { useRef } from "react";
import { Upload, File, X } from "lucide-react";

interface FileUploadProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
}

export function FileUpload({ file, onFileChange }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === "application/pdf") {
      onFileChange(selectedFile);
    } else {
      alert("Please select a valid PDF file");
    }
  };

  const handleRemove = () => {
    onFileChange(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {!file ? (
        <button
          onClick={handleClick}
          className="w-full border-2 border-dashed border-slate-300 rounded-xl p-8 hover:border-blue-400 hover:bg-blue-50/50 transition-all duration-200 group"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="p-3 bg-slate-100 rounded-full group-hover:bg-blue-100 transition-colors">
              <Upload className="w-6 h-6 text-slate-600 group-hover:text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">
                Click to upload PDF
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Maximum file size: 10MB
              </p>
            </div>
          </div>
        </button>
      ) : (
        <div className="border border-slate-300 rounded-xl p-4 bg-slate-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="p-2 bg-red-100 rounded-lg flex-shrink-0">
                <File className="w-5 h-5 text-red-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {file.name}
                </p>
                <p className="text-xs text-slate-500">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <button
              onClick={handleRemove}
              className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors flex-shrink-0 ml-2"
              title="Remove file"
            >
              <X className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

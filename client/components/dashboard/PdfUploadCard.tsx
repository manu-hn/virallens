"use client";

import { useRef, useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import { uploadPdfApi, validatePdfFile } from "@/lib/api/documents";

interface PdfUploadCardProps {
  onUploadComplete: (documentId: string, filename: string) => void;
}

export function PdfUploadCard({ onUploadComplete }: PdfUploadCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeUploadLabel, setActiveUploadLabel] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function processFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const validFiles: File[] = [];
    const validationErrors: string[] = [];

    for (const file of files) {
      const validationError = validatePdfFile(file);
      if (validationError) {
        validationErrors.push(`${file.name}: ${validationError}`);
      } else {
        validFiles.push(file);
      }
    }

    if (validationErrors.length > 0 && validFiles.length === 0) {
      setErrorMessage(validationErrors.join(" "));
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setIsUploading(true);
    let uploadedCount = 0;
    const uploadFailures: string[] = [...validationErrors];
    let lastUploadedName = "";

    try {
      for (let index = 0; index < validFiles.length; index += 1) {
        const file = validFiles[index];
        setUploadProgress(0);
        setActiveUploadLabel(
          validFiles.length > 1
            ? `Uploading ${file.name} (${index + 1}/${validFiles.length})...`
            : `Uploading ${file.name}...`
        );

        try {
          const uploadResult = await uploadPdfApi(file, (percent) => {
            setUploadProgress(percent);
          });

          if (
            !uploadResult ||
            typeof uploadResult.documentId !== "string" ||
            !uploadResult.documentId.trim()
          ) {
            throw new ApiClientError(
              "Upload completed without a valid document ID.",
              500,
              { code: "INVALID_UPLOAD_RESPONSE" }
            );
          }

          uploadedCount += 1;
          lastUploadedName = file.name;
          onUploadComplete(uploadResult.documentId, file.name);
        } catch (error) {
          const message =
            error instanceof ApiClientError
              ? error.message
              : "Failed to upload PDF.";
          uploadFailures.push(`${file.name}: ${message}`);
        }
      }

      if (uploadFailures.length > 0) {
        setErrorMessage(uploadFailures.join(" "));
      }

      if (uploadedCount > 0) {
        setSuccessMessage(
          uploadedCount === 1
            ? `"${lastUploadedName}" uploaded. Automatic extraction and embedding generation have started.`
            : `${uploadedCount} PDFs uploaded. Automatic processing has started.`
        );
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      setActiveUploadLabel("");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (event.target.files && event.target.files.length > 0) {
      void processFiles(event.target.files);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (isUploading) return;

    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void processFiles(event.dataTransfer.files);
    }
  }

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Upload PDF</h2>
        <span className="shrink-0 font-mono text-[11px] text-slate-500">
          Max 10 MiB
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!isUploading) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`mt-2.5 flex items-center justify-between gap-3 rounded-xl border-2 border-dashed p-3 text-left transition-colors sm:mt-3 lg:flex-col lg:justify-center lg:p-4 lg:text-center ${
          isDragging
            ? "border-indigo-500 bg-indigo-50/70"
            : "border-slate-200 bg-slate-50/60 hover:border-slate-300"
        } ${isUploading ? "pointer-events-none opacity-75" : ""}`}
      >
        <input
          ref={inputRef}
          id="pdf-file-upload"
          type="file"
          multiple
          accept="application/pdf,.pdf"
          onChange={handleFileInputChange}
          disabled={isUploading}
          className="sr-only"
        />

        <div className="flex min-w-0 items-center gap-3 lg:flex-col lg:gap-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 lg:mx-auto lg:h-10 lg:w-10">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-700 lg:mt-2.5">
              <span className="lg:hidden">Select PDFs to upload</span>
              <span className="hidden lg:inline">
                Drag and drop PDFs here, or{" "}
                <label
                  htmlFor="pdf-file-upload"
                  className="cursor-pointer font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  browse files
                </label>
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 lg:mt-1">
              <span className="lg:hidden">
                Extracts text &amp; indexes automatically.
              </span>
              <span className="hidden lg:inline">
                Extraction and embedding indexing start automatically after
                upload.
              </span>
            </p>
          </div>
        </div>

        <label
          htmlFor="pdf-file-upload"
          className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus-within:ring-2 focus-within:ring-indigo-500 lg:hidden"
        >
          Browse PDF
        </label>
      </div>

      {isUploading && (
        <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-indigo-900">
            <span className="min-w-0 break-words">
              {activeUploadLabel || "Uploading PDF..."}
            </span>
            <span className="shrink-0 font-mono">{uploadProgress}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-200"
              style={{ width: `${Math.max(5, uploadProgress)}%` }}
            />
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
        >
          <span className="min-w-0 break-words">{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss upload error"
            className="shrink-0 font-semibold text-rose-600 hover:text-rose-800"
          >
            ✕
          </button>
        </div>
      )}

      {successMessage && !isUploading && (
        <div
          role="status"
          className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800"
        >
          <span className="min-w-0 break-words">{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            aria-label="Dismiss upload success message"
            className="shrink-0 font-semibold text-emerald-700 hover:text-emerald-900"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

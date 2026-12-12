"use client";

import { useRef, useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import {
  type IngestionStage,
  ingestPdfDocument,
  validatePdfFile,
} from "@/lib/api/documents";
import type { DocumentItem } from "@/types/api";

interface PdfUploadCardProps {
  onDocumentAdded: (doc: DocumentItem) => void;
  onDocumentUpdated: (id: string, patch: Partial<DocumentItem>) => void;
}

function getStageLabel(stage: IngestionStage | null): string {
  if (!stage) return "";
  switch (stage.stage) {
    case "uploading":
      return `Uploading PDF (${stage.progress}%)...`;
    case "extracting":
      return "Extracting text & chunking pages...";
    case "embedding":
      return `Generating embeddings (${stage.totalChunks} chunks)...`;
    case "ready":
      return "Document indexed and ready for chat!";
  }
}

function getStageProgress(stage: IngestionStage | null): number {
  if (!stage) return 0;
  switch (stage.stage) {
    case "uploading":
      return Math.max(5, Math.round(stage.progress * 0.5));
    case "extracting":
      return 68;
    case "embedding":
      return 88;
    case "ready":
      return 100;
  }
}

export function PdfUploadCard({
  onDocumentAdded,
  onDocumentUpdated,
}: PdfUploadCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stage, setStage] = useState<IngestionStage | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function processFile(file: File) {
    setErrorMessage(null);
    setSuccessMessage(null);

    const validationError = validatePdfFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const tempId = `temp-${Date.now()}`;
    onDocumentAdded({
      id: tempId,
      filename: file.name,
      fileSize: file.size,
      uploadedAt: new Date().toISOString(),
      status: "uploading",
    });

    setIsProcessing(true);
    setStage({ stage: "uploading", progress: 0 });

    let activeId = tempId;

    try {
      const result = await ingestPdfDocument(file, (nextStage) => {
        setStage(nextStage);

        if (nextStage.stage === "extracting") {
          onDocumentUpdated(activeId, {
            id: nextStage.documentId,
            status: "extracting",
          });
          activeId = nextStage.documentId;
        } else if (nextStage.stage === "embedding") {
          onDocumentUpdated(activeId, {
            status: "embedding",
            totalPages: nextStage.totalPages,
            totalChunks: nextStage.totalChunks,
          });
        } else if (nextStage.stage === "ready") {
          onDocumentUpdated(activeId, {
            status: "ready",
            totalPages: nextStage.totalPages,
            totalChunks: nextStage.totalChunks,
            totalEmbeddings: nextStage.totalEmbeddings,
          });
        }
      });

      setSuccessMessage(
        `"${file.name}" indexed (${result.totalPages} pages, ${result.totalChunks} chunks).`
      );
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Failed to upload and process PDF.";

      onDocumentUpdated(activeId, {
        status: "error",
        errorMessage: message,
      });
      setErrorMessage(message);
      setStage(null);
    } finally {
      setIsProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;

    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  const progressPercent = getStageProgress(stage);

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
          if (!isProcessing) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`mt-2.5 flex items-center justify-between gap-3 rounded-xl border-2 border-dashed p-3 text-left transition-colors sm:mt-3 lg:flex-col lg:justify-center lg:p-4 lg:text-center ${
          isDragging
            ? "border-indigo-500 bg-indigo-50/70"
            : "border-slate-200 bg-slate-50/60 hover:border-slate-300"
        } ${isProcessing ? "pointer-events-none opacity-75" : ""}`}
      >
        <input
          ref={inputRef}
          id="pdf-file-upload"
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileInputChange}
          disabled={isProcessing}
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
              <span className="lg:hidden">Select a PDF to index</span>
              <span className="hidden lg:inline">
                Drag and drop a PDF here, or{" "}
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
                Extracts text &amp; indexes vectors.
              </span>
              <span className="hidden lg:inline">
                Automatically extracts text, chunks pages, and indexes vectors.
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

      {isProcessing && stage && (
        <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-indigo-900">
            <span className="min-w-0 break-words">{getStageLabel(stage)}</span>
            <span className="shrink-0 font-mono">{progressPercent}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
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

      {successMessage && !isProcessing && (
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

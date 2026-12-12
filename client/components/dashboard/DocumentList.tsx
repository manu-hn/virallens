"use client";

import type {
  DocumentItem,
  DocumentStatus,
  LocalProcessingPhase,
} from "@/types/api";

interface DocumentListProps {
  documents: DocumentItem[];
  isLoading: boolean;
  loadError: string | null;
  onRetryLoad: () => void;
  selectedDocumentIds: string[];
  onToggleSelect: (documentId: string) => void;
  processingPhases: Record<string, LocalProcessingPhase>;
  previewingDocumentIds: Record<string, boolean>;
  deletingDocumentIds: Record<string, boolean>;
  documentErrors: Record<string, string>;
  onRetryProcessing: (documentId: string) => void;
  onPreviewDocument: (documentId: string) => void;
  onDeleteDocument: (documentId: string) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatRelativeDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function StatusBadge({
  status,
  localPhase,
}: {
  status: DocumentStatus;
  localPhase?: LocalProcessingPhase;
}) {
  if (localPhase === "queued") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
        Queued
      </span>
    );
  }

  if (localPhase === "extracting") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-600" />
        Extracting
      </span>
    );
  }

  if (localPhase === "embedding") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-600" />
        Embedding
      </span>
    );
  }

  switch (status) {
    case "uploaded":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          Uploaded
        </span>
      );
    case "processing":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-600" />
          Processing
        </span>
      );
    case "completed":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Ready to chat
        </span>
      );
    case "failed":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Failed
        </span>
      );
  }
}

function getStatusDescription(
  status: DocumentStatus,
  localPhase?: LocalProcessingPhase
): string {
  if (localPhase === "queued") {
    return "Uploaded — queued for automatic processing.";
  }
  if (localPhase === "extracting") {
    return "Extracting text and chunking pages...";
  }
  if (localPhase === "embedding") {
    return "Generating semantic embeddings...";
  }

  switch (status) {
    case "uploaded":
      return "Uploaded — processing begins automatically.";
    case "processing":
      return "Processing in progress on server.";
    case "completed":
      return "Ready to chat.";
    case "failed":
      return "Processing failed. Retry to prepare for chat.";
  }
}

function getProcessingNotice(
  status: DocumentStatus,
  localPhase?: LocalProcessingPhase
): string | null {
  if (localPhase === "queued") {
    return "Queued for processing. Extraction and embedding generation will begin automatically.";
  }
  if (localPhase === "extracting") {
    return "Extracting text and chunking pages... Please wait.";
  }
  if (localPhase === "embedding") {
    return "Generating embeddings... This may take a few minutes depending on the document size. Please wait.";
  }
  if (status === "processing") {
    return "Document processing is marked in progress on the server. Refresh to check for completion.";
  }
  return null;
}

export function DocumentList({
  documents,
  isLoading,
  loadError,
  onRetryLoad,
  selectedDocumentIds,
  onToggleSelect,
  processingPhases,
  previewingDocumentIds,
  deletingDocumentIds,
  documentErrors,
  onRetryProcessing,
  onPreviewDocument,
  onDeleteDocument,
}: DocumentListProps) {
  const completedCount = documents.filter(
    (doc) => doc.status === "completed" && !processingPhases[doc.id]
  ).length;

  return (
    <div className="flex flex-1 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Document Library
          </h2>
          <p className="text-[11px] text-slate-500">
            Select completed PDFs to include in chat
          </p>
        </div>
        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
          {completedCount}/{documents.length} ready
        </span>
      </div>

      {isLoading ? (
        <div className="mt-4 space-y-2.5" aria-label="Loading documents">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-xl border border-slate-100 bg-slate-50"
            />
          ))}
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700"
        >
          <p className="break-words font-medium">{loadError}</p>
          <button
            type="button"
            onClick={onRetryLoad}
            className="mt-2 inline-flex items-center rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition-colors hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      ) : documents.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
          <p className="text-xs font-medium text-slate-700">
            No documents uploaded yet
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Upload a PDF above—ViralLens will automatically extract, index, and
            prepare it for chat.
          </p>
        </div>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {documents.map((doc) => {
            const localPhase = processingPhases[doc.id];
            const isLocallyProcessing = Boolean(localPhase);
            const isProcessing =
              isLocallyProcessing || doc.status === "processing";
            const isPreviewing = Boolean(previewingDocumentIds[doc.id]);
            const isDeleting = Boolean(deletingDocumentIds[doc.id]);
            const isCompleted =
              doc.status === "completed" && !isLocallyProcessing;
            const isSelected =
              isCompleted && selectedDocumentIds.includes(doc.id);
            const errorMessage = documentErrors[doc.id] ?? doc.errorMessage;
            const effectiveStatus: DocumentStatus = isLocallyProcessing
              ? "processing"
              : doc.status;
            const processingNotice = getProcessingNotice(
              effectiveStatus,
              localPhase
            );

            return (
              <li
                key={doc.id}
                className={`rounded-xl border p-3 transition-colors ${
                  isSelected
                    ? "border-indigo-300 bg-indigo-50/35"
                    : "border-slate-200/90 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div className="pt-0.5">
                      <input
                        id={`select-doc-${doc.id}`}
                        type="checkbox"
                        checked={isSelected}
                        disabled={!isCompleted || isDeleting}
                        onChange={() => onToggleSelect(doc.id)}
                        aria-label={
                          isCompleted
                            ? `Select ${doc.filename} for chat`
                            : `${doc.filename} cannot be selected until processing completes`
                        }
                        title={
                          isCompleted
                            ? "Include in chat"
                            : "Only completed documents can be selected for chat"
                        }
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-45"
                      />
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor={`select-doc-${doc.id}`}
                        className={`block truncate text-xs font-semibold ${
                          isCompleted
                            ? "cursor-pointer text-slate-900"
                            : "cursor-default text-slate-700"
                        }`}
                        title={doc.filename}
                      >
                        {doc.filename}
                      </label>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-slate-500">
                        <span>{formatFileSize(doc.fileSize)}</span>
                        {doc.createdAt && (
                          <span>· {formatRelativeDate(doc.createdAt)}</span>
                        )}
                      </div>

                      <p className="mt-1 text-[11px] text-slate-500">
                        {getStatusDescription(effectiveStatus, localPhase)}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <StatusBadge
                      status={effectiveStatus}
                      localPhase={localPhase}
                    />
                  </div>
                </div>

                {processingNotice && (
                  <div
                    role="status"
                    className="mt-2.5 flex items-start gap-2 rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-2 text-[11px] leading-relaxed text-indigo-900"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-indigo-600 border-t-transparent ${
                        localPhase === "queued" ? "opacity-60" : "animate-spin"
                      }`}
                    />
                    <span className="min-w-0 break-words">
                      {processingNotice}
                    </span>
                  </div>
                )}

                {errorMessage && !isProcessing && (
                  <p
                    role="alert"
                    className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] break-words text-rose-700"
                  >
                    {errorMessage}
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {effectiveStatus === "failed" && !isLocallyProcessing && (
                      <button
                        type="button"
                        onClick={() => onRetryProcessing(doc.id)}
                        disabled={isDeleting}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Retry Processing
                      </button>
                    )}

                    {isCompleted && (
                      <button
                        type="button"
                        onClick={() => onToggleSelect(doc.id)}
                        disabled={isDeleting}
                        className={`inline-flex items-center rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                          isSelected
                            ? "bg-indigo-100 text-indigo-800 hover:bg-indigo-200"
                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        {isSelected ? "Selected for Chat" : "Select for Chat"}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPreviewDocument(doc.id)}
                      disabled={isPreviewing || isDeleting}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isPreviewing ? "Opening..." : "Preview"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteDocument(doc.id)}
                      disabled={isDeleting || isLocallyProcessing}
                      aria-label={`Delete ${doc.filename}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

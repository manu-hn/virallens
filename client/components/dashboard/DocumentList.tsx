"use client";

import type { DocumentItem, DocumentProcessingStatus } from "@/types/api";

interface DocumentListProps {
  sessionDocuments: DocumentItem[];
  mockDocuments: DocumentItem[];
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function StatusBadge({ status }: { status: DocumentProcessingStatus }) {
  switch (status) {
    case "ready":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Ready
        </span>
      );
    case "uploading":
    case "extracting":
    case "embedding":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />
          {status === "uploading"
            ? "Uploading"
            : status === "extracting"
              ? "Extracting"
              : "Indexing"}
        </span>
      );
    case "error":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
          Failed
        </span>
      );
  }
}

function DocumentRow({ doc }: { doc: DocumentItem }) {
  return (
    <li className="rounded-xl border border-slate-200/90 bg-white p-3 transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </span>
          <div className="min-w-0">
            <p
              className="truncate text-xs font-semibold text-slate-900"
              title={doc.filename}
            >
              {doc.filename}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-slate-500">
              <span>{formatFileSize(doc.fileSize)}</span>
              {typeof doc.totalPages === "number" && (
                <span>· {doc.totalPages}p</span>
              )}
              {typeof doc.totalChunks === "number" && (
                <span>· {doc.totalChunks} chunks</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          {doc.isMock ? (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              Sample
            </span>
          ) : (
            <StatusBadge status={doc.status} />
          )}
        </div>
      </div>

      {doc.errorMessage && (
        <p className="mt-2 break-words text-[11px] text-rose-600">{doc.errorMessage}</p>
      )}
    </li>
  );
}

export function DocumentList({
  sessionDocuments,
  mockDocuments,
}: DocumentListProps) {
  return (
    <div className="flex flex-1 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Your Documents
          </h2>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
            {sessionDocuments.length} uploaded
          </span>
        </div>

        {sessionDocuments.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
            <p className="text-xs font-medium text-slate-700">
              No PDFs uploaded in this session yet
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Upload a PDF above to index it and start asking questions.
            </p>
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {sessionDocuments.map((doc) => (
              <DocumentRow key={doc.id} doc={doc} />
            ))}
          </ul>
        )}
      </div>

      {mockDocuments.length > 0 && (
        <div className="border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sample Library (Mock)
            </h3>
            <span className="text-[10px] font-medium text-slate-400">
              Placeholder
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-4 text-slate-500">
            Static preview items while backend document listing (
            <code className="font-mono text-[10px]">GET /api/document</code>) is
            pending. Chat queries search your uploaded PDFs.
          </p>
          <ul className="mt-2.5 space-y-2 opacity-80">
            {mockDocuments.map((doc) => (
              <DocumentRow key={doc.id} doc={doc} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

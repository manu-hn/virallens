"use client";

import type { SourceCitation } from "@/types/api";

interface CitationListProps {
  citations: SourceCitation[];
}

export function CitationList({ citations }: CitationListProps) {
  if (citations.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 border-t border-slate-100 pt-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Sources ({citations.length})
      </p>
      <div className="mt-2 space-y-2">
        {citations.map((citation, index) => (
          <div
            key={`${citation.chunkId}-${index}`}
            className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-3 text-xs"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex max-w-full items-center break-words rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                {citation.filename}
              </span>
              <span className="inline-flex max-w-full items-center break-words rounded-md bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200/80">
                {citation.documentHeading ?? "General section"}
              </span>
              <span className="inline-flex shrink-0 items-center rounded-md bg-slate-200/70 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                Page {citation.pageNumber}
              </span>
            </div>

            <blockquote className="mt-2 break-words border-l-2 border-indigo-400 pl-2.5 font-mono text-[11px] leading-relaxed text-slate-600">
              &ldquo;{citation.relevantText}&rdquo;
            </blockquote>
          </div>
        ))}
      </div>
    </div>
  );
}

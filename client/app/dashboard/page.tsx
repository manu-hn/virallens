"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { ChatPanel } from "@/components/dashboard/ChatPanel";
import { DocumentList } from "@/components/dashboard/DocumentList";
import { PdfUploadCard } from "@/components/dashboard/PdfUploadCard";
import { useAuth } from "@/context/AuthContext";
import { MOCK_DOCUMENTS } from "@/lib/mock/documents";
import type { DocumentItem } from "@/types/api";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const [sessionDocuments, setSessionDocuments] = useState<DocumentItem[]>([]);
  const [showMobileDocuments, setShowMobileDocuments] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  function handleDocumentAdded(doc: DocumentItem) {
    setSessionDocuments((prev) => [doc, ...prev]);
  }

  function handleDocumentUpdated(id: string, patch: Partial<DocumentItem>) {
    setSessionDocuments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Verifying your ViralLens session...
        </p>
      </div>
    );
  }

  const hasReadyDocument = sessionDocuments.some(
    (doc) => doc.status === "ready"
  );

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/dashboard" />

          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="truncate text-sm font-semibold text-slate-900">
                {user.name}
              </p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-4 px-3 py-4 sm:gap-5 sm:px-6 sm:py-5 lg:grid-cols-12 lg:px-8">
        <aside className="flex min-w-0 flex-col gap-3 sm:gap-4 lg:col-span-4">
          <PdfUploadCard
            onDocumentAdded={handleDocumentAdded}
            onDocumentUpdated={handleDocumentUpdated}
          />

          <button
            type="button"
            onClick={() => setShowMobileDocuments((prev) => !prev)}
            aria-expanded={showMobileDocuments}
            aria-controls="workspace-document-list"
            className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-xs transition-colors hover:bg-slate-50 lg:hidden"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                Documents
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                {sessionDocuments.length} uploaded
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
              {showMobileDocuments ? "Hide" : "View"}
              <svg
                className={`h-4 w-4 transition-transform ${
                  showMobileDocuments ? "rotate-180" : ""
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </button>

          <div
            id="workspace-document-list"
            className={`${
              showMobileDocuments ? "flex" : "hidden"
            } min-w-0 flex-col lg:flex lg:flex-1`}
          >
            <DocumentList
              sessionDocuments={sessionDocuments}
              mockDocuments={MOCK_DOCUMENTS}
            />
          </div>
        </aside>

        <div className="min-w-0 lg:col-span-8">
          <ChatPanel hasReadyDocument={hasReadyDocument} />
        </div>
      </main>
    </div>
  );
}

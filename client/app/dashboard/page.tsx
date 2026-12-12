"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { ChatPanel } from "@/components/dashboard/ChatPanel";
import { DocumentList } from "@/components/dashboard/DocumentList";
import { PdfUploadCard } from "@/components/dashboard/PdfUploadCard";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { ApiClientError } from "@/lib/api-client";
import {
  deleteDocumentApi,
  getDocumentPreviewApi,
  getDocumentsApi,
  processDocumentEmbeddings,
} from "@/lib/api/documents";
import type { DocumentItem } from "@/types/api";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isDocumentsLoading, setIsDocumentsLoading] = useState<boolean>(true);
  const [documentsLoadError, setDocumentsLoadError] = useState<string | null>(
    null
  );
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [processingDocumentIds, setProcessingDocumentIds] = useState<
    Record<string, boolean>
  >({});
  const [previewingDocumentIds, setPreviewingDocumentIds] = useState<
    Record<string, boolean>
  >({});
  const [deletingDocumentIds, setDeletingDocumentIds] = useState<
    Record<string, boolean>
  >({});
  const [documentErrors, setDocumentErrors] = useState<Record<string, string>>(
    {}
  );
  const [showMobileDocuments, setShowMobileDocuments] = useState<boolean>(true);

  const inFlightEmbeddingIdsRef = useRef<Set<string>>(new Set());
  const hasAutoSelectedInitialRef = useRef<boolean>(false);

  const refreshDocuments = useCallback(async (): Promise<DocumentItem[]> => {
    setDocumentsLoadError(null);
    const fetched = await getDocumentsApi();
    setDocuments(fetched);

    const completedIds = new Set(
      fetched.filter((doc) => doc.status === "completed").map((doc) => doc.id)
    );

    setSelectedDocumentIds((prev) => {
      const pruned = prev.filter((id) => completedIds.has(id));
      if (!hasAutoSelectedInitialRef.current && pruned.length === 0) {
        hasAutoSelectedInitialRef.current = true;
        const firstCompleted = fetched.find(
          (doc) => doc.status === "completed"
        );
        return firstCompleted ? [firstCompleted.id] : [];
      }
      hasAutoSelectedInitialRef.current = true;
      return pruned;
    });

    return fetched;
  }, []);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated) {
      return;
    }

    let isMounted = true;

    async function loadInitialDocuments() {
      setIsDocumentsLoading(true);
      try {
        await refreshDocuments();
      } catch (error) {
        if (!isMounted) return;
        const message =
          error instanceof ApiClientError
            ? error.message
            : "Failed to load your documents.";
        setDocumentsLoadError(message);
      } finally {
        if (isMounted) {
          setIsDocumentsLoading(false);
        }
      }
    }

    void loadInitialDocuments();

    return () => {
      isMounted = false;
    };
  }, [isAuthLoading, isAuthenticated, refreshDocuments]);

  const handleRetryLoad = useCallback(async () => {
    setIsDocumentsLoading(true);
    try {
      await refreshDocuments();
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Failed to load your documents.";
      setDocumentsLoadError(message);
    } finally {
      setIsDocumentsLoading(false);
    }
  }, [refreshDocuments]);

  const handleUploadComplete = useCallback(
    async (_documentId: string, filename: string) => {
      setShowMobileDocuments(true);
      try {
        await refreshDocuments();
        showToast({
          variant: "success",
          title: "PDF Uploaded",
          message: `"${filename}" uploaded. Click "Generate Embeddings" to prepare it for chat.`,
        });
      } catch (error) {
        const message =
          error instanceof ApiClientError
            ? error.message
            : "Uploaded, but failed to refresh document list.";
        showToast({
          variant: "error",
          title: "Refresh Failed",
          message,
        });
      }
    },
    [refreshDocuments, showToast]
  );

  const handleToggleSelect = useCallback(
    (documentId: string) => {
      const targetDoc = documents.find((doc) => doc.id === documentId);
      if (!targetDoc || targetDoc.status !== "completed") {
        return;
      }

      setSelectedDocumentIds((prev) =>
        prev.includes(documentId)
          ? prev.filter((id) => id !== documentId)
          : [...prev, documentId]
      );
    },
    [documents]
  );

  const handleGenerateEmbeddings = useCallback(
    async (documentId: string) => {
      if (inFlightEmbeddingIdsRef.current.has(documentId)) {
        return;
      }

      const targetDoc = documents.find((doc) => doc.id === documentId);
      const docLabel = targetDoc?.filename ?? "Document";

      inFlightEmbeddingIdsRef.current.add(documentId);
      setProcessingDocumentIds((prev) => ({ ...prev, [documentId]: true }));
      setDocumentErrors((prev) => {
        const next = { ...prev };
        delete next[documentId];
        return next;
      });

      try {
        await processDocumentEmbeddings(documentId);

        const updatedDocs = await refreshDocuments();
        const refreshedTarget = updatedDocs.find(
          (doc) => doc.id === documentId
        );

        if (refreshedTarget?.status === "completed") {
          setSelectedDocumentIds((prev) =>
            prev.includes(documentId) ? prev : [...prev, documentId]
          );
          showToast({
            variant: "success",
            title: "Embeddings Generated",
            message: `"${docLabel}" is completed and ready for chat.`,
          });
        } else {
          const fallbackError =
            "Embedding generation finished, but document is not marked completed.";
          setDocumentErrors((prev) => ({
            ...prev,
            [documentId]: fallbackError,
          }));
          showToast({
            variant: "error",
            title: "Processing Incomplete",
            message: fallbackError,
          });
        }
      } catch (error) {
        const message =
          error instanceof ApiClientError
            ? error.message
            : "Failed to generate embeddings. Please try again.";

        setDocumentErrors((prev) => ({ ...prev, [documentId]: message }));
        showToast({
          variant: "error",
          title: "Embedding Generation Failed",
          message,
        });

        try {
          await refreshDocuments();
        } catch {
          // Preserve a retryable failed status in UI if refresh also fails.
          setDocuments((prev) =>
            prev.map((doc) =>
              doc.id === documentId ? { ...doc, status: "failed" } : doc
            )
          );
        }
      } finally {
        inFlightEmbeddingIdsRef.current.delete(documentId);
        setProcessingDocumentIds((prev) => {
          const next = { ...prev };
          delete next[documentId];
          return next;
        });
      }
    },
    [documents, refreshDocuments, showToast]
  );

  const handlePreviewDocument = useCallback(
    async (documentId: string) => {
      if (previewingDocumentIds[documentId]) {
        return;
      }

      setPreviewingDocumentIds((prev) => ({ ...prev, [documentId]: true }));
      try {
        const { previewUrl } = await getDocumentPreviewApi(documentId);
        window.open(previewUrl, "_blank", "noopener,noreferrer");
      } catch (error) {
        const message =
          error instanceof ApiClientError
            ? error.message
            : "Unable to open document preview.";
        showToast({
          variant: "error",
          title: "Preview Failed",
          message,
        });
      } finally {
        setPreviewingDocumentIds((prev) => {
          const next = { ...prev };
          delete next[documentId];
          return next;
        });
      }
    },
    [previewingDocumentIds, showToast]
  );

  const handleDeleteDocument = useCallback(
    async (documentId: string) => {
      if (
        deletingDocumentIds[documentId] ||
        inFlightEmbeddingIdsRef.current.has(documentId)
      ) {
        return;
      }

      const targetDoc = documents.find((doc) => doc.id === documentId);
      const docLabel = targetDoc?.filename ?? "Document";

      setDeletingDocumentIds((prev) => ({ ...prev, [documentId]: true }));
      try {
        await deleteDocumentApi(documentId);
        setSelectedDocumentIds((prev) => prev.filter((id) => id !== documentId));
        setDocumentErrors((prev) => {
          const next = { ...prev };
          delete next[documentId];
          return next;
        });
        await refreshDocuments();
        showToast({
          variant: "success",
          title: "Document Deleted",
          message: `"${docLabel}" was removed from your library.`,
        });
      } catch (error) {
        const message =
          error instanceof ApiClientError
            ? error.message
            : "Failed to delete document.";
        showToast({
          variant: "error",
          title: "Delete Failed",
          message,
        });
      } finally {
        setDeletingDocumentIds((prev) => {
          const next = { ...prev };
          delete next[documentId];
          return next;
        });
      }
    },
    [deletingDocumentIds, documents, refreshDocuments, showToast]
  );

  const selectedDocuments = useMemo(
    () =>
      documents.filter(
        (doc) =>
          doc.status === "completed" && selectedDocumentIds.includes(doc.id)
      ),
    [documents, selectedDocumentIds]
  );

  const completedCount = useMemo(
    () => documents.filter((doc) => doc.status === "completed").length,
    [documents]
  );

  if (isAuthLoading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Verifying your ViralLens session...
        </p>
      </div>
    );
  }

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
          <PdfUploadCard onUploadComplete={handleUploadComplete} />

          <button
            type="button"
            onClick={() => setShowMobileDocuments((prev) => !prev)}
            aria-expanded={showMobileDocuments}
            aria-controls="workspace-document-list"
            className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-xs transition-colors hover:bg-slate-50 lg:hidden"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                Document Library
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                {completedCount}/{documents.length} ready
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
              documents={documents}
              isLoading={isDocumentsLoading}
              loadError={documentsLoadError}
              onRetryLoad={() => void handleRetryLoad()}
              selectedDocumentIds={selectedDocumentIds}
              onToggleSelect={handleToggleSelect}
              processingDocumentIds={processingDocumentIds}
              previewingDocumentIds={previewingDocumentIds}
              deletingDocumentIds={deletingDocumentIds}
              documentErrors={documentErrors}
              onGenerateEmbeddings={(id) => void handleGenerateEmbeddings(id)}
              onPreviewDocument={(id) => void handlePreviewDocument(id)}
              onDeleteDocument={(id) => void handleDeleteDocument(id)}
            />
          </div>
        </aside>

        <div className="min-w-0 lg:col-span-8">
          <ChatPanel
            selectedDocuments={selectedDocuments}
            completedCount={completedCount}
          />
        </div>
      </main>
    </div>
  );
}

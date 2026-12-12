import type { DocumentItem } from "@/types/api";

/**
 * Temporary isolated mock document list.
 *
 * BACKEND INTEGRATION DEPENDENCY:
 * The Express server does not yet expose `GET /api/document` to fetch a user's
 * persisted documents from PostgreSQL. Because storing document metadata in
 * localStorage/sessionStorage is prohibited, this isolated placeholder list
 * represents sample workspace items until `GET /api/document` is implemented.
 *
 * Replace `MOCK_DOCUMENTS` with a call to `GET /api/document` when ready.
 */
export const MOCK_DOCUMENTS: DocumentItem[] = [
  {
    id: "mock-sample-architecture",
    filename: "ViralLens-System-Overview.pdf",
    fileSize: 1_420_000,
    uploadedAt: "2026-12-01T10:00:00.000Z",
    status: "ready",
    totalPages: 12,
    totalChunks: 28,
    totalEmbeddings: 28,
    isMock: true,
  },
  {
    id: "mock-sample-policy",
    filename: "Q4-Research-Brief.pdf",
    fileSize: 845_000,
    uploadedAt: "2026-12-05T14:30:00.000Z",
    status: "ready",
    totalPages: 7,
    totalChunks: 16,
    totalEmbeddings: 16,
    isMock: true,
  },
];

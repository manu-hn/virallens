import type { DocumentItem } from "@/types/api";

/**
 * Sample document items aligned with the backend `DocumentItem` contract.
 * `dashboard/page.tsx` now fetches persisted documents via `GET /api/document`.
 */
export const MOCK_DOCUMENTS: DocumentItem[] = [
  {
    id: "mock-sample-architecture",
    filename: "ViralLens-System-Overview.pdf",
    mimeType: "application/pdf",
    fileSize: 1_420_000,
    status: "completed",
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:05:00.000Z",
  },
  {
    id: "mock-sample-policy",
    filename: "Q4-Research-Brief.pdf",
    mimeType: "application/pdf",
    fileSize: 845_000,
    status: "uploaded",
    createdAt: "2026-12-05T14:30:00.000Z",
    updatedAt: "2026-12-05T14:30:00.000Z",
  },
];

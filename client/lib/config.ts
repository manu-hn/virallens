const FALLBACK_API_BASE_URL = "http://localhost:5001";

/**
 * Returns the centralized backend API base URL configured via environment variables.
 */
export function getApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  const baseUrl = raw && raw.length > 0 ? raw : FALLBACK_API_BASE_URL;
  return baseUrl.replace(/\/+$/, "");
}

export const API_ENDPOINTS = {
  auth: {
    signup: "/api/auth/signup",
    login: "/api/auth/login",
    me: "/api/auth/me",
    // Pending backend endpoint: POST /api/auth/logout (required to clear HttpOnly access_token cookie)
  },
  document: {
    list: "/api/document",
    upload: "/api/document/files/upload",
    extract: (documentId: string) =>
      `/api/document/${encodeURIComponent(documentId)}/extract`,
    generateEmbeddings: (documentId: string) =>
      `/api/document/${encodeURIComponent(documentId)}/generate-embeddings`,
    delete: (documentId: string) =>
      `/api/document/${encodeURIComponent(documentId)}`,
    preview: (documentId: string) =>
      `/api/document/${encodeURIComponent(documentId)}/preview`,
  },
  chat: {
    ask: "/api/chat",
  },
} as const;

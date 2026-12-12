import {
  ApiClientError,
  apiRequest,
  notifyUnauthorized,
  parseApiErrorPayload,
} from "@/lib/api-client";
import { API_ENDPOINTS, getApiBaseUrl } from "@/lib/config";
import type {
  BackendDocument,
  DeleteDocumentResponse,
  DocumentPreviewResponse,
  ExtractDocumentResponse,
  GenerateEmbeddingsResponse,
  GetDocumentsResponse,
  UploadDocumentResponse,
} from "@/types/api";

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MiB (matches server upload.middleware.ts)

export function validatePdfFile(file: File): string | null {
  const lowercaseName = file.name.toLowerCase();
  const hasPdfExtension = lowercaseName.endsWith(".pdf");
  const hasPdfMime = file.type === "application/pdf";

  if (!hasPdfExtension || !hasPdfMime) {
    return "Only valid PDF files (.pdf) are supported.";
  }

  if (file.size === 0) {
    return "The selected PDF file is empty.";
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    return "PDF size cannot exceed 10 MiB.";
  }

  return null;
}

export async function getDocumentsApi(): Promise<BackendDocument[]> {
  const response = await apiRequest<GetDocumentsResponse>(
    API_ENDPOINTS.document.list,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  if (!response || !Array.isArray(response.documents)) {
    throw new ApiClientError(
      "Received an unexpected response while loading documents.",
      500,
      { code: "INVALID_RESPONSE" }
    );
  }

  return response.documents;
}

/**
 * Uploads a PDF using XMLHttpRequest with credentials enabled so real upload progress is reported.
 */

export function uploadPdfApi(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadDocumentResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();

    formData.append("file", file);

    // Route through Next.js BFF instead of calling Render directly.
    xhr.open("POST", `/api/backend${API_ENDPOINTS.document.upload}`);

    // The frontend cookie belongs to the Vercel domain.
    xhr.withCredentials = true;

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.min(
          100,
          Math.round((event.loaded / event.total) * 100)
        );
        onProgress(percent);
      }
    });

    xhr.addEventListener("load", () => {
      let parsed: unknown = null;

      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed as UploadDocumentResponse);
        return;
      }

      const apiError = parseApiErrorPayload(
        parsed,
        xhr.status,
        `Upload failed with status ${xhr.status}`
      );

      if (apiError.isUnauthorized) {
        notifyUnauthorized();
      }

      reject(apiError);
    });

    xhr.addEventListener("error", () => {
      reject(
        new ApiClientError(
          "Network error occurred while uploading the PDF.",
          0,
          { code: "NETWORK_ERROR" }
        )
      );
    });

    xhr.addEventListener("abort", () => {
      reject(
        new ApiClientError("PDF upload was cancelled.", 0, {
          code: "UPLOAD_ABORTED",
        })
      );
    });

    xhr.send(formData);
  });
}


export async function extractDocumentApi(
  documentId: string
): Promise<ExtractDocumentResponse> {
  return apiRequest<ExtractDocumentResponse>(
    API_ENDPOINTS.document.extract(documentId),
    {
      method: "POST",
    }
  );
}

export async function generateEmbeddingsApi(
  documentId: string
): Promise<GenerateEmbeddingsResponse> {
  const response = await apiRequest<GenerateEmbeddingsResponse>(
    API_ENDPOINTS.document.generateEmbeddings(documentId),
    {
      method: "POST",
    }
  );

  if (!response || response.success !== true) {
    throw new ApiClientError(
      "Unexpected response from embedding generation service.",
      500,
      { code: "INVALID_RESPONSE" }
    );
  }

  return response;
}

/**
 * Ensures text extraction/chunking has run for the document, then synchronously
 * invokes `POST /api/document/:documentId/generate-embeddings` and awaits completion.
 */
export async function processDocumentEmbeddings(
  documentId: string,
  onPhaseChange?: (phase: "extracting" | "embedding") => void
): Promise<GenerateEmbeddingsResponse> {
  onPhaseChange?.("extracting");
  await extractDocumentApi(documentId);
  onPhaseChange?.("embedding");
  return generateEmbeddingsApi(documentId);
}

export async function deleteDocumentApi(
  documentId: string
): Promise<DeleteDocumentResponse> {
  return apiRequest<DeleteDocumentResponse>(
    API_ENDPOINTS.document.delete(documentId),
    {
      method: "DELETE",
    }
  );
}

export async function getDocumentPreviewApi(
  documentId: string
): Promise<DocumentPreviewResponse> {
  const response = await apiRequest<DocumentPreviewResponse>(
    API_ENDPOINTS.document.preview(documentId),
    {
      method: "GET",
      cache: "no-store",
    }
  );

  if (!response || typeof response.previewUrl !== "string") {
    throw new ApiClientError(
      "Failed to retrieve document preview link.",
      500,
      { code: "INVALID_RESPONSE" }
    );
  }

  return response;
}

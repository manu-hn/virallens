import {
  ApiClientError,
  apiRequest,
  notifyUnauthorized,
  parseApiErrorPayload,
} from "@/lib/api-client";
import { API_ENDPOINTS, getApiBaseUrl } from "@/lib/config";
import type {
  ExtractDocumentResponse,
  GenerateEmbeddingsResponse,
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

    xhr.open("POST", `${getApiBaseUrl()}${API_ENDPOINTS.document.upload}`);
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
  return apiRequest<GenerateEmbeddingsResponse>(
    API_ENDPOINTS.document.generateEmbeddings(documentId),
    {
      method: "POST",
    }
  );
}

export type IngestionStage =
  | { stage: "uploading"; progress: number }
  | { stage: "extracting"; documentId: string }
  | { stage: "embedding"; documentId: string; totalPages: number; totalChunks: number }
  | {
      stage: "ready";
      documentId: string;
      totalPages: number;
      totalChunks: number;
      totalEmbeddings: number;
    };

/**
 * Runs the full existing backend PDF ingestion pipeline:
 * 1. POST /api/document/files/upload
 * 2. POST /api/document/:documentId/extract
 * 3. POST /api/document/:documentId/generate-embeddings
 */
export async function ingestPdfDocument(
  file: File,
  onStageChange?: (state: IngestionStage) => void
): Promise<{
  documentId: string;
  totalPages: number;
  totalChunks: number;
  totalEmbeddings: number;
}> {
  onStageChange?.({ stage: "uploading", progress: 0 });

  const uploadResult = await uploadPdfApi(file, (percent) => {
    onStageChange?.({ stage: "uploading", progress: percent });
  });

  const { documentId } = uploadResult;
  onStageChange?.({ stage: "extracting", documentId });

  const extractResult = await extractDocumentApi(documentId);

  onStageChange?.({
    stage: "embedding",
    documentId,
    totalPages: extractResult.totalPages,
    totalChunks: extractResult.totalChunks,
  });

  const embeddingResult = await generateEmbeddingsApi(documentId);

  onStageChange?.({
    stage: "ready",
    documentId,
    totalPages: extractResult.totalPages,
    totalChunks: extractResult.totalChunks,
    totalEmbeddings: embeddingResult.totalEmbeddings,
  });

  return {
    documentId,
    totalPages: extractResult.totalPages,
    totalChunks: extractResult.totalChunks,
    totalEmbeddings: embeddingResult.totalEmbeddings,
  };
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    message: string;
    code?: string;
    details?: ApiErrorDetail[];
  };
}

export interface SignupRequest {
  name: string;
  email: string;
  password: string;
}

export interface SignupResponseData {
  user: PublicUser;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponseData {
  token: string;
  user: PublicUser;
}

export interface MeResponseData {
  user: PublicUser;
}

export interface UploadDocumentResponse {
  message: string;
  documentId: string;
  storagePath: string;
}

export interface ExtractDocumentResponse {
  success: boolean;
  message: string;
  documentId: string;
  totalPages: number;
  totalChunks: number;
}

export interface GenerateEmbeddingsResponse {
  success: boolean;
  message: string;
  documentId: string;
  totalEmbeddings: number;
}

export interface SourceCitation {
  documentId: string;
  filename: string;
  documentHeading: string | null;
  chunkId: string;
  pageNumber: number;
  relevantText: string;
}

export interface ChatAnswerData {
  answer: string;
  citations: SourceCitation[];
  insufficientContext: boolean;
}

export type DocumentProcessingStatus =
  | "uploading"
  | "extracting"
  | "embedding"
  | "ready"
  | "error";

export interface DocumentItem {
  id: string;
  filename: string;
  fileSize: number;
  uploadedAt: string;
  status: DocumentProcessingStatus;
  totalPages?: number;
  totalChunks?: number;
  totalEmbeddings?: number;
  errorMessage?: string;
  isMock?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  citations?: SourceCitation[];
  insufficientContext?: boolean;
  isError?: boolean;
}

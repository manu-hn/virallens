import { getApiBaseUrl } from "@/lib/config";
import type { ApiErrorDetail, ApiErrorResponse } from "@/types/api";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: ApiErrorDetail[];

  constructor(
    message: string,
    status: number,
    options?: {
      code?: string;
      details?: ApiErrorDetail[];
    }
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = options?.code;
    this.details = options?.details;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Registers a callback invoked when an authenticated API request fails with HTTP 401.
 */
export function setUnauthorizedHandler(
  handler: UnauthorizedHandler | null
): void {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized(): void {
  unauthorizedHandler?.();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!isRecord(value)) {
    return false;
  }

  return value.success === false && isRecord(value.error);
}

export function parseApiErrorPayload(
  payload: unknown,
  status: number,
  fallbackMessage: string
): ApiClientError {
  if (isApiErrorResponse(payload)) {
    const message =
      typeof payload.error.message === "string" &&
      payload.error.message.trim().length > 0
        ? payload.error.message
        : fallbackMessage;

    return new ApiClientError(message, status, {
      code:
        typeof payload.error.code === "string"
          ? payload.error.code
          : undefined,
      details: Array.isArray(payload.error.details)
        ? payload.error.details
        : undefined,
    });
  }

  if (isRecord(payload) && typeof payload.message === "string") {
    return new ApiClientError(payload.message, status);
  }

  return new ApiClientError(fallbackMessage, status);
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipUnauthorizedHandler?: boolean;
}

/**
 * Performs a JSON/FormData HTTP request against the Express backend using HttpOnly cookies.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    body,
    headers: customHeaders,
    skipUnauthorizedHandler = false,
    ...restOptions
  } = options;

  const headers = new Headers(customHeaders);
  let requestBody: BodyInit | undefined;

  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    requestBody = JSON.stringify(body);
  }

  // const url = `${getApiBaseUrl()}${path}`;
  const url = `/api/backend${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...restOptions,
      headers,
      body: requestBody,
      credentials: "include",
    });
  } catch {
    throw new ApiClientError(
      "Unable to reach the ViralLens server. Please check your connection and try again.",
      0,
      { code: "NETWORK_ERROR" }
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  let parsedBody: unknown = null;

  if (contentType.includes("application/json")) {
    try {
      parsedBody = await response.json();
    } catch {
      parsedBody = null;
    }
  }

  if (!response.ok) {
    const apiError = parseApiErrorPayload(
      parsedBody,
      response.status,
      `Request failed with status ${response.status}`
    );

    if (apiError.isUnauthorized && !skipUnauthorizedHandler) {
      notifyUnauthorized();
    }

    throw apiError;
  }

  return parsedBody as T;
}

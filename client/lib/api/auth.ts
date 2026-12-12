import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/config";
import type {
  ApiSuccessResponse,
  LoginRequest,
  LoginResponseData,
  MeResponseData,
  PublicUser,
  SignupRequest,
  SignupResponseData,
} from "@/types/api";

export async function signupApi(payload: SignupRequest): Promise<PublicUser> {
  const response = await apiRequest<ApiSuccessResponse<SignupResponseData>>(
    API_ENDPOINTS.auth.signup,
    {
      method: "POST",
      body: payload,
      skipUnauthorizedHandler: true,
    }
  );

  return response.data.user;
}



export async function loginApi(payload: LoginRequest): Promise<PublicUser> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    credentials: "same-origin",
    cache: "no-store",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result?.message ?? "Login failed");
  }

  return result.data.user as PublicUser;
}

export async function getMeApi(options?: {
  skipUnauthorizedHandler?: boolean;
}): Promise<PublicUser> {
  const response = await fetch("/api/auth/me", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
  });

  const result = await response.json();

  if (!response.ok) {
    if (response.status === 401 && !options?.skipUnauthorizedHandler) {
      const { notifyUnauthorized } = await import("@/lib/api-client");
      notifyUnauthorized();
    }

    throw new Error(result?.message ?? "Unable to retrieve session");
  }

  return result.data.user as PublicUser;
}


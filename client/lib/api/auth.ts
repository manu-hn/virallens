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
  const response = await apiRequest<ApiSuccessResponse<LoginResponseData>>(
    API_ENDPOINTS.auth.login,
    {
      method: "POST",
      body: payload,
      skipUnauthorizedHandler: true,
    }
  );

  // Do not store response.data.token in Web Storage; the backend sets an HttpOnly cookie.
  return response.data.user;
}

export async function getMeApi(options?: {
  skipUnauthorizedHandler?: boolean;
}): Promise<PublicUser> {
  const response = await apiRequest<ApiSuccessResponse<MeResponseData>>(
    API_ENDPOINTS.auth.me,
    {
      method: "GET",
      cache: "no-store",
      skipUnauthorizedHandler: options?.skipUnauthorizedHandler ?? false,
    }
  );

  return response.data.user;
}

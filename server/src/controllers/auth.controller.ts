import type { Request, Response } from "express";
import * as authService from "../services/auth.service.js";
import type {
    ApiMessageResponse,
    ApiSuccessResponse,
} from "../types/api.types.js";
import type { AuthTokenResponse, PublicUser } from "../types/auth.types.js";
import { AppError } from "../utils/AppError.js";
import { clearAuthCookie, setAuthCookie } from "../utils/cookie.utils.js";
import type {
    ForgotPasswordInput,
    LoginInput,
    ResetPasswordInput,
    SignupInput,
} from "../validators/auth.validator.js";

export async function signupHandler(
    req: Request,
    res: Response<ApiSuccessResponse<{ user: PublicUser }>>
): Promise<void> {
    const user = await authService.signup(req.body as SignupInput);

    res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: { user },
    });
}

export async function loginHandler(
    req: Request,
    res: Response<ApiSuccessResponse<AuthTokenResponse>>
): Promise<void> {
    const authResult = await authService.login(req.body as LoginInput);

    setAuthCookie(res, authResult.token);

    res.status(200).json({
        success: true,
        message: "Login successful",
        data: authResult,
    });
}

export async function meHandler(
    req: Request,
    res: Response<ApiSuccessResponse<{ user: PublicUser }>>
): Promise<void> {
    if (!req.user?.userId) {
        throw new AppError("Authentication required", 401, {
            code: "UNAUTHORIZED",
        });
    }

    const user = await authService.getCurrentUser(req.user.userId);

    res.status(200).json({
        success: true,
        data: { user },
    });
}

export async function forgotPasswordHandler(
    req: Request,
    res: Response<ApiMessageResponse>
): Promise<void> {
    await authService.forgotPassword(req.body as ForgotPasswordInput);

    res.status(200).json({
        success: true,
        message:
            "If an account with that email exists, password reset instructions have been processed.",
    });
}

export async function resetPasswordHandler(
    req: Request,
    res: Response<ApiMessageResponse>
): Promise<void> {
    await authService.resetPassword(req.body as ResetPasswordInput);

    clearAuthCookie(res);

    res.status(200).json({
        success: true,
        message: "Password has been reset successfully.",
    });
}

export async function logoutUser(
    req: Request,
    res: Response<ApiMessageResponse>
){

    clearAuthCookie(res);

    res.status(200).json({
        success: true,
        message: " logged out successfully",
    });
}
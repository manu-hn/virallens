import type { NextFunction, Request, Response } from "express";
import { findUserAuthStateById } from "../model/user.model.js";
import { AppError } from "../utils/AppError.js";
import {
    AUTH_COOKIE_NAME,
    getCookieFromRequest,
} from "../utils/cookie.utils.js";
import { verifyAccessToken } from "../utils/jwt.utils.js";

function extractAccessToken(req: Request): string | null {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        const bearerToken = authHeader.slice("Bearer ".length).trim();
        if (bearerToken.length > 0) {
            return bearerToken;
        }
    }

    const cookieToken = getCookieFromRequest(req, AUTH_COOKIE_NAME);
    if (cookieToken && cookieToken.length > 0) {
        return cookieToken;
    }

    return null;
}

/**
 * Authenticates incoming requests via the `Authorization: Bearer <token>` header
 * or the `access_token` HttpOnly cookie.
 * Populates `req.user` exclusively from the verified JWT `sub` claim.
 */
export async function authenticate(
    req: Request,
    _res: Response,
    next: NextFunction
): Promise<void> {
    const token = extractAccessToken(req);

    if (!token) {
        next(
            new AppError("Authentication required", 401, {
                code: "UNAUTHORIZED",
            })
        );
        return;
    }

    try {
        const payload = verifyAccessToken(token);
        const userAuthState = await findUserAuthStateById(payload.sub);

        if (
            !userAuthState ||
            userAuthState.token_version !== payload.tokenVersion
        ) {
            next(
                new AppError("Authentication token is no longer valid", 401, {
                    code: "TOKEN_REVOKED",
                })
            );
            return;
        }

        req.user = {
            userId: userAuthState.id,
            tokenVersion: userAuthState.token_version,
        };

        next();
    } catch (error) {
        next(error);
    }
}

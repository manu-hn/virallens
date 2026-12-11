import jwt, { type SignOptions } from "jsonwebtoken";
import { JWT_EXPIRES_IN, JWT_SECRET } from "../config/env.js";
import type { JwtAccessPayload } from "../types/auth.types.js";
import { AppError } from "./AppError.js";

/** Signs a JWT access token with the user's ID in the `sub` claim.  */
export function signAccessToken(userId: string, tokenVersion: number): string {
    const options: SignOptions = {
        subject: userId,
        expiresIn: JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
    };

    return jwt.sign({ tokenVersion }, JWT_SECRET, options);
}

/** Verifies a JWT signature and expiration and validates required claims.  */
export function verifyAccessToken(token: string): JwtAccessPayload {
    try {
        const decoded = jwt.verify(token, JWT_SECRET);

        if (typeof decoded !== "object" || decoded === null) {
            throw new AppError("Invalid authentication token", 401, {
                code: "INVALID_TOKEN",
            });
        }

        const sub = decoded.sub;
        const tokenVersion = (decoded as Record<string, unknown>)["tokenVersion"];

        if (
            typeof sub !== "string" ||
            sub.length === 0 ||
            typeof tokenVersion !== "number" ||
            !Number.isInteger(tokenVersion)
        ) {
            throw new AppError("Invalid authentication token", 401, {
                code: "INVALID_TOKEN",
            });
        }

        return {
            sub,
            tokenVersion,
            iat: decoded.iat,
            exp: decoded.exp,
        };
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        if (error instanceof jwt.TokenExpiredError) {
            throw new AppError("Authentication token has expired", 401, {
                code: "TOKEN_EXPIRED",
            });
        }

        throw new AppError("Invalid authentication token", 401, {
            code: "INVALID_TOKEN",
        });
    }
}

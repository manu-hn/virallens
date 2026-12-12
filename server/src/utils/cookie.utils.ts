import type { CookieOptions, Request, Response } from "express";
import { JWT_EXPIRES_IN, NODE_ENV } from "../config/env.js";

export const AUTH_COOKIE_NAME = "access_token";

const DEFAULT_COOKIE_MAX_AGE_MS = 15 * 60 * 1000;

/**
 * Converts JWT duration strings (e.g. "15m", "2h", "7d", "900") into milliseconds.
 */
function parseDurationToMs(duration: string): number {
    const trimmed = duration.trim();
    const numericOnly = /^\d+$/.test(trimmed);
    if (numericOnly) {
        return Number(trimmed) * 1000;
    }

    const match = /^(\d+)\s*(ms|s|m|h|d)$/i.exec(trimmed);
    if (!match) {
        return DEFAULT_COOKIE_MAX_AGE_MS;
    }

    const amount = Number(match[1]);
    const unit = (match[2] ?? "m").toLowerCase();

    switch (unit) {
        case "ms":
            return amount;
        case "s":
            return amount * 1000;
        case "m":
            return amount * 60 * 1000;
        case "h":
            return amount * 60 * 60 * 1000;
        case "d":
            return amount * 24 * 60 * 60 * 1000;
        default:
            return DEFAULT_COOKIE_MAX_AGE_MS;
    }
}

function getAuthCookieOptions(): CookieOptions {
    return {
        httpOnly: true,
        secure: NODE_ENV === "production",
        sameSite: "none",
        path: "/",
        maxAge: parseDurationToMs(JWT_EXPIRES_IN),
    };
}

/**
 * Sets the signed JWT in an HttpOnly cookie on the Express response.
 */
export function setAuthCookie(res: Response, token: string): void {
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
}

/**
 * Clears the auth cookie on the Express response.
 */
export function clearAuthCookie(res: Response): void {
    res.clearCookie(AUTH_COOKIE_NAME, {
        httpOnly: true,
        secure: NODE_ENV === "production",
        sameSite: "none",
        path: "/",
    });
}

/**
 * Extracts a specific cookie value from the raw `Cookie` request header.
 */
export function getCookieFromRequest(
    req: Request,
    cookieName: string
): string | null {
    const cookieHeader = req.headers.cookie;
    if (!cookieHeader) {
        return null;
    }

    const pairs = cookieHeader.split(";");
    for (const pair of pairs) {
        const separatorIndex = pair.indexOf("=");
        if (separatorIndex === -1) {
            continue;
        }

        const name = pair.slice(0, separatorIndex).trim();
        if (name !== cookieName) {
            continue;
        }

        const rawValue = pair.slice(separatorIndex + 1).trim();
        try {
            return decodeURIComponent(rawValue);
        } catch {
            return rawValue;
        }
    }

    return null;
}

import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { NODE_ENV } from "../config/env.js";
import type { ApiErrorDetail, ApiErrorResponse } from "../types/api.types.js";
import { AppError } from "../utils/AppError.js";
import multer from "multer";

interface BodyParserSyntaxError extends SyntaxError {
    status?: number;
}

function isBodyParserSyntaxError(err: unknown): err is BodyParserSyntaxError {
    return (
        err instanceof SyntaxError &&
        typeof (err as BodyParserSyntaxError).status === "number" &&
        (err as BodyParserSyntaxError).status === 400 &&
        "body" in err
    );
}

/**
 * Handles unmatched routes by forwarding a 404 AppError to the global error handler.
 */
export function notFoundHandler(
    req: Request,
    _res: Response,
    next: NextFunction
): void {
    next(
        new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, {
            code: "NOT_FOUND",
        })
    );
}

/**
 * Global Express error-handling middleware.
 */
export function errorHandler(
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
): void {
    let statusCode = 500;
    let message = "Internal server error";
    let code: string | undefined = "INTERNAL_SERVER_ERROR";
    let details: ApiErrorDetail[] | undefined;

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
        code = err.code;
        details = err.details;

        if (!err.isOperational) {
            console.error("Non-operational application error:", err);
        }
    } else if (err instanceof ZodError) {
        statusCode = 400;
        message = "Request validation failed";
        code = "VALIDATION_ERROR";
        details = err.issues.map((issue) => ({
            field: issue.path.map(String).join("."),
            message: issue.message,
        }));
    } else if (isBodyParserSyntaxError(err)) {
        statusCode = 400;
        message = "Invalid JSON payload";
        code = "INVALID_JSON";
    } else if (err instanceof multer.MulterError) {
        statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;

        message =
            err.code === "LIMIT_FILE_SIZE"
                ? "File exceeds the maximum allowed size of 10 MiB"
                : "File upload failed";

        code =
            err.code === "LIMIT_FILE_SIZE"
                ? "FILE_TOO_LARGE"
                : "FILE_UPLOAD_ERROR";
    }

    else {
        console.error("Unhandled error:", err);
        if (NODE_ENV === "development" && err instanceof Error) {
            message = err.message;
        }
    }

    const payload: ApiErrorResponse = {
        success: false,
        error: {
            message,
            ...(code !== undefined ? { code } : {}),
            ...(details !== undefined ? { details } : {}),
        },
    };

    res.status(statusCode).json(payload);
}

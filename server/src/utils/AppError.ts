import type { ApiErrorDetail } from "../types/api.types.js";

export class AppError extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean;
    public readonly code?: string | undefined;
    public readonly details?: ApiErrorDetail[] | undefined;

    constructor(
        message: string,
        statusCode = 500,
        options?: {
            isOperational?: boolean;
            code?: string;
            details?: ApiErrorDetail[];
        }
    ) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.isOperational = options?.isOperational ?? true;
        this.code = options?.code;
        this.details = options?.details;

        Object.setPrototypeOf(this, new.target.prototype);
    }
}


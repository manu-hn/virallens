import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import type { ApiErrorDetail,  } from "../types/api.types.js";
import { AppError } from "../utils/AppError.js";

export interface ValidationSchemas {
    body?: ZodType;
    query?: ZodType;
    params?: ZodType;
}

function formatZodIssues(
    issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
    source: string
): ApiErrorDetail[] {
    return issues.map((issue) => ({
        field:
            issue.path.length > 0
                ? `${source}.${issue.path.map(String).join(".")}`
                : source,
        message: issue.message,
    }));
}

/**
 * Reusable Express middleware that validates request params, query, and body with Zod.
 */
export function validateRequest(schemas: ValidationSchemas) {

    return (req: Request, _res: Response, next: NextFunction): void => {
        const details: ApiErrorDetail[] = [];

        if (schemas.params) {
            const parsedParams = schemas.params.safeParse(req.params);
            if (!parsedParams.success) {
                details.push(
                    ...formatZodIssues(parsedParams.error.issues, "params")
                );
            }
        }

        if (schemas.query) {
            const parsedQuery = schemas.query.safeParse(req.query);
            if (!parsedQuery.success) {
                details.push(
                    ...formatZodIssues(parsedQuery.error.issues, "query")
                );
            }
        }

        if (schemas.body) {
            const parsedBody = schemas.body.safeParse(req.body);
            if (!parsedBody.success) {
                details.push(
                    ...formatZodIssues(parsedBody.error.issues, "body")
                );
            } else {
                req.body = parsedBody.data;
            }
        }

        if (details.length > 0) {
            next(
                new AppError("Request validation failed", 400, {
                    code: "VALIDATION_ERROR",
                    details,
                })
            );
            return;
        }

        next();
    };
}

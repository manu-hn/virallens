
import type { Request, Response, NextFunction } from "express";
import { pool } from "../config/database.js";
import { searchSimilarChunks } from "../services/semantic-search.service.js";
import { generateAnswer } from "../services/answer-generation.service.js";
import { AppError } from "../utils/AppError.js";

export async function createChatResponse(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const userId = req.user?.userId;
        const { question, documentIds } = req.body;

        if (!userId) {
            throw new AppError("Authentication required", 401, {
                code: "UNAUTHORIZED",
            });
        }

        if (
            typeof question !== "string" ||
            !question.trim()
        ) {
            throw new AppError("A valid question is required", 400, {
                code: "INVALID_QUESTION",
            });
        }

        if (question.length > 2000) {
            throw new AppError("Question cannot exceed 2000 characters", 400, {
                code: "QUESTION_TOO_LONG",
            });
        }

        // Validate selected document IDs.
        if (
            !Array.isArray(documentIds) ||
            documentIds.length === 0 ||
            documentIds.some(
                (id: unknown) =>
                    typeof id !== "string" ||
                    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
            )
        ) {
            throw new AppError(
                "Select at least one valid document",
                400,
                { code: "INVALID_DOCUMENT_IDS" }
            );
        }

        if (new Set(documentIds).size !== documentIds.length) {
            throw new AppError(
                "Duplicate document IDs are not allowed",
                400,
                { code: "DUPLICATE_DOCUMENT_IDS" }
            );
        }

        // Verify that every selected document belongs to this user
        // and has completed processing.
        const documentResult = await pool.query(
            `SELECT id
             FROM documents
             WHERE user_id = $1
               AND id = ANY($2::uuid[])
               AND status = 'completed'`,
            [userId, documentIds]
        );

        if (documentResult.rows.length !== documentIds.length) {
            throw new AppError(
                "One or more selected documents are unavailable or not ready",
                400,
                { code: "INVALID_OR_UNAVAILABLE_DOCUMENTS" }
            );
        }

        // Retrieve chunks only from selected documents.
        const chunks = await searchSimilarChunks(
            question.trim(),
            userId,
            {
                limit: 5,
                minSimilarity: 0.40,
                documentIds,
            }
        );

        // Generate a document-grounded answer.
        const result = await generateAnswer({
            question: question.trim(),
            chunks,
        });

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
}


import type { Request, Response, NextFunction } from "express";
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
        const { question } = req.body;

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

        // Step 1: Retrieve relevant document chunks.
        const chunks = await searchSimilarChunks(
            question.trim(),
            userId,
            {
    limit: 5,
     minSimilarity: 0.40,
}
        );

        // Step 2: Generate a document-grounded answer.
        const result = await generateAnswer({
            question: question.trim(),
            chunks,
        });

        // Step 3: Return answer and citations.
        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

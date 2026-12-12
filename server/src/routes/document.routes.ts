import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";
import { uploadFilesWithMulter } from "../controllers/document.controller.js";
import { extractDocumentText } from "../services/document-processing.service.js";
import { pool } from "../config/database.js";
import { chunkDocumentPages } from "../utils/chunking.js";
import { persistDocumentChunks } from "../services/document-chunk.service.js";
import {
    generateAndStoreDocumentEmbeddings,
} from "../services/document-embedding.service.js";
import { searchSimilarChunks } from "../services/semantic-search.service.js";

const documentRouter = Router();

documentRouter.post(
    "/files/upload",
    authenticate,
    upload.single("file"),
    uploadFilesWithMulter
);

documentRouter.post(
    "/:documentId/extract",
    authenticate,
    async (req, res, next) => {
        try {
            const { documentId } = req.params;
            const userId = req.user?.userId;

            if (!userId) {
                return res.status(401).json({
                    message: "Authentication required",
                });
            }

            // Fetch document using both document ID and authenticated user ID
            const result = await pool.query(
                `SELECT storage_path
                 FROM documents
                 WHERE id = $1 AND user_id = $2`,
                [documentId, userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Document not found",
                });
            }

            const pages = await extractDocumentText(
                result.rows[0].storage_path
            );
            const chunks = chunkDocumentPages(documentId, pages);
console.log(
    "Generated chunks with headings:",
    chunks.map(chunk => ({
        pageNumber: chunk.pageNumber,
        chunkIndex: chunk.chunkIndex,
        documentHeading: chunk.documentHeading,
    }))
);
            const totalChunks = await persistDocumentChunks(
    documentId,
    userId,
    chunks
);

if (totalChunks === null) {
    return res.status(404).json({
        success: false,
        message: "Document not found",
    });
}

         

          return res.status(200).json({
    success: true,
    message: "PDF extracted, chunked and saved successfully",
    documentId,
    totalPages: pages.length,
    totalChunks,
});
        } catch (error) {
            next(error);
        }
    }
);



documentRouter.post(
    "/:documentId/generate-embeddings",
    authenticate,
    async (req, res, next) => {
        try {
            const { documentId } = req.params;
            const userId = req.user?.userId;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required",
                });
            }

            const totalEmbeddings =
                await generateAndStoreDocumentEmbeddings(
                    documentId,
                    userId
                );

            if (totalEmbeddings === null) {
                return res.status(404).json({
                    success: false,
                    message: "Document or chunks not found",
                });
            }

            return res.status(200).json({
                success: true,
                message: "Document embeddings generated and stored successfully",
                documentId,
                totalEmbeddings,
            });
        } catch (error) {
            next(error);
        }
    }
);


documentRouter.post(
    "/search",
    authenticate,
    async (req, res, next) => {
        try {
            const userId = req.user?.userId;
            const { question, limit = 5 } = req.body;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required",
                });
            }

            if (
                typeof question !== "string" ||
                !question.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "A valid search question is required",
                });
            }

            if (
                !Number.isInteger(limit) ||
                limit < 1 ||
                limit > 20
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Limit must be an integer between 1 and 20",
                });
            }

            const results = await searchSimilarChunks(
                question,
                userId,
                limit
            );

            return res.status(200).json({
                success: true,
                question,
                totalResults: results.length,
                results: results.map((chunk) => ({
                    content: chunk.content,
                     documentHeading: chunk.documentHeading,
                    reference: {
                        documentId: chunk.documentId,
                        filename: chunk.filename,
                        pageNumber: chunk.pageNumber,
                        chunkIndex: chunk.chunkIndex,
                        chunkId: chunk.id,
                    },
                    similarity: chunk.similarity,
                })),
            });

        } catch (error) {
            next(error);
        }
    }
);





export default documentRouter;
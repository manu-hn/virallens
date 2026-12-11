import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";
import { uploadFilesWithMulter } from "../controllers/document.controller.js";
import { extractDocumentText } from "../services/document-processing.service.js";
import { pool } from "../config/database.js";
import { chunkDocumentPages } from "../utils/chunking.js";
import { persistDocumentChunks } from "../services/document-chunk.service.js";

import { generateEmbeddings } from "../services/embedding.service.js";
import {
    generateAndStoreDocumentEmbeddings,
} from "../services/document-embedding.service.js";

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

            // Start Chunks

            const embeddings = await generateEmbeddings(
    chunks?.map((chunk) => chunk.content)
);

console.log("Generated embeddings:", embeddings.length);
console.log(
    "First embedding dimensions:",
    embeddings[0]?.embedding.length
);
console.log("Voyage embedding indexes:", embeddings.map((item) => item.index));

// End Chunks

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





export default documentRouter;
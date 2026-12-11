
import { pool } from "../config/database.js";
import { replaceDocumentChunks } from "../model/document-chunk.model.js";
import type { DocumentChunk } from "../utils/chunking.js";

export async function persistDocumentChunks(
    documentId: string,
    userId: string,
    chunks: DocumentChunk[]
): Promise<number | null> {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Verify that this document belongs to the authenticated user.
        const documentResult = await client.query(
            `SELECT id
             FROM documents
             WHERE id = $1 AND user_id = $2
             FOR UPDATE`,
            [documentId, userId]
        );

        if (documentResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return null;
        }

        await replaceDocumentChunks(
            client,
            documentId,
            userId,
            chunks
        );

        await client.query("COMMIT");

        return chunks.length;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

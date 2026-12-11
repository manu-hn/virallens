
import { pool } from "../config/database.js";
import { voyageConfig } from "../config/voyage.js";
import { generateEmbeddings } from "./embedding.service.js";

export async function generateAndStoreDocumentEmbeddings(
    documentId: string,
    userId: string
): Promise<number | null> {
    // Step 1: Fetch chunks belonging to the authenticated user.
    const result = await pool.query(
        `SELECT chunk_index, content
         FROM document_chunks
         WHERE document_id = $1 AND user_id = $2
         ORDER BY chunk_index`,
        [documentId, userId]
    );

    if (result.rows.length === 0) {
        return null;
    }

    const chunks = result.rows as {
        chunk_index: number;
        content: string;
    }[];

    // Step 2: Generate embeddings through Voyage AI.
    const embeddings = await generateEmbeddings(
        chunks.map((chunk) => chunk.content)
    );

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Step 3: Verify document ownership and lock the document.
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

        // Step 4: Persist each embedding against its original chunk.
        for (const item of embeddings) {
            const chunk = chunks[item.index];

            if (!chunk) {
                throw new Error("Embedding-to-chunk mapping failed");
            }

            const vector = `[${item.embedding.join(",")}]`;

            const updateResult = await client.query(
                `UPDATE document_chunks
                 SET embedding = $1::public.vector,
                     embedding_model = $2,
                     embedded_at = NOW()
                 WHERE document_id = $3
                   AND user_id = $4
                   AND chunk_index = $5
                   AND content = $6`,
                [
                    vector,
                    voyageConfig.model,
                    documentId,
                    userId,
                    chunk.chunk_index,
                    chunk.content,
                ]
            );

            if (updateResult.rowCount !== 1) {
                throw new Error(
                    `Failed to persist embedding for chunk ${chunk.chunk_index}`
                );
            }
        }

        // Step 5: Commit all updates together.
        await client.query("COMMIT");

        return embeddings.length;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

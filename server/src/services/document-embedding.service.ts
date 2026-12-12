
import { pool } from "../config/database.js";
import { voyageConfig } from "../config/voyage.js";
import { sleep } from "../utils/constants.js";
import { generateEmbeddings, type GeneratedEmbedding } from "./embedding.service.js";



const MAX_ESTIMATED_BATCH_TOKENS = 3_000;
const MIN_REQUEST_INTERVAL_MS = 20_000;

function estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
}

function createEmbeddingBatches<T extends { content: string }>(
    chunks: T[]
): T[][] {
    const batches: T[][] = [];
    let currentBatch: T[] = [];
    let currentTokens = 0;

    for (const chunk of chunks) {
        const tokens = estimateTokens(chunk.content);

        if (tokens > MAX_ESTIMATED_BATCH_TOKENS) {
            throw new Error(
                "A document chunk exceeds the configured embedding batch limit"
            );
        }

        if (
            currentBatch.length > 0 &&
            currentTokens + tokens > MAX_ESTIMATED_BATCH_TOKENS
        ) {
            batches.push(currentBatch);
            currentBatch = [];
            currentTokens = 0;
        }

        currentBatch.push(chunk);
        currentTokens += tokens;
    }

    if (currentBatch.length > 0) {
        batches.push(currentBatch);
    }

    return batches;
}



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

   // Step 2: Generate embeddings in sequential batches.
const batches = createEmbeddingBatches(chunks);

const embeddings: GeneratedEmbedding[] = [];
let lastRequestStartedAt = 0;
let globalIndex = 0;

for (const batch of batches) {
    if (lastRequestStartedAt > 0) {
        const elapsed = Date.now() - lastRequestStartedAt;
        const remaining = MIN_REQUEST_INTERVAL_MS - elapsed;

        if (remaining > 0) {
            await sleep(remaining);
        }
    }

    lastRequestStartedAt = Date.now();

    const batchEmbeddings = await generateEmbeddings(
        batch.map((chunk) => chunk.content),
        "document"
    );

    for (const item of batchEmbeddings) {
        embeddings.push({
            index: globalIndex + item.index,
            embedding: item.embedding,
        });
    }

    globalIndex += batch.length;
}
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

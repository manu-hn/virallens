
import { pool } from "../config/database.js";
import { generateEmbeddings } from "./embedding.service.js";



export interface RetrievedChunk {
    id: string;
    documentId: string;
    filename: string;
    documentHeading: string | null;
    pageNumber: number;
    chunkIndex: number;
    content: string;
    similarity: number;
}

export async function searchSimilarChunks(
    question: string,
    userId: string,
    limit: number = 5
): Promise<RetrievedChunk[]> {

    if (!question.trim()) {
        throw new Error("Search question cannot be empty");
    }

    if (!userId) {
        throw new Error("User ID is required");
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
        throw new Error("Search limit must be between 1 and 20");
    }

    // Generate query embedding.
    const [queryEmbedding] = await generateEmbeddings(
        [question],
        "query"
    );

    if (!queryEmbedding) {
        throw new Error("Failed to generate query embedding");
    }

    const vectorString =
        `[${queryEmbedding.embedding.join(",")}]`;

    // Retrieve the most relevant chunks belonging to this user.
    const result = await pool.query<RetrievedChunk>(
        `
      SELECT
    dc.id,
    dc.document_id AS "documentId",
    d.filename,
    dc.document_heading AS "documentHeading",
    dc.page_number AS "pageNumber",
    dc.chunk_index AS "chunkIndex",
    dc.content,
    (
        1 - (dc.embedding <=> $1::public.vector)
    )::float8 AS similarity

        FROM public.document_chunks dc

        INNER JOIN public.documents d
            ON d.id = dc.document_id
            AND d.user_id = dc.user_id

        WHERE dc.user_id = $2
            AND dc.embedding IS NOT NULL

        ORDER BY dc.embedding <=> $1::public.vector ASC

        LIMIT $3
        `,
        [vectorString, userId, limit]
    );

 

    return result.rows;
}

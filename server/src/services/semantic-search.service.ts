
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

type SearchOptions = {
    limit?: number;
    documentIds?: string[];
    minSimilarity?: number;
};

export async function searchSimilarChunks(
    question: string,
    userId: string,
    options: SearchOptions = {}
): Promise<RetrievedChunk[]> {

    const {
        limit = 5,
        documentIds,
        minSimilarity = 0.40,
    } = options;

    if (!question.trim()) {
        throw new Error("Search question cannot be empty");
    }

    if (!userId) {
        throw new Error("User ID is required");
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
        throw new Error("Search limit must be between 1 and 20");
    }

    if (
        !Number.isFinite(minSimilarity) ||
        minSimilarity < -1 ||
        minSimilarity > 1
    ) {
        throw new Error("Invalid similarity threshold");
    }

    if (
        documentIds !== undefined &&
        (
            !Array.isArray(documentIds) ||
            documentIds.length === 0 ||
            documentIds.some(
                (id) => typeof id !== "string" || !id.trim()
            ) ||
            new Set(documentIds).size !== documentIds.length
        )
    ) {
        throw new Error("At least one valid, unique document ID is required");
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
            AND d.status = 'completed'
            AND (
                1 - (dc.embedding <=> $1::public.vector)
            ) >= $3
            AND (
                $4::uuid[] IS NULL
                OR dc.document_id = ANY($4::uuid[])
            )

        ORDER BY dc.embedding <=> $1::public.vector ASC

        LIMIT $5
        `,
        [
            vectorString,
            userId,
            minSimilarity,
            documentIds ?? null,
            limit,
        ]
    );

    return result.rows;
}

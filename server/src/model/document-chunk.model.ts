import type { PoolClient } from "pg";
import type { DocumentChunk } from "../utils/chunking.js";

export async function replaceDocumentChunks(
    client: PoolClient,
    documentId: string,
    userId: string,
    chunks: DocumentChunk[]
): Promise<void> {
    // Remove previously generated chunks for this document.
    await client.query(
        `DELETE FROM public.document_chunks
         WHERE document_id = $1 AND user_id = $2`,
        [documentId, userId]
    );

    if (chunks.length === 0) {
        return;
    }

    const values: unknown[] = [];

    const placeholders = chunks.map((chunk, index) => {
        const offset = index * 6;

        values.push(
            documentId,
            userId,
            chunk.chunkIndex,
            chunk.pageNumber,
            chunk.content,
            chunk.documentHeading
        );

        return `(
            $${offset + 1},
            $${offset + 2},
            $${offset + 3},
            $${offset + 4},
            $${offset + 5},
            $${offset + 6}
        )`;
    });

    await client.query(
        `INSERT INTO public.document_chunks
            (document_id, user_id, chunk_index, page_number, content, document_heading)
         VALUES ${placeholders.join(", ")}`,
        values
    );
}

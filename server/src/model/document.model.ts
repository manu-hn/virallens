
import { pool } from "../config/database.js";

type CreateDocumentInput = {
    id: string;
    userId: string;
    filename: string;
    storagePath: string;
    mimeType: string;
    fileSize: number;
};

export type DocumentStatus =
    | "uploaded"
    | "processing"
    | "completed"
    | "failed";

export const updateDocumentStatus = async (
    documentId: string,
    userId: string,
    status: DocumentStatus
): Promise<boolean> => {
    const result = await pool.query(
        `UPDATE documents
         SET status = $1,
             updated_at = NOW()
         WHERE id = $2 AND user_id = $3
         RETURNING id`,
        [status, documentId, userId]
    );

    return result.rowCount === 1;
};


export const createDocument = async (
    data: CreateDocumentInput
) => {
    const result = await pool.query(
        `INSERT INTO documents (
            id, user_id, filename, storage_path, mime_type, file_size
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *`,
        [
            data.id,
            data.userId,
            data.filename,
            data.storagePath,
            data.mimeType,
            data.fileSize
        ]
    );

    return result.rows[0];
};

export const getDocumentsByUserId = async (userId: string) => {
    const result = await pool.query(
        `SELECT
            id,
            filename,
            mime_type AS "mimeType",
            file_size AS "fileSize",
            status,
            created_at AS "createdAt",
            updated_at AS "updatedAt"
         FROM documents
         WHERE user_id = $1
         ORDER BY created_at DESC`,
        [userId]
    );

    return result.rows;
};


export const getDocumentById = async (
    documentId: string,
    userId: string
) => {
    const result = await pool.query(
        `SELECT
            id,
            storage_path AS "storagePath"
         FROM documents
         WHERE id = $1 AND user_id = $2`,
        [documentId, userId]
    );

    return result.rows[0] ?? null;
};

export const deleteDocumentByUserId = async (
    documentId: string,
    userId: string
): Promise<boolean> => {
    const result = await pool.query(
        `DELETE FROM documents
         WHERE id = $1 AND user_id = $2
         RETURNING id`,
        [documentId, userId]
    );

    return result.rowCount === 1;

};

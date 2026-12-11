
import { pool } from "../config/database.js";

type CreateDocumentInput = {
    id: string;
    userId: string;
    filename: string;
    storagePath: string;
    mimeType: string;
    fileSize: number;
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

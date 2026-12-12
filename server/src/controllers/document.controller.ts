import type { Request, Response, NextFunction } from "express";
import { unlink, readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { isPdfValidator } from "../validators/document.validator.js";
import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";
import { createDocument, deleteDocumentByUserId, getDocumentById, getDocumentsByUserId } from "../model/document.model.js";

export async function uploadFilesWithMulter(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const file = req.file;

    const userId = req.user?.userId


    if (!userId) {
        return res.status(401).json({
            message: "Authentication required",
        });
    }
    try {
        const documentId = randomUUID();
        if (!file) {
            return res.status(400).json({
                message: "No file uploaded",
            });
        }

        const valid = await isPdfValidator(file.path);

        if (!valid) {
            return res.status(415).json({
                message: "Invalid PDF file",
            });
        }
        // Read the validated PDF into a buffer for upload
        const fileBuffer = await readFile(file.path);

        const storagePath = `${userId}/${documentId}/original.pdf`;

        const { data, error } = await supabase.storage
            .from("user-documents")
            .upload(storagePath, fileBuffer, {
                contentType: "application/pdf",
                upsert: false,
            });

          if (error || !data) {
    throw new AppError("Failed to upload document", 500, {
        code: "STORAGE_UPLOAD_FAILED",
    });
}
const document = await createDocument({
    id: documentId,
    userId,
    filename: file.originalname,
    storagePath: `${data?.path}`,
    mimeType: "application/pdf",
    fileSize: file.size,
});
            

        

        return res.status(201).json({
            message: "Document uploaded successfully",
            documentId,
            storagePath: data.path,
        });

    } catch (error) {
        next(error);

    }
    finally {
        if (file) {
            await unlink(file.path).catch(() => {
                // Log cleanup failure without exposing filesystem paths.
            });
        }
    }
}

export async function getUserDocuments(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const userId = req.user?.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        const documents = await getDocumentsByUserId(userId);

        return res.status(200).json({
            success: true,
            totalDocuments: documents.length,
            documents,
        });
    } catch (error) {
        next(error);
    }
}

export async function deleteUserDocument(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const userId = req.user?.userId;
        const documentId = req.params.documentId;

if (typeof documentId !== "string" || !documentId.trim()) {
    return res.status(400).json({
        success: false,
        message: "Invalid document ID",
    });
}

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        const document = await getDocumentById(
            documentId,
            userId
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found",
            });
        }

        const { error } = await supabase.storage
            .from("user-documents")
            .remove([document.storagePath]);

        if (error) {
            throw new AppError(
                "Failed to delete document from storage",
                500,
                { code: "STORAGE_DELETE_FAILED" }
            );
        }

        const deleted = await deleteDocumentByUserId(
            documentId,
            userId
        );

        if (!deleted) {
            throw new AppError(
                "Failed to delete document record",
                500,
                { code: "DOCUMENT_DELETE_FAILED" }
            );
        }

        return res.status(200).json({
            success: true,
            message: "Document deleted successfully",
        });

    } catch (error) {
        next(error);
    }
}


export async function getDocumentPreview(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const userId = req.user?.userId;
        const documentId = req.params.documentId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        if (
            typeof documentId !== "string" ||
            !documentId.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID",
            });
        }

        const document = await getDocumentById(
            documentId,
            userId
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found",
            });
        }

        const { data, error } = await supabase.storage
            .from("user-documents")
            .createSignedUrl(
                document.storagePath,
                60 * 5
            );

        if (error || !data?.signedUrl) {
            throw new AppError(
                "Failed to generate document preview URL",
                500,
                { code: "PREVIEW_URL_GENERATION_FAILED" }
            );
        }

        return res.status(200).json({
            success: true,
            previewUrl: data.signedUrl,
            expiresIn: 300,
        });

    } catch (error) {
        next(error);
    }
}
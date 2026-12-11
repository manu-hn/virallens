import multer from "multer";
import path from "node:path";
import { AppError } from "../utils/AppError.js";

export const upload = multer({
    dest: "uploads/",
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
    },
    fileFilter: (_req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (
            extension !== ".pdf" ||
            file.mimetype !== "application/pdf"
        ) {
            callback(
                new AppError("Only PDF files are allowed", 415, {
                    code: "INVALID_FILE_TYPE",
                })
            );
        }

        callback(null, true);
    },
});
import nodemailer, { type Transporter } from "nodemailer";
import {
    SMTP_HOST,
    SMTP_PASSWORD,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
} from "./env.js";

/**
 * Reusable Nodemailer SMTP transporter configured from validated environment variables.
 */
export const transporter: Transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    auth: {
        user: SMTP_USER,
        pass: SMTP_PASSWORD,
    },
});

/**
 * Verifies SMTP server connectivity and authentication credentials.
 */
export async function verifyEmailTransport(): Promise<boolean> {
    await transporter.verify();
    return true;
}



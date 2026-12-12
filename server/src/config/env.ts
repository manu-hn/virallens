import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const booleanStringSchema = z
    .enum(["true", "false"])
    .transform((value) => value === "true");

const envSchema = z.object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    PORT: z.coerce.number().int().positive().default(5000),
    NODE_ENV: z
        .enum(["development", "test", "production"])
        .default("development"),
    JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
    JWT_EXPIRES_IN: z.string().min(1).default("15m"),
    CORS_ORIGIN: z.string().min(1).default("http://localhost:3000"),
    FRONTEND_URL: z.string().trim().url("FRONTEND_URL must be a valid URL"),
    PASSWORD_RESET_EXPIRES_MINUTES: z.coerce
        .number()
        .int()
        .positive()
        .default(15),
    SMTP_HOST: z.string().trim().min(1, "SMTP_HOST is required"),
    SMTP_PORT: z.coerce
        .number()
        .int()
        .positive("SMTP_PORT must be a positive integer"),
    SMTP_SECURE: z.union([z.boolean(), booleanStringSchema]),
    SMTP_USER: z.string().trim().min(1, "SMTP_USER is required"),
    SMTP_PASSWORD: z.string().min(1, "SMTP_PASSWORD is required"),
    MAIL_FROM: z.string().trim().min(1, "MAIL_FROM is required"),
    SUPABASE_URL: z.string().min(1, "SUPABASE_URL is required"),
    SUPABASE_PUBLISHABLE_KEY: z.string().min(1, "SUPABASE_PUBLISHABLE_KEY is required"),
    SUPABASE_SECRET_KEY: z.string().min(1, "SUPABASE_SECRET_KEY is required"),
    VOYAGE_API_KEY: z.string().min(1, "VOYAGE_API_KEY is required"),
    VOYAGE_EMBEDDING_MODEL: z.string().default("voyage-4"),
    VOYAGE_EMBEDDING_DIMENSIONS: z.coerce.number().positive().default(1024),
    GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is required"),
    GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error(
        "Missing or invalid required environment variables:",
        parsed.error.flatten().fieldErrors
    );
    process.exit(1);
}

export const env = parsed.data;

export const {
    DATABASE_URL,
    PORT,
    NODE_ENV,
    JWT_SECRET,
    JWT_EXPIRES_IN,
    CORS_ORIGIN,
    FRONTEND_URL,
    PASSWORD_RESET_EXPIRES_MINUTES,
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASSWORD,
    MAIL_FROM,
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY,
    VOYAGE_API_KEY,
    VOYAGE_EMBEDDING_MODEL,
    VOYAGE_EMBEDDING_DIMENSIONS,
    GEMINI_API_KEY,
    GEMINI_MODEL
} = env;

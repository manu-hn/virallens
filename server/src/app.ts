import cors from "cors";
import express, { type Express } from "express";
import { CORS_ORIGIN } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";
import { apiRouter } from "./routes/index.js";

function parseAllowedOrigins(originConfig: string): string[] {
    return originConfig
        .split(",")
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0);
}

export function createApp(): Express {
    const app = express();
    const allowedOrigins = parseAllowedOrigins(CORS_ORIGIN);

    app.use(
        cors({
            origin: allowedOrigins,
            credentials: true,
        })
    );

    app.use(express.json({ limit: "1mb" }));
    app.use(express.urlencoded({ extended: true }));

    app.use("/api", apiRouter);

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}

export const app = createApp();

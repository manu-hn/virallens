import type { Server } from "node:http";
import { app } from "./app.js";
import {
    closeDatabasePool,
    verifyDatabaseConnection,
} from "./config/database.js";
import { NODE_ENV, PORT } from "./config/env.js";

async function startServer(): Promise<void> {
    await verifyDatabaseConnection();
    console.log("Database connected successfully!");

    const server: Server = app.listen(PORT, () => {
        console.log(
            `ViralLens server running in ${NODE_ENV} mode on port ${PORT}`
        );
    });

    const shutdown = async (signal: string): Promise<void> => {
        console.log(`Received ${signal}. Shutting down gracefully...`);
        server.close(async () => {
            await closeDatabasePool();
            process.exit(0);
        });
        server.closeAllConnections();
    };

    process.on("SIGINT", () => {
        void shutdown("SIGINT");
    });

    process.on("SIGTERM", () => {
        void shutdown("SIGTERM");
    });
}

startServer().catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
});

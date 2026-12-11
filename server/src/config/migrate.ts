import fs from "node:fs/promises";
import path from "node:path";
import { closeDatabasePool, pool } from "./database.js";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "migrations");

async function runMigrations(): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                filename TEXT PRIMARY KEY,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);

        const entries = await fs.readdir(MIGRATIONS_DIR);
        const sqlFiles = entries
            .filter((file) => file.endsWith(".sql"))
            .sort();

        for (const filename of sqlFiles) {
            const existing = await client.query<{ filename: string }>(
                "SELECT filename FROM schema_migrations WHERE filename = $1",
                [filename]
            );

            if (existing.rowCount && existing.rowCount > 0) {
                console.log(`Skipping already applied migration: ${filename}`);
                continue;
            }

            const filePath = path.join(MIGRATIONS_DIR, filename);
            const sql = await fs.readFile(filePath, "utf8");

            await client.query("BEGIN");
            try {
                await client.query(sql);
                await client.query(
                    "INSERT INTO schema_migrations (filename) VALUES ($1)",
                    [filename]
                );
                await client.query("COMMIT");
                console.log(`Applied migration: ${filename}`);
            } catch (error) {
                await client.query("ROLLBACK");
                throw error;
            }
        }
    } finally {
        client.release();
        await closeDatabasePool();
    }
}

runMigrations().catch((error) => {
    console.error("Migration failed:", error);
    process.exit(1);
});

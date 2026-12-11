import { Pool } from "pg";
import fs from "node:fs";
import { DATABASE_URL } from "./env.js";

export const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: {
        rejectUnauthorized: true,
        ca: fs.readFileSync("./prod-ca-2021.crt", "utf8"),
    },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
});

pool.on("error", (error) => {
    console.error("Unexpected database error:", error);
});

export async function verifyDatabaseConnection(): Promise<void> {
    const client = await pool.connect();
    client.release();
}

export async function closeDatabasePool(): Promise<void> {
    await pool.end();
}

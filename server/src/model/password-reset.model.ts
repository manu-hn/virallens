import type { Pool, PoolClient } from "pg";
import { pool } from "../config/database.js";
import type { PasswordResetTokenRecord } from "../types/auth.types.js";

type Queryable = Pool | PoolClient;

export interface CreatePasswordResetTokenParams {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
}

export async function invalidateActiveResetTokensForUser(
    userId: string,
    client: Queryable = pool
): Promise<void> {
    const query = `
        UPDATE password_reset_tokens
        SET used_at = NOW()
        WHERE user_id = $1 AND used_at IS NULL
    `;

    await client.query(query, [userId]);
}

export async function createPasswordResetToken(
    params: CreatePasswordResetTokenParams,
    client: Queryable = pool
): Promise<PasswordResetTokenRecord> {
    const query = `
        INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
        VALUES ($1, $2, $3)
        RETURNING id, user_id, token_hash, expires_at, used_at, created_at
    `;

    const result = await client.query<PasswordResetTokenRecord>(query, [
        params.userId,
        params.tokenHash,
        params.expiresAt,
    ]);

    const record = result.rows[0];
    if (!record) {
        throw new Error("Failed to insert password reset token");
    }

    return record;
}

export async function findValidPasswordResetTokenByHash(
    tokenHash: string,
    client: Queryable = pool
): Promise<PasswordResetTokenRecord | null> {
    const query = `
        SELECT id, user_id, token_hash, expires_at, used_at, created_at
        FROM password_reset_tokens
        WHERE token_hash = $1
          AND used_at IS NULL
          AND expires_at > NOW()
        LIMIT 1
    `;

    const result = await client.query<PasswordResetTokenRecord>(query, [
        tokenHash,
    ]);
    return result.rows[0] ?? null;
}

export async function markPasswordResetTokenUsed(
    tokenId: string,
    client: Queryable = pool
): Promise<boolean> {
    const query = `
        UPDATE password_reset_tokens
        SET used_at = NOW()
        WHERE id = $1 AND used_at IS NULL
        RETURNING id
    `;

    const result = await client.query<{ id: string }>(query, [tokenId]);
    return (result.rowCount ?? 0) > 0;
}

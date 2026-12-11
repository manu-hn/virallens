import type { Pool, PoolClient } from "pg";
import { pool } from "../config/database.js";
import type { UserRecord } from "../types/auth.types.js";

type Queryable = Pool | PoolClient;

export interface CreateUserParams {
    name: string;
    email: string;
    passwordHash: string;
}

export interface UserAuthState {
    id: string;
    token_version: number;
}

export async function createUser(
    params: CreateUserParams,
    client: Queryable = pool
): Promise<UserRecord> {
    const query = `
        INSERT INTO users (name, email, password_hash)
        VALUES ($1, $2, $3)
        RETURNING id, name, email, password_hash, token_version, created_at, updated_at
    `;

    const result = await client.query<UserRecord>(query, [
        params.name,
        params.email,
        params.passwordHash,
    ]);

    const user = result.rows[0];
    if (!user) {
        throw new Error("Failed to insert user record");
    }

    return user;
}

export async function findUserByEmail(
    email: string,
    client: Queryable = pool
): Promise<UserRecord | null> {
    const query = `
        SELECT id, name, email, password_hash, token_version, created_at, updated_at
        FROM users
        WHERE email = $1
        LIMIT 1
    `;

    const result = await client.query<UserRecord>(query, [email]);
    return result.rows[0] ?? null;
}

export async function findUserById(
    id: string,
    client: Queryable = pool
): Promise<UserRecord | null> {
    const query = `
        SELECT id, name, email, password_hash, token_version, created_at, updated_at
        FROM users
        WHERE id = $1
        LIMIT 1
    `;

    const result = await client.query<UserRecord>(query, [id]);
    return result.rows[0] ?? null;
}

export async function findUserAuthStateById(
    id: string,
    client: Queryable = pool
): Promise<UserAuthState | null> {
    const query = `
        SELECT id, token_version
        FROM users
        WHERE id = $1
        LIMIT 1
    `;

    const result = await client.query<UserAuthState>(query, [id]);
    return result.rows[0] ?? null;
}

export async function updateUserPasswordAndIncrementTokenVersion(
    userId: string,
    passwordHash: string,
    client: Queryable = pool
): Promise<boolean> {
    const query = `
        UPDATE users
        SET
            password_hash = $2,
            token_version = token_version + 1,
            updated_at = NOW()
        WHERE id = $1
        RETURNING id
    `;

    const result = await client.query<{ id: string }>(query, [
        userId,
        passwordHash,
    ]);
    return (result.rowCount ?? 0) > 0;
}

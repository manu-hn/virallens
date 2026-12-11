import crypto from "node:crypto";

/**
 * Generates a cryptographically secure random hex token.
 */
export function generateSecureToken(byteLength = 32): string {
    return crypto.randomBytes(byteLength).toString("hex");
}

/**
 * Computes a deterministic SHA-256 hex digest of a raw token for safe database storage.
 */
export function hashToken(rawToken: string): string {
    return crypto.createHash("sha256").update(rawToken).digest("hex");
}

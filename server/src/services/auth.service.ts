import { pool } from "../config/database.js";
import { PASSWORD_RESET_EXPIRES_MINUTES } from "../config/env.js";
import {
    createPasswordResetToken,
    findValidPasswordResetTokenByHash,
    invalidateActiveResetTokensForUser,
    markPasswordResetTokenUsed,
} from "../model/password-reset.model.js";
import {
    createUser,
    findUserByEmail,
    findUserById,
    updateUserPasswordAndIncrementTokenVersion,
} from "../model/user.model.js";
import type {
    AuthTokenResponse,
    PublicUser,
    UserRecord,
} from "../types/auth.types.js";
import { AppError } from "../utils/AppError.js";
import { signAccessToken } from "../utils/jwt.utils.js";
import { hashPassword, verifyPassword } from "../utils/password.utils.js";
import { generateSecureToken, hashToken } from "../utils/token.utils.js";
import type {
    ForgotPasswordInput,
    LoginInput,
    ResetPasswordInput,
    SignupInput,
} from "../validators/auth.validator.js";
import { sendPasswordResetEmail } from "./email.service.js";

function toPublicUser(user: UserRecord): PublicUser {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.created_at.toISOString(),
        updatedAt: user.updated_at.toISOString(),
    };
}

function isUniqueViolationError(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: unknown }).code === "23505"
    );
}

export async function signup(input: SignupInput): Promise<PublicUser> {
    const existingUser = await findUserByEmail(input.email);
    if (existingUser) {
        throw new AppError("An account with this email already exists", 409, {
            code: "EMAIL_ALREADY_EXISTS",
        });
    }

    const passwordHash = await hashPassword(input.password);

    try {
        const createdUser = await createUser({
            name: input.name,
            email: input.email,
            passwordHash,
        });

        return toPublicUser(createdUser);
    } catch (error) {
        if (isUniqueViolationError(error)) {
            throw new AppError(
                "An account with this email already exists",
                409,
                { code: "EMAIL_ALREADY_EXISTS" }
            );
        }

        throw error;
    }
}

export async function login(input: LoginInput): Promise<AuthTokenResponse> {
    const user = await findUserByEmail(input.email);

    if (!user) {
        throw new AppError("Invalid email or password", 401, {
            code: "INVALID_CREDENTIALS",
        });
    }

    const isPasswordValid = await verifyPassword(
        input.password,
        user.password_hash
    );

    if (!isPasswordValid) {
        throw new AppError("Invalid email or password", 401, {
            code: "INVALID_CREDENTIALS",
        });
    }

    const token = signAccessToken(user.id, user.token_version);

    return {
        token,
        user: toPublicUser(user),
    };
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await findUserById(userId);

    if (!user) {
        throw new AppError("Authenticated user not found", 404, {
            code: "USER_NOT_FOUND",
        });
    }

    return toPublicUser(user);
}

export async function forgotPassword(
    input: ForgotPasswordInput
): Promise<void> {
    const user = await findUserByEmail(input.email);

    if (!user) {
        return;
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(
        Date.now() + PASSWORD_RESET_EXPIRES_MINUTES * 60 * 1000
    );

    let createdTokenId: string;
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        await invalidateActiveResetTokensForUser(user.id, client);
        const tokenRecord = await createPasswordResetToken(
            {
                userId: user.id,
                tokenHash,
                expiresAt,
            },
            client
        );
        createdTokenId = tokenRecord.id;
        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw error;
    } finally {
        client.release();
    }

    try {
        await sendPasswordResetEmail(user.email, rawToken);
    } catch (error: unknown) {
        // Ensure no valid, undisclosed reset token remains active if delivery fails.
        await markPasswordResetTokenUsed(createdTokenId).catch(
            (cleanupError: unknown) => {
                console.error(
                    "Failed to invalidate reset token after email delivery failure:",
                    cleanupError instanceof Error
                        ? cleanupError.message
                        : cleanupError
                );
            }
        );

        console.error(
            "Forgot-password email delivery failed (token invalidated):",
            error instanceof Error ? error.message : error
        );
    }
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
    const tokenHash = hashToken(input.token);
    const newPasswordHash = await hashPassword(input.newPassword);

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const resetRecord = await findValidPasswordResetTokenByHash(
            tokenHash,
            client
        );

        if (!resetRecord) {
            await client.query("ROLLBACK");
            throw new AppError(
                "Invalid or expired password reset token",
                400,
                { code: "INVALID_RESET_TOKEN" }
            );
        }

        const markedUsed = await markPasswordResetTokenUsed(
            resetRecord.id,
            client
        );

        if (!markedUsed) {
            await client.query("ROLLBACK");
            throw new AppError(
                "Invalid or expired password reset token",
                400,
                { code: "INVALID_RESET_TOKEN" }
            );
        }

        await invalidateActiveResetTokensForUser(resetRecord.user_id, client);

        const updatedUser = await updateUserPasswordAndIncrementTokenVersion(
            resetRecord.user_id,
            newPasswordHash,
            client
        );

        if (!updatedUser) {
            await client.query("ROLLBACK");
            throw new AppError("User account not found", 404, {
                code: "USER_NOT_FOUND",
            });
        }

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw error;
    } finally {
        client.release();
    }
}

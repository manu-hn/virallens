export interface UserRecord {
    id: string;
    name: string;
    email: string;
    password_hash: string;
    token_version: number;
    created_at: Date;
    updated_at: Date;
}

export interface PublicUser {
    id: string;
    name: string;
    email: string;
    createdAt: string;
    updatedAt: string;
}

export interface PasswordResetTokenRecord {
    id: string;
    user_id: string;
    token_hash: string;
    expires_at: Date;
    used_at: Date | null;
    created_at: Date;
}

export interface JwtAccessPayload {
    sub: string;
    tokenVersion: number;
    iat?: number | undefined;
    exp?: number | undefined;
}

export interface AuthenticatedUserContext {
    userId: string;
    tokenVersion: number;
}

export interface AuthTokenResponse {
    token: string;
    user: PublicUser;
}

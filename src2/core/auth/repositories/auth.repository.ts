import type { AuthSession } from "../models/auth-session";

export interface LoginRequest {

    email: string;

    password: string;

}

export interface AuthRepository {

    login(
        request: LoginRequest
    ): Promise<AuthSession>;

    logout(): Promise<void>;

    saveSession(
        session: AuthSession
    ): Promise<void>;

    getCurrentSession(): Promise<AuthSession | null>;

    clearSession(): Promise<void>;

}
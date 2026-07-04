import type {
    AuthRepository,
    LoginRequest
} from "../../../core/auth/repositories/auth.repository";

import type { AuthSession } from "../../../core/auth/models/auth-session";

import { BackendApi } from "../backend-api";
import { browserApi } from "../../browser/browser-api";

export class AuthRepositoryImpl implements AuthRepository {

    constructor(
        private readonly backendApi: BackendApi,
    ) { }

    async login(
        request: LoginRequest
    ): Promise<AuthSession> {

        const response = await this.backendApi.post<{
            token: string;
        }>(
            "/auth/api/login",
            request
        );

        return this.buildSession(
            response.token
        );

    }

    async logout(): Promise<void> {

        await this.clearSession();

    }

    async saveSession(
        session: AuthSession
    ): Promise<void> {
        console.info("guardada sesion");
        await browserApi.storage.set("session", session);

    }
//VALIDAR ESTA FUNCION
    async getCurrentSession(): Promise<AuthSession | null> {

        const result =
            await browserApi.storage.get("session");

        return (result as AuthSession) ?? null;

    }

    async clearSession(): Promise<void> {
        console.log("removiendo sesion");
        await browserApi.storage.remove("session");
        
    }

    private buildSession(
        token: string
    ): AuthSession {

        const payload = this.decodeJwt(token);

        return {

            accessToken: token,

            teacherId: payload.sub,

            email: payload.email,


            expiresAt: new Date(
                payload.exp * 1000
            ).toISOString()

        };

    }

    private decodeJwt(
        token: string
    ): any {

        const payload = token.split(".")[1];

        const json = atob(
            payload.replace(/-/g, "+").replace(/_/g, "/")
        );

        return JSON.parse(json);

    }

}
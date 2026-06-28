export interface AuthSession {

    accessToken: string;

    refreshToken?: string;

    teacherId: string;

    email: string;

    expiresAt: string;

}
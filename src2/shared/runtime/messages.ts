
export enum RuntimeMessageType {
    LOGIN_SUCCESS = "LOGIN_SUCCESS",
    LOGOUT = "LOGOUT"
}

export interface LoginSuccessMessage {
    type: RuntimeMessageType.LOGIN_SUCCESS;
    token: string;
    teacherId: string;
    telemetryDefinitionId: string;
}

export interface LogoutMessage {
    type: RuntimeMessageType.LOGOUT;
}

export type RuntimeMessage =
    | LoginSuccessMessage
    | LogoutMessage;
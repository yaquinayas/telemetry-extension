
export enum RuntimeMessageType {
    LOGIN_SUCCESS = "LOGIN_SUCCESS",
    LOGOUT = "LOGOUT",
    TELEMETRY_DEFINITION_ID = "2f369e6c-81e9-4135-bac3-9730d14920b5"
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

export enum RuntimeMessageType {
    LOGIN_SUCCESS = "LOGIN_SUCCESS",
    LOGOUT = "LOGOUT",
    RESTORE_SESSION="RESTORE_SESSION",
    USER_ACTIVITY="USER_ACTIVITY",
    CLICK="CLICK"
}

export interface LoginSuccessMessage {
    type: RuntimeMessageType.LOGIN_SUCCESS;
    token: string;
    teacherId: string;
    telemetryDefinitionId: string;
}

export interface RestoreSessionMessage {
    type: RuntimeMessageType.RESTORE_SESSION;
    token: string;
    teacherId: string;
    telemetryDefinitionId: string;
}

export interface LogoutMessage {
    type: RuntimeMessageType.LOGOUT;
}
export interface UserActivityMessage {
    type: RuntimeMessageType.USER_ACTIVITY;
}
export interface ClickMessage {
    type: RuntimeMessageType.CLICK;
    occurredAt: string;
    url: string;
    tagName: string;
    classes: string[];
}
export type RuntimeMessage =
    | LoginSuccessMessage
    | LogoutMessage
    | UserActivityMessage
    | ClickMessage;

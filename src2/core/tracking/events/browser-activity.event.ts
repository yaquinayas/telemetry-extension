export enum ActivityEventType {

    TAB_ACTIVATED = "TAB_ACTIVATED",

    TAB_UPDATED = "TAB_UPDATED",

    WINDOW_FOCUSED = "WINDOW_FOCUSED",

    WINDOW_BLURRED = "WINDOW_BLURRED",

    USER_ACTIVE = "USER_ACTIVE",

    USER_IDLE = "USER_IDLE"

}

export interface ActivityEvent {

    id: string;

    type: ActivityEventType;

    occurredAt: Date;

    tabId?: number;

    windowId?: number;

    url?: string;

    title?: string;

    domain?: string;

}
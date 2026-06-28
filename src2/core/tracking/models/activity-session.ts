export interface ActivitySession {

    id: string;

    startedAt: Date;

    state:
        | "ACTIVE"
        | "PAUSED";

}
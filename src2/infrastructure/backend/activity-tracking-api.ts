import { BackendApi } from "./backend-api";

export interface SendBatchRequest {
    batch_id: string;
    teacher_id: string;
    events: unknown[];
}

export interface SendBatchResponse {
    batch_id: string;
    status: "processed" | "already_processed";
    telemetry_session_id: string;
    session_id: string;
    teacher_id: string;
    telemetry_definition_id: string;
}

export class ActivityTrackingApi {

    constructor(
        private readonly api: BackendApi
    ) { }

    async startSession(
        token: string,
        request: unknown
    ): Promise<any> {
        console.log("iniciando sesion");
        return this.api.post(
            "/telemetry_sessions/start",
            request,
            token
        );

    }

    async sendBatch(
        token: string,
        telemetrySessionId: string,
        request: SendBatchRequest
    ): Promise<SendBatchResponse> {
        console.log("[HTTP] POST /events");
        console.log(request);
        return this.api.post<SendBatchResponse>(
            `/telemetry_sessions/${telemetrySessionId}/events/batch`,
            request,
            token
        );

    }

    async completeSession(
        token: string,
        telemetrySessionId: string,
        request: unknown
    ): Promise<void> {

        await this.api.post(
            `/telemetry_sessions/${telemetrySessionId}/complete`,
            request,
            token
        );

    }

}

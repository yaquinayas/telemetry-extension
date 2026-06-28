import { BackendApi } from "./backend-api";

export class ActivityTrackingApi {

    constructor(
        private readonly api: BackendApi
    ) { }

    async startSession(
        token: string,
        request: unknown
    ): Promise<any> {

        return this.api.post(
            "/telemetry_sessions/start",
            request,
            token
        );

    }

    async sendBatch(
        token: string,
        telemetrySessionId: string,
        request: unknown
    ): Promise<void> {

        await this.api.post(
            `/telemetry_sessions/${telemetrySessionId}/events/batch`,
            request,
            token
        );

    }

    async completeSession(
        token: string,
        telemetrySessionId: string
    ): Promise<void> {

        await this.api.post(
            `/telemetry_sessions/${telemetrySessionId}/complete`,
            {},
            token
        );

    }

}
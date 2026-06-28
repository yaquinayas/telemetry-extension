import { ActivityBuffer } from "./activity-buffer";
import {
    BrowserActivity,
    BrowserActivityService
} from "./browser-activity.service";
import { FlushScheduler } from "./flush-scheduler";

import { ActivityTrackingApi } from "../../../infrastructure/backend/activity-tracking-api";

const FLUSH_INTERVAL = 30_000;

export class TrackingManager {

    private readonly buffer = new ActivityBuffer<BrowserActivity>();

    private readonly scheduler = new FlushScheduler();

    private readonly browserActivityService =
        new BrowserActivityService(this.onActivity);

    private tracking = false;

    private telemetrySessionId: string | null = null;

    private token: string | null = null;

    private teacherId: string | null = null;
    
    constructor(
        private readonly activityTrackingApi: ActivityTrackingApi
    ) { }

    async start(
        token: string,
        teacherId: string,
        telemetryDefinitionId: string
    ): Promise<void> {
        console.log("===== TrackingManager.start() =====");
        if (this.tracking) {
            return;
        }
        this.token = token;
        this.teacherId = teacherId;
        const response = await this.activityTrackingApi.startSession(
            token,
            {
                teacher_id: teacherId,
                telemetry_definition_id: telemetryDefinitionId,
                source: "Browser",
                context: {
                    platform: navigator.platform,
                    application: "Chrome"
                }
            }
        );

        this.telemetrySessionId = response.id;

        this.browserActivityService.start();

        this.tracking = true;

        console.info("[Tracking] Started");

    }

    async stop(
        token: string
    ): Promise<void> {

        if (!this.tracking) {
            return;
        }

        await this.flush();

        if (this.telemetrySessionId) {

            await this.activityTrackingApi.completeSession(
                token,
                this.telemetrySessionId
            );

        }

        this.browserActivityService.stop();

        this.scheduler.cancel();

        this.tracking = false;

        this.telemetrySessionId = null;

        this.token = null;

        this.teacherId = null;
    }

    private onActivity = (
        activity: BrowserActivity
    ): void => {

        this.buffer.add(activity);

        this.scheduler.schedule(
            FLUSH_INTERVAL,
            async () => {

                await this.flush();

            }
        );

    };

    scheduleFlush(
        token: string,
        teacherId: string
    ): void {

        this.scheduler.schedule(
            FLUSH_INTERVAL,
            async () => {

                await this.flush(
                    token,
                    teacherId
                );

            }
        );

    }

    private async flush(): Promise<void> {

        if (!this.telemetrySessionId) {
            return;
        }

        if (!this.token) {
            return;
        }

        if (!this.teacherId) {
            return;
        }

        const events = this.buffer.drain();

        if (events.length === 0) {
            return;
        }

        await this.activityTrackingApi.sendBatch(
            this.token,
            this.telemetrySessionId,
            {
                teacher_id: this.teacherId,
                events
            }
        );

    }

}
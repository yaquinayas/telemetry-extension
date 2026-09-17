import { ActivityBuffer } from "./activity-buffer";
import { BrowserActivityService } from "./browser-activity.service";
import type { BrowserActivity } from "./browser-activity.service";
import { FlushScheduler } from "./flush-scheduler";

import { ActivityTrackingApi } from "../../../infrastructure/backend/activity-tracking-api";

import { BROWSER_NAME, FLUSH_INTERVAL, MAX_BATCH_EVENTS, MAX_BATCH_BYTES } from "../../../config/config";

export class TrackingManager {

    private readonly buffer = new ActivityBuffer<BrowserActivity>();

    private readonly scheduler = new FlushScheduler();

    private readonly browserActivityService : BrowserActivityService;

    private tracking = false;

    private flushPromise: Promise<void> | null = null;

    private stopping = false;

    private telemetrySessionId: string | null = null;

    private token: string | null = null;

    private teacherId: string | null = null;
    
    private applicationName: string | null = null;
   
    
    constructor(
        private readonly activityTrackingApi: ActivityTrackingApi
    ) {
        this.browserActivityService = 
            new BrowserActivityService(this.onActivity);
    }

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
        this.teacherId = teacherId; //telemetryDefinitionId nose requiere en el backend
        const response = await this.activityTrackingApi.startSession(
            token,
            {
                teacher_id: teacherId,
                telemetry_definition_id: telemetryDefinitionId,
                source: "Browser",
                context: {
                    platform: navigator.platform,
                    application: BROWSER_NAME
                }
            }
        );

        this.telemetrySessionId = response.session_id;
        console.info("Id sesion" + this.telemetrySessionId);
        this.browserActivityService.start();

        this.tracking = true;
        this.applicationName = BROWSER_NAME;
        console.info("[Tracking] Started");

    }

    async stop(
        token: string,
        teacherId: string,
        telemetryDefinitionId: string
    ): Promise<void> {

        if (!this.tracking) {
            return;
        }
        
        this.stopping = true;
        this.browserActivityService.stop();
        this.scheduler.cancel();
        try {
            await this.flush();
            console.log("telemetrySessionId...",this.telemetrySessionId);
            console.log("teacherid..",this.teacherId);
            if (this.telemetrySessionId) {

                await this.activityTrackingApi.completeSession(
                    token,
                    this.telemetrySessionId,
                    {
                        teacher_id: this.teacherId,
                        telemetry_definition_id: telemetryDefinitionId,
                        source: "Browser",
                        context: {
                            platform: navigator.platform,
                            application: BROWSER_NAME
                        }
                    }
                );

            }
        } catch (error) {
            this.stopping = false;
            this.browserActivityService.start();
            this.schedulePendingFlush();
            throw error;
        }
        console.log("Deteniendo browser");
        this.browserActivityService.stop();
        console.log("Detenido browser");
        this.scheduler.cancel();

        this.tracking = false;
        this.stopping = false;

        this.telemetrySessionId = null;

        this.token = null;

        this.teacherId = null;
    }

    private onActivity = (
        activity: BrowserActivity
    ): void => {
        this.recordActivity(activity);
    };

    recordActivity(activity: BrowserActivity): void {
        if (!this.tracking || this.stopping) {
            return;
        }

        console.log("[Tracking] Evento recibido", activity);
        this.buffer.add(activity);
        console.log("[Tracking] Evento agregado al buffer");
        this.schedulePendingFlush();
        const batch = this.nextBatch();
        if (this.buffer.size() >= MAX_BATCH_EVENTS || batch.length < this.buffer.size()) {
            void this.flush().catch(error => {
                console.error("[Tracking] Error enviando batch:", error);
            });
        }
    }

    scheduleFlush(
        token: string,
        teacherId: string
    ): void {
        this.schedulePendingFlush();
    }

    private schedulePendingFlush(): void {
        if (this.buffer.isEmpty() || this.stopping) {
            return;
        }
        this.scheduler.schedule(FLUSH_INTERVAL, async () => {
            try {
                await this.flush();
            } catch (error) {
                console.error("[Tracking] Error enviando batch:", error);
            }
        });
    }

    private nextBatch(): BrowserActivity[] {
        const events: BrowserActivity[] = [];
        const encoder = new TextEncoder();
        let bytes = encoder.encode(JSON.stringify({
            teacher_id: this.teacherId,
            events: []
        })).byteLength;

        for (const event of this.buffer.peek(MAX_BATCH_EVENTS)) {
            const eventBytes = encoder.encode(JSON.stringify(event)).byteLength;
            const totalBytes = bytes + eventBytes + (events.length > 0 ? 1 : 0);
            if (totalBytes > MAX_BATCH_BYTES) {
                break;
            }
            events.push(event);
            bytes = totalBytes;
        }
        return events;
    }

    private async flush(): Promise<void> {
        if (this.flushPromise) {
            await this.flushPromise;
            if (!this.buffer.isEmpty()) {
                await this.flush();
            }
            return;
        }
        if (!this.telemetrySessionId || !this.token || !this.teacherId || this.buffer.isEmpty()) {
            return;
        }
        this.scheduler.cancel();
        this.flushPromise = this.sendPendingBatches();
        try {
            await this.flushPromise;
        } finally {
            this.flushPromise = null;
            this.schedulePendingFlush();
        }
    }

    private async sendPendingBatches(): Promise<void> {
        while (!this.buffer.isEmpty()) {
            const events = this.nextBatch();
            if (events.length === 0) {
                throw new Error("Un evento excede el límite de 512 KiB del batch");
            }
            await this.activityTrackingApi.sendBatch(
                this.token!,
                this.telemetrySessionId!,
                { teacher_id: this.teacherId, events }
            );
            this.buffer.remove(events.length);
        }
    }

    async notifyUserAct():Promise<void>{
        console.log("notify act user on tracking");
        this.browserActivityService.notifyUserActivity();
    } 

    

}

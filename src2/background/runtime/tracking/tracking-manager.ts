import { ActivityBuffer } from "./activity-buffer";
import { BrowserActivityService } from "./browser-activity.service";
import type { BrowserActivity } from "./browser-activity.service";
import { FlushScheduler } from "./flush-scheduler";

import { ActivityTrackingApi } from "../../../infrastructure/backend/activity-tracking-api";

import {FLUSH_INTERVAL} from "../../../config/config";

export class TrackingManager {

    private readonly buffer = new ActivityBuffer<BrowserActivity>();

    private readonly scheduler = new FlushScheduler();

    private readonly browserActivityService : BrowserActivityService;

    private tracking = false;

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
                    application: "Chrome"
                }
            }
        );

        this.telemetrySessionId = response.session_id;
        console.info("Id sesion" + this.telemetrySessionId);
        this.browserActivityService.start();

        this.tracking = true;
        this.applicationName = "Chrome";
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
                        application: "Navegador"
                    }
                }
            );

        }
        console.log("Deteniendo browser");
        this.browserActivityService.stop();
        console.log("Detenido browser");
        this.scheduler.cancel();

        this.tracking = false;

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
        if (!this.tracking) {
            return;
        }

        console.log("[Tracking] Evento recibido", activity);
        this.buffer.add(activity);
        console.log("[Tracking] Evento agregado al buffer");
        this.scheduler.schedule(
            FLUSH_INTERVAL,
            async () => {
                console.log("[Tracking] Scheduler disparó flush");
                await this.flush();

            }
        );

    }

    scheduleFlush(
        token: string,
        teacherId: string
    ): void {

        this.scheduler.schedule(
            FLUSH_INTERVAL,
            async () => {

                await this.flush(
                    //token,
                    //teacherId
                );

            }
        );

    }

    private async flush(): Promise<void> {
        console.log("========== FLUSH ==========");

        console.log("telemetrySessionId:", this.telemetrySessionId);

        console.log("token:", !!this.token);

        console.log("teacherId:", this.teacherId);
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
        console.log("[Tracking] Enviando batch al backend");
        await this.activityTrackingApi.sendBatch(
            this.token,
            this.telemetrySessionId,
            {
                teacher_id: this.teacherId,
                events
            }
        );

    }

    async notifyUserAct():Promise<void>{
        console.log("notify act user on tracking");
        this.browserActivityService.notifyUserActivity();
    } 

    

}

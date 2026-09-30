import { BROWSER_NAME, FLUSH_INTERVAL, MAX_BATCH_BYTES, MAX_BATCH_EVENTS } from "../../../config/config";
import { ActivityTrackingApi } from "../../../infrastructure/backend/activity-tracking-api";
import { HttpError } from "../../../infrastructure/backend/backend-api";
import type { BrowserStorage } from "../../../infrastructure/browser/abstraction/browser-storage";
import { ActivityBuffer } from "./activity-buffer";
import { BrowserActivityService } from "./browser-activity.service";
import type { BrowserActivity } from "./browser-activity.service";
import { FlushScheduler } from "./flush-scheduler";

interface PersistedTrackingStateV1 {
    version: 1;
    telemetrySessionId: string;
    teacherId: string;
    telemetryDefinitionId: string;
    events: BrowserActivity[];
}

interface PersistedBatch {
    batchId: string;
    events: BrowserActivity[];
    status: "pending" | "conflict";
}

interface PersistedTrackingStateV2 {
    version: 2;
    telemetrySessionId: string;
    teacherId: string;
    telemetryDefinitionId: string;
    pendingEvents: BrowserActivity[];
    pendingBatches: PersistedBatch[];
}

type PersistedTrackingState = PersistedTrackingStateV1 | PersistedTrackingStateV2;

const BATCH_ID_SIZE_PLACEHOLDER = "00000000-0000-4000-8000-000000000000";

export class TrackingManager {
    private readonly buffer = new ActivityBuffer<BrowserActivity>();
    private readonly pendingBatches: PersistedBatch[] = [];
    private readonly scheduler: FlushScheduler;
    private readonly browserActivityService: BrowserActivityService;
    private tracking = false;
    private stopping = false;
    private telemetrySessionId: string | null = null;
    private telemetryDefinitionId: string | null = null;
    private token: string | null = null;
    private teacherId: string | null = null;
    private operationChain: Promise<void> = Promise.resolve();

    constructor(
        private readonly activityTrackingApi: ActivityTrackingApi,
        private readonly storage: BrowserStorage
    ) {
        this.browserActivityService = new BrowserActivityService(this.onActivity);
        this.scheduler = new FlushScheduler(this.onScheduledFlush);
    }

    async start(
        token: string,
        teacherId: string,
        telemetryDefinitionId: string
    ): Promise<void> {
        if (this.tracking) {
            return;
        }

        this.token = token;
        this.teacherId = teacherId;
        this.telemetryDefinitionId = telemetryDefinitionId;

        const persistedState = await this.storage.get<PersistedTrackingState>(
            this.storageKey(teacherId)
        );

        if (persistedState
            && persistedState.teacherId === teacherId
            && persistedState.telemetryDefinitionId === telemetryDefinitionId) {
            this.telemetrySessionId = persistedState.telemetrySessionId;
            if (persistedState.version === 2) {
                this.buffer.addAll(persistedState.pendingEvents);
                this.pendingBatches.push(...persistedState.pendingBatches);
            } else {
                this.buffer.addAll(persistedState.events);
                await this.persistState();
            }
        } else {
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
            await this.persistState();
        }

        this.browserActivityService.start();
        this.tracking = true;
        console.info("[Tracking] Started", this.telemetrySessionId);

        if (this.hasRetryableWork()) {
            try {
                await this.enqueueOperation(() => this.flushPending());
            } catch (error) {
                console.error("[Tracking] Error recuperando telemetría persistida:", error);
            }
        }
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
        await this.scheduler.cancel();

        try {
            await this.operationChain;
            await this.enqueueOperation(() => this.flushPending());

            if (!this.buffer.isEmpty() || this.pendingBatches.length > 0) {
                throw new Error("No se puede completar la sesión con batches pendientes o en conflicto");
            }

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

            await this.storage.remove(this.storageKey(teacherId));
        } catch (error) {
            this.stopping = false;
            this.browserActivityService.start();
            await this.schedulePendingFlush();
            throw error;
        }

        this.tracking = false;
        this.stopping = false;
        this.telemetrySessionId = null;
        this.telemetryDefinitionId = null;
        this.token = null;
        this.teacherId = null;
    }

    recordActivity(activity: BrowserActivity): void {
        if (!this.tracking || this.stopping) {
            return;
        }

        void this.enqueueOperation(async () => {
            this.buffer.add(activity);
            await this.persistState();

            const batch = this.nextBatch(BATCH_ID_SIZE_PLACEHOLDER);
            if (this.buffer.size() >= MAX_BATCH_EVENTS || batch.length < this.buffer.size()) {
                await this.flushPending();
                return;
            }

            await this.schedulePendingFlush();
        }).catch(async error => {
            console.error("[Tracking] Error procesando evento:", error);
            await this.schedulePendingFlush();
        });
    }

    scheduleFlush(token: string, teacherId: string): void {
        void this.schedulePendingFlush();
    }

    async notifyUserAct(): Promise<void> {
        this.browserActivityService.notifyUserActivity();
    }

    private onActivity = (activity: BrowserActivity): void => {
        this.recordActivity(activity);
    };

    private onScheduledFlush = async (): Promise<void> => {
        await this.enqueueOperation(() => this.flushPending());
    };

    private async schedulePendingFlush(): Promise<void> {
        if (!this.hasRetryableWork() || this.stopping) {
            return;
        }

        await this.scheduler.schedule(FLUSH_INTERVAL);
    }

    private nextBatch(batchId: string): BrowserActivity[] {
        const events: BrowserActivity[] = [];
        const encoder = new TextEncoder();
        let bytes = encoder.encode(JSON.stringify({
            batch_id: batchId,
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

    private async flushPending(): Promise<void> {
        if (!this.telemetrySessionId || !this.token || !this.teacherId || !this.hasRetryableWork()) {
            return;
        }

        await this.scheduler.cancel();
        try {
            await this.sendPersistedBatches();

            while (!this.buffer.isEmpty()) {
                const batchId = crypto.randomUUID();
                const events = this.nextBatch(batchId);
                if (events.length === 0) {
                    throw new Error("Un evento excede el límite de 512 KiB del batch");
                }

                this.buffer.remove(events.length);
                this.pendingBatches.push({ batchId, events, status: "pending" });
                await this.persistState();
                await this.sendPersistedBatches();
            }
        } finally {
            await this.schedulePendingFlush();
        }
    }

    private async sendPersistedBatches(): Promise<void> {
        let batch = this.pendingBatches.find(item => item.status === "pending");
        while (batch) {
            try {
                const response = await this.activityTrackingApi.sendBatch(
                    this.token!,
                    this.telemetrySessionId!,
                    {
                        batch_id: batch.batchId,
                        teacher_id: this.teacherId!,
                        events: batch.events
                    }
                );

                if (response.batch_id !== batch.batchId
                    || (response.status !== "processed" && response.status !== "already_processed")) {
                    throw new Error("Respuesta inválida al confirmar el batch de telemetría");
                }

                this.removePersistedBatch(batch.batchId);
                await this.persistState();
            } catch (error) {
                if (error instanceof HttpError && error.status === 409) {
                    batch.status = "conflict";
                    await this.persistState();
                    console.error(`[Tracking] Conflicto de idempotencia en batch ${batch.batchId}`);
                } else {
                    throw error;
                }
            }

            batch = this.pendingBatches.find(item => item.status === "pending");
        }
    }

    private removePersistedBatch(batchId: string): void {
        const index = this.pendingBatches.findIndex(batch => batch.batchId === batchId);
        if (index >= 0) {
            this.pendingBatches.splice(index, 1);
        }
    }

    private hasRetryableWork(): boolean {
        return !this.buffer.isEmpty()
            || this.pendingBatches.some(batch => batch.status === "pending");
    }

    private enqueueOperation(operation: () => Promise<void>): Promise<void> {
        const result = this.operationChain.then(operation, operation);
        this.operationChain = result.catch(() => undefined);
        return result;
    }

    private async persistState(): Promise<void> {
        if (!this.telemetrySessionId || !this.teacherId || !this.telemetryDefinitionId) {
            return;
        }

        await this.storage.set<PersistedTrackingStateV2>(
            this.storageKey(this.teacherId),
            {
                version: 2,
                telemetrySessionId: this.telemetrySessionId,
                teacherId: this.teacherId,
                telemetryDefinitionId: this.telemetryDefinitionId,
                pendingEvents: this.buffer.toArray(),
                pendingBatches: structuredClone(this.pendingBatches)
            }
        );
    }

    private storageKey(teacherId: string): string {
        return `tracking-state:${teacherId}`;
    }
}

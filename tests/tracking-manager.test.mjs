import assert from "node:assert/strict";
import test from "node:test";

import esbuild from "../node_modules/.pnpm/esbuild@0.18.20/node_modules/esbuild/lib/main.js";

const { build } = esbuild;

globalThis.navigator ??= {
    platform: "test",
    userAgent: "Mozilla/5.0 Chrome/123 Safari/537.36"
};

const alarmState = {
    alarms: new Map(),
    listeners: new Set()
};

globalThis.__trackingBrowserMock = {
    alarms: {
        onAlarm: {
            addListener(listener) {
                alarmState.listeners.add(listener);
            }
        },
        async get(name) {
            return alarmState.alarms.get(name);
        },
        async create(name, info) {
            alarmState.alarms.set(name, { name, scheduledTime: info.when });
        },
        async clear(name) {
            return alarmState.alarms.delete(name);
        }
    }
};

const buildResult = await build({
    stdin: {
        contents: `
            export { TrackingManager } from "./src2/background/runtime/tracking/tracking-manager";
            export { HttpError } from "./src2/infrastructure/backend/backend-api";
        `,
        resolveDir: process.cwd(),
        sourcefile: "tracking-test-entry.ts"
    },
    bundle: true,
    format: "esm",
    platform: "browser",
    write: false,
    plugins: [{
        name: "tracking-test-doubles",
        setup(buildApi) {
            buildApi.onResolve(
                { filter: /^\.\/browser-activity\.service$/ },
                () => ({ path: "browser-activity.service", namespace: "test-double" })
            );
            buildApi.onLoad(
                { filter: /^browser-activity\.service$/, namespace: "test-double" },
                () => ({
                    loader: "js",
                    contents: `
                        export class BrowserActivityService {
                            constructor(onActivity) { this.onActivity = onActivity; }
                            start() {}
                            stop() {}
                            notifyUserActivity() {}
                        }
                    `
                })
            );
            buildApi.onResolve(
                { filter: /^webextension-polyfill$/ },
                () => ({ path: "webextension-polyfill", namespace: "test-double" })
            );
            buildApi.onLoad(
                { filter: /^webextension-polyfill$/, namespace: "test-double" },
                () => ({
                    loader: "js",
                    contents: "export default globalThis.__trackingBrowserMock;"
                })
            );
        }
    }]
});

const source = buildResult.outputFiles[0].text;
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const { HttpError, TrackingManager } = await import(moduleUrl);

console.log = () => {};
console.info = () => {};
console.error = () => {};

function resetAlarms() {
    alarmState.alarms.clear();
    alarmState.listeners.clear();
}

async function runTrackingAlarm() {
    const alarm = alarmState.alarms.values().next().value;
    assert.ok(alarm, "se esperaba una alarma pendiente");
    alarmState.alarms.delete(alarm.name);
    for (const listener of [...alarmState.listeners]) {
        listener(alarm);
    }
    await drainMicrotasks();
}

function activity(index, padding = "") {
    return {
        event_type: "CLICK",
        occurred_at: `2026-09-30T00:00:${String(index % 60).padStart(2, "0")}.000Z`,
        url: `https://example.test/${index}`,
        metadata_json: { index, padding }
    };
}

function createStorage() {
    const values = new Map();
    return {
        values,
        async get(key) {
            return structuredClone(values.get(key) ?? null);
        },
        async set(key, value) {
            values.set(key, structuredClone(value));
        },
        async remove(key) {
            values.delete(key);
        },
        async clear() {
            values.clear();
        }
    };
}

function createApi(options = {}) {
    const batches = [];
    let sessionNumber = 0;
    let failuresRemaining = options.failures ?? 0;
    let conflictsRemaining = options.conflicts ?? 0;
    const statuses = [...(options.statuses ?? [])];

    return {
        batches,
        completed: 0,
        get sessionsStarted() {
            return sessionNumber;
        },
        async startSession() {
            sessionNumber += 1;
            return { session_id: `session-${sessionNumber}` };
        },
        async sendBatch(token, sessionId, request) {
            batches.push(structuredClone({ token, sessionId, request }));
            await options.onSend?.(request);
            if (failuresRemaining > 0) {
                failuresRemaining -= 1;
                throw new Error("fallo simulado del backend");
            }
            if (conflictsRemaining > 0) {
                conflictsRemaining -= 1;
                throw new HttpError(409, "batch_id was already used with different content");
            }
            return {
                batch_id: request.batch_id,
                status: statuses.shift() ?? "processed",
                telemetry_session_id: sessionId,
                session_id: sessionId,
                teacher_id: request.teacher_id,
                telemetry_definition_id: "definition"
            };
        },
        async completeSession() {
            this.completed += 1;
        }
    };
}

async function createStartedManager(api = createApi(), storage = createStorage()) {
    const manager = new TrackingManager(api, storage);
    await manager.start("token", "teacher", "definition");
    return { manager, api, storage };
}

async function drainMicrotasks() {
    for (let index = 0; index < 500; index += 1) {
        await Promise.resolve();
    }
}

async function settleManager(manager) {
    await manager.operationChain;
    await drainMicrotasks();
}

test.beforeEach(() => {
    resetAlarms();
});

test("persiste el evento antes de dejarlo pendiente para envío", async () => {
    const { manager, storage } = await createStartedManager();
    manager.recordActivity(activity(1));
    await settleManager(manager);

    const persisted = await storage.get("tracking-state:teacher");
    assert.equal(persisted.version, 2);
    assert.equal(persisted.pendingEvents.length, 1);
    assert.equal(persisted.pendingEvents[0].metadata_json.index, 1);
    assert.equal(persisted.pendingBatches.length, 0);
    assert.equal(alarmState.alarms.size, 1);
});

test("programa una alarma persistente para 15 minutos y envía al dispararse", async () => {
    const { manager, api, storage } = await createStartedManager();
    const before = Date.now();
    manager.recordActivity(activity(1));
    await settleManager(manager);

    const alarm = alarmState.alarms.values().next().value;
    assert.ok(alarm.scheduledTime >= before + 900_000);
    assert.equal(api.batches.length, 0);

    await runTrackingAlarm();

    assert.equal(api.batches.length, 1);
    assert.equal(api.batches[0].request.events.length, 1);
    assert.equal((await storage.get("tracking-state:teacher")).pendingEvents.length, 0);
    assert.equal((await storage.get("tracking-state:teacher")).pendingBatches.length, 0);
    assert.equal(alarmState.alarms.size, 0);
});

test("no reinicia la alarma cuando llegan más eventos", async () => {
    const { manager } = await createStartedManager();
    manager.recordActivity(activity(1));
    await settleManager(manager);
    const firstScheduledTime = alarmState.alarms.values().next().value.scheduledTime;

    manager.recordActivity(activity(2));
    manager.recordActivity(activity(3));
    await settleManager(manager);

    assert.equal(alarmState.alarms.size, 1);
    assert.equal(alarmState.alarms.values().next().value.scheduledTime, firstScheduledTime);
});

test("envía inmediatamente al persistir el evento número 200", async () => {
    const { manager, api, storage } = await createStartedManager();
    for (let index = 0; index < 200; index += 1) {
        manager.recordActivity(activity(index));
    }
    await settleManager(manager);

    assert.equal(api.batches.length, 1);
    assert.match(api.batches[0].request.batch_id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    assert.equal(api.batches[0].request.events.length, 200);
    assert.equal((await storage.get("tracking-state:teacher")).pendingEvents.length, 0);
    assert.equal((await storage.get("tracking-state:teacher")).pendingBatches.length, 0);
});

test("divide por 512 KiB y confirma cada lote en almacenamiento", async () => {
    const { manager, api, storage } = await createStartedManager();
    const padding = "x".repeat(300 * 1024);
    manager.recordActivity(activity(1, padding));
    manager.recordActivity(activity(2, padding));
    await settleManager(manager);

    assert.deepEqual(api.batches.map(batch => batch.request.events.length), [1, 1]);
    assert.equal((await storage.get("tracking-state:teacher")).pendingBatches.length, 0);
});

test("envía 400 eventos en dos lotes completos, ordenados y sin temporizador residual", async () => {
    const { manager, api } = await createStartedManager();
    for (let index = 0; index < 400; index += 1) {
        manager.recordActivity(activity(index));
    }
    await settleManager(manager);

    assert.deepEqual(api.batches.map(batch => batch.request.events.length), [200, 200]);
    assert.deepEqual(
        api.batches.flatMap(batch => batch.request.events.map(event => event.metadata_json.index)),
        Array.from({ length: 400 }, (_, index) => index)
    );
    assert.equal(alarmState.alarms.size, 0);
});

test("mantiene persistidos los eventos si el backend falla y los reintenta", async () => {
    const api = createApi({ failures: 1 });
    const storage = createStorage();
    const { manager } = await createStartedManager(api, storage);
    manager.recordActivity(activity(1));
    await settleManager(manager);

    await runTrackingAlarm();
    assert.equal(api.batches.length, 1);
    assert.equal((await storage.get("tracking-state:teacher")).pendingBatches.length, 1);
    assert.equal(alarmState.alarms.size, 1);

    await runTrackingAlarm();
    assert.equal(api.batches.length, 2);
    assert.deepEqual(api.batches[1].request, api.batches[0].request);
    assert.equal((await storage.get("tracking-state:teacher")).pendingBatches.length, 0);
});

test("persiste el batch completo antes del primer intento de envío", async () => {
    const storage = createStorage();
    let stateObservedDuringSend;
    const api = createApi({
        async onSend() {
            stateObservedDuringSend = await storage.get("tracking-state:teacher");
        }
    });
    const { manager } = await createStartedManager(api, storage);
    for (let index = 0; index < 200; index += 1) {
        manager.recordActivity(activity(index));
    }
    await settleManager(manager);

    assert.equal(stateObservedDuringSend.pendingEvents.length, 0);
    assert.equal(stateObservedDuringSend.pendingBatches.length, 1);
    assert.equal(stateObservedDuringSend.pendingBatches[0].events.length, 200);
    assert.equal(stateObservedDuringSend.pendingBatches[0].status, "pending");
    assert.equal(stateObservedDuringSend.pendingBatches[0].batchId, api.batches[0].request.batch_id);
});

test("acepta already_processed como confirmación definitiva", async () => {
    const api = createApi({ statuses: ["already_processed"] });
    const storage = createStorage();
    const { manager } = await createStartedManager(api, storage);
    manager.recordActivity(activity(1));
    await settleManager(manager);

    await runTrackingAlarm();

    assert.equal(api.batches.length, 1);
    assert.equal((await storage.get("tracking-state:teacher")).pendingBatches.length, 0);
});

test("un conflicto 409 conserva el batch y desactiva su reintento automático", async () => {
    const api = createApi({ conflicts: 1 });
    const storage = createStorage();
    const { manager } = await createStartedManager(api, storage);
    manager.recordActivity(activity(1));
    await settleManager(manager);

    await runTrackingAlarm();

    const state = await storage.get("tracking-state:teacher");
    assert.equal(api.batches.length, 1);
    assert.equal(state.pendingBatches.length, 1);
    assert.equal(state.pendingBatches[0].status, "conflict");
    assert.equal(state.pendingBatches[0].batchId, api.batches[0].request.batch_id);
    assert.equal(alarmState.alarms.size, 0);
});

test("un worker nuevo recupera y envía eventos persistidos sin abrir otra sesión", async () => {
    const api = createApi({ failures: 1 });
    const storage = createStorage();
    const firstWorker = await createStartedManager(api, storage);
    firstWorker.manager.recordActivity(activity(1));
    await settleManager(firstWorker.manager);
    assert.equal((await storage.get("tracking-state:teacher")).pendingEvents.length, 1);

    await runTrackingAlarm();
    await settleManager(firstWorker.manager);
    assert.equal(api.batches.length, 1);
    assert.equal((await storage.get("tracking-state:teacher")).pendingBatches.length, 1);

    resetAlarms();
    const secondWorker = await createStartedManager(api, storage);
    await settleManager(secondWorker.manager);

    assert.equal(api.sessionsStarted, 1);
    assert.equal(api.batches.length, 2);
    assert.deepEqual(api.batches[1].request, api.batches[0].request);
    assert.equal(api.batches[1].request.events.length, 1);
    assert.equal((await storage.get("tracking-state:teacher")).pendingBatches.length, 0);
});

test("migra estado versión 1 y envía sus eventos con un batch id nuevo", async () => {
    const api = createApi();
    const storage = createStorage();
    await storage.set("tracking-state:teacher", {
        version: 1,
        telemetrySessionId: "legacy-session",
        teacherId: "teacher",
        telemetryDefinitionId: "definition",
        events: [activity(1)]
    });

    const { manager } = await createStartedManager(api, storage);
    await settleManager(manager);

    assert.equal(api.sessionsStarted, 0);
    assert.equal(api.batches.length, 1);
    assert.equal(api.batches[0].sessionId, "legacy-session");
    assert.ok(api.batches[0].request.batch_id);
    assert.equal((await storage.get("tracking-state:teacher")).version, 2);
});

test("cerrar sesión envía pendientes, completa la sesión y elimina su estado", async () => {
    const { manager, api, storage } = await createStartedManager();
    manager.recordActivity(activity(1));

    await manager.stop("token", "teacher", "definition");

    assert.equal(api.batches.length, 1);
    assert.equal(api.completed, 1);
    assert.equal(await storage.get("tracking-state:teacher"), null);
    assert.equal(alarmState.alarms.size, 0);
});

test("un evento individual mayor de 512 KiB permanece persistido para diagnóstico y reintento", async () => {
    const { manager, api, storage } = await createStartedManager();
    manager.recordActivity(activity(1, "x".repeat(513 * 1024)));
    await settleManager(manager);

    assert.equal(api.batches.length, 0);
    assert.equal((await storage.get("tracking-state:teacher")).pendingEvents.length, 1);
    assert.equal(alarmState.alarms.size, 1);
});

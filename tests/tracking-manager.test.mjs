import assert from "node:assert/strict";
import test from "node:test";

// esbuild es una dependencia transitiva fijada por el lockfile de Plasmo, pero
// pnpm no la expone en node_modules porque no es una dependencia directa.
import esbuild from "../node_modules/.pnpm/esbuild@0.18.20/node_modules/esbuild/lib/main.js";

const { build } = esbuild;

globalThis.navigator ??= {
    platform: "test",
    userAgent: "Mozilla/5.0 Chrome/123 Safari/537.36"
};

const buildResult = await build({
    entryPoints: ["src2/background/runtime/tracking/tracking-manager.ts"],
    bundle: true,
    format: "esm",
    platform: "browser",
    write: false,
    plugins: [{
        name: "browser-activity-service-test-double",
        setup(buildApi) {
            buildApi.onResolve(
                { filter: /^\.\/browser-activity\.service$/ },
                () => ({ path: "browser-activity.service", namespace: "test-double" })
            );
            buildApi.onLoad(
                { filter: /.*/, namespace: "test-double" },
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
        }
    }]
});

const source = buildResult.outputFiles[0].text;
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const { TrackingManager } = await import(moduleUrl);

const originalSetTimeout = globalThis.setTimeout;
const originalClearTimeout = globalThis.clearTimeout;
console.log = () => {};
console.info = () => {};
console.error = () => {};

function installFakeTimers() {
    let nextId = 1;
    const timers = new Map();

    globalThis.setTimeout = (callback, delay) => {
        const id = nextId++;
        timers.set(id, { callback, delay });
        return id;
    };
    globalThis.clearTimeout = id => timers.delete(id);

    return {
        count: () => timers.size,
        delays: () => [...timers.values()].map(timer => timer.delay),
        async runNext() {
            const entry = timers.entries().next().value;
            assert.ok(entry, "se esperaba un temporizador pendiente");
            const [id, timer] = entry;
            timers.delete(id);
            await timer.callback();
            await drainMicrotasks();
        },
        restore() {
            timers.clear();
            globalThis.setTimeout = originalSetTimeout;
            globalThis.clearTimeout = originalClearTimeout;
        }
    };
}

function activity(index, padding = "") {
    return {
        event_type: "CLICK",
        occurred_at: `2026-09-30T00:00:${String(index % 60).padStart(2, "0")}.000Z`,
        url: `https://example.test/${index}`,
        metadata_json: { index, padding }
    };
}

function createApi(options = {}) {
    const batches = [];
    let sessionNumber = 0;
    let failuresRemaining = options.failures ?? 0;

    return {
        batches,
        completed: 0,
        async startSession() {
            sessionNumber += 1;
            return { session_id: `session-${sessionNumber}` };
        },
        async sendBatch(token, sessionId, request) {
            batches.push({ token, sessionId, request });
            if (failuresRemaining > 0) {
                failuresRemaining -= 1;
                throw new Error("fallo simulado del backend");
            }
        },
        async completeSession() {
            this.completed += 1;
        }
    };
}

async function createStartedManager(api = createApi()) {
    const manager = new TrackingManager(api);
    await manager.start("token", "teacher", "definition");
    return { manager, api };
}

async function drainMicrotasks() {
    for (let index = 0; index < 10; index += 1) {
        await Promise.resolve();
    }
}

test("envía los eventos al vencer los 15 minutos", async () => {
    const timers = installFakeTimers();
    try {
        const { manager, api } = await createStartedManager();
        manager.recordActivity(activity(1));

        assert.deepEqual(timers.delays(), [900_000]);
        assert.equal(api.batches.length, 0);

        await timers.runNext();

        assert.equal(api.batches.length, 1);
        assert.equal(api.batches[0].request.events.length, 1);
        assert.equal(timers.count(), 0);
    } finally {
        timers.restore();
    }
});

test("el temporizador se cuenta desde el primer evento y no se reinicia", async () => {
    const timers = installFakeTimers();
    try {
        const { manager } = await createStartedManager();
        manager.recordActivity(activity(1));
        manager.recordActivity(activity(2));
        manager.recordActivity(activity(3));

        assert.equal(timers.count(), 1);
        assert.deepEqual(timers.delays(), [900_000]);
    } finally {
        timers.restore();
    }
});

test("no envía inmediatamente con 199 eventos y sí con el evento 200", async () => {
    const timers = installFakeTimers();
    try {
        const { manager, api } = await createStartedManager();
        for (let index = 0; index < 199; index += 1) {
            manager.recordActivity(activity(index));
        }
        await drainMicrotasks();
        assert.equal(api.batches.length, 0);

        manager.recordActivity(activity(199));
        await drainMicrotasks();

        assert.equal(api.batches.length, 1);
        assert.equal(api.batches[0].request.events.length, 200);
        assert.equal(timers.count(), 0);
    } finally {
        timers.restore();
    }
});

test("divide y envía inmediatamente cuando se alcanza el límite de 512 KiB", async () => {
    const timers = installFakeTimers();
    try {
        const { manager, api } = await createStartedManager();
        const padding = "x".repeat(300 * 1024);
        manager.recordActivity(activity(1, padding));
        manager.recordActivity(activity(2, padding));
        await drainMicrotasks();

        assert.equal(api.batches.length, 2);
        assert.deepEqual(api.batches.map(batch => batch.request.events.length), [1, 1]);
    } finally {
        timers.restore();
    }
});

test("envía 400 eventos en dos lotes consecutivos sin perder eventos", async () => {
    const timers = installFakeTimers();
    try {
        const { manager, api } = await createStartedManager();
        for (let index = 0; index < 400; index += 1) {
            manager.recordActivity(activity(index));
        }
        await drainMicrotasks();

        assert.deepEqual(api.batches.map(batch => batch.request.events.length), [200, 200]);
        assert.deepEqual(
            api.batches.flatMap(batch => batch.request.events.map(event => event.metadata_json.index)),
            Array.from({ length: 400 }, (_, index) => index)
        );
        // Los eventos 201..400 programan un timer mientras el primer envío está
        // pendiente. Queda residual, pero al ejecutarse no duplica eventos.
        assert.equal(timers.count(), 1);
        await timers.runNext();
        assert.equal(api.batches.length, 2);
        assert.equal(timers.count(), 0);
    } finally {
        timers.restore();
    }
});

test("un evento individual mayor de 512 KiB no se envía y queda para reintento", async () => {
    const timers = installFakeTimers();
    try {
        const { manager, api } = await createStartedManager();
        manager.recordActivity(activity(1, "x".repeat(513 * 1024)));
        await drainMicrotasks();

        assert.equal(api.batches.length, 0);
        assert.equal(timers.count(), 1);

        await timers.runNext();
        assert.equal(api.batches.length, 0);
        assert.equal(timers.count(), 1);
    } finally {
        timers.restore();
    }
});

test("conserva los eventos después de un error y los reintenta por temporizador", async () => {
    const timers = installFakeTimers();
    try {
        const api = createApi({ failures: 1 });
        const { manager } = await createStartedManager(api);
        manager.recordActivity(activity(1));

        await timers.runNext();
        assert.equal(api.batches.length, 1);
        assert.equal(timers.count(), 1);

        await timers.runNext();
        assert.equal(api.batches.length, 2);
        assert.equal(api.batches[1].request.events.length, 1);
        assert.equal(timers.count(), 0);
    } finally {
        timers.restore();
    }
});

test("cerrar sesión fuerza el envío pendiente antes de completar la sesión", async () => {
    const timers = installFakeTimers();
    try {
        const { manager, api } = await createStartedManager();
        manager.recordActivity(activity(1));

        await manager.stop("token", "teacher", "definition");

        assert.equal(api.batches.length, 1);
        assert.equal(api.batches[0].request.events.length, 1);
        assert.equal(api.completed, 1);
        assert.equal(timers.count(), 0);
    } finally {
        timers.restore();
    }
});

test("simula la terminación MV3: se pierden buffer y temporizador en memoria", async () => {
    const timers = installFakeTimers();
    try {
        const api = createApi();
        const firstWorker = await createStartedManager(api);
        firstWorker.manager.recordActivity(activity(1));
        assert.equal(api.batches.length, 0);
        assert.equal(timers.count(), 1);

        // El navegador termina el worker: no ejecuta stop() ni el callback pendiente.
        timers.restore();
        const restartedTimers = installFakeTimers();
        try {
            await createStartedManager(api);
            await drainMicrotasks();

            assert.equal(api.batches.length, 0);
            assert.equal(restartedTimers.count(), 0);
        } finally {
            restartedTimers.restore();
        }
    } finally {
        globalThis.setTimeout = originalSetTimeout;
        globalThis.clearTimeout = originalClearTimeout;
    }
});

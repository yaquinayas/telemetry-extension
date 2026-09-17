import browser from "webextension-polyfill";
import { BROWSER_NAME, IDLE_DETECTION_INTERVAL } from "../../../config/config";
export interface BrowserActivity {

    event_type: "TAB_CHANGED" | "URL_CHANGED" | "ACTIVE" | "IDLE" | "LOCKED" | "CLICK";

    occurred_at: string;

    tabId?: number;

    url?: string;

    domain?: string;

    idleState?: browser.Idle.IdleState;

    application_name?: string;

    metadata_json?: Record<string, unknown>;

}

export class BrowserActivityService {

    private readonly lastUrls = new Map<number, string>();

    private started = false;
     //var for safari: isIdle idletimer
    private readonly useSafariIdleFallback = !browser.idle;
    private isIdle: boolean =  false;
    private idleTimer?: ReturnType<typeof setTimeout>;

    constructor(
        private readonly onActivity: (activity: BrowserActivity) => void
    ) { }

    start(): void {

        if (this.started) {
            return;
        }
        if (!this.useSafariIdleFallback) {
            browser.idle.setDetectionInterval(IDLE_DETECTION_INTERVAL);
            browser.idle.onStateChanged.addListener(this.onIdleChanged);

        } else {
            this.restartSafariIdleTimer();
        }
        
        browser.tabs.onActivated.addListener(this.onTabActivated);

        browser.tabs.onUpdated.addListener(this.onTabUpdated);

        browser.tabs.onRemoved.addListener(this.onTabRemoved);
        
        this.started = true;

        console.info("[Tracking] BrowserActivityService started");

    }

    stop(): void {

        if (!this.started) {
            return;
        }

        browser.tabs.onActivated.removeListener(this.onTabActivated);

        browser.tabs.onUpdated.removeListener(this.onTabUpdated);

        browser.tabs.onRemoved.removeListener(this.onTabRemoved);

        if (!this.useSafariIdleFallback) {

            browser.idle.onStateChanged.removeListener(this.onIdleChanged);

        } else if (this.idleTimer) {

            clearTimeout(this.idleTimer);

        }

        this.started = false;

        this.lastUrls.clear();

        console.info("[Tracking] BrowserActivityService stopped");

    }

    private onTabActivated = async (
        activeInfo: browser.Tabs.OnActivatedActiveInfoType
    ) => {//if soporte safari
        if (this.useSafariIdleFallback) {
            console.log("cambio pestaña restaurando timer", this.useSafariIdleFallback);
            this.restartSafariIdleTimer();
        }
        const tab = await browser.tabs.get(activeInfo.tabId);

        this.lastUrls.set(activeInfo.tabId, tab.url ?? "");
        console.log("[BrowserActivity] TAB_CHANGED1", {

            tabId: tab.id,

            url: tab.url

        });
        this.onActivity({

            event_type: "TAB_CHANGED",

            occurred_at: new Date().toISOString(),

            tabId: tab.id,

            url: tab.url,

            domain: tab.url ? new URL(tab.url).hostname: "newtab",

            application_name: BROWSER_NAME

        });

    };

    private onTabUpdated = (
        tabId: number,
        changeInfo: browser.Tabs.OnUpdatedChangeInfoType,
        tab: browser.Tabs.Tab
    ) => {
        if (this.useSafariIdleFallback) {
            this.restartSafariIdleTimer();
        }
        if (!changeInfo.url) {
            return;
        }

        const previousUrl = this.lastUrls.get(tabId);

        if (previousUrl === changeInfo.url) {
            return;
        }

        this.lastUrls.set(tabId, changeInfo.url);
        console.log("[BrowserActivity] URL_CHANGED", {

            tabId,

            url: changeInfo.url,

            domain: new URL(tab.url).hostname,

        });
        this.onActivity({

            event_type: "URL_CHANGED",

            occurred_at: new Date().toISOString(),

            tabId,

            url: changeInfo.url,

            domain: new URL(tab.url).hostname,

            application_name: BROWSER_NAME

        });

    };

    private onIdleChanged = (
        state: browser.Idle.IdleState
    ) => {
        const eventType = state === "active"
            ? "ACTIVE"
            : state === "locked"
                ? "LOCKED"
                : "IDLE";

        console.log("[BrowserActivity] IDLE", state);
        this.onActivity({

            event_type: eventType,

            occurred_at: new Date().toISOString(),

            idleState: state,

            application_name: BROWSER_NAME

        });

    };

    private onTabRemoved = (
        tabId: number
    ) => {

        this.lastUrls.delete(tabId);

    };

    private restartSafariIdleTimer(): void {
        if(!this.start){
            return;
        }
        console.log("ingreso restartSafari, idleTimer", this.idleTimer);
        console.log("restart", Date.now());
        if (this.idleTimer) {console.log("hola1");
            clearTimeout(this.idleTimer);
        }
        console.log("idleTimer", this.idleTimer);
        console.log("isIdle", this.isIdle);
        if (this.isIdle) {console.log("hola2");

            this.isIdle = false;

            this.onUserActive();
        }
        console.log("info idle_det_int", IDLE_DETECTION_INTERVAL*1000);
        this.idleTimer = setTimeout(() => {
            console.log("hola3");
            console.log("timeout", Date.now());
            this.isIdle = true;

            this.onUserIdle();

        }, IDLE_DETECTION_INTERVAL * 1000);
        console.log("INFO isIdle", this.isIdle);
        console.log("INFO idleTimer", this.idleTimer);
    }

    private onUserActive(): void {
        console.log("onUserAct active");
        this.onIdleChanged("active");

    }

    private onUserIdle(): void {
        console.log("enviando onUserAct idle");
        this.onIdleChanged("idle");

    }

    public notifyUserActivity(): void {
        console.log("notify", Date.now());
        console.log("notfUserActivity");
        if (this.useSafariIdleFallback) {
             this.restartSafariIdleTimer();
        }
       
    }

}

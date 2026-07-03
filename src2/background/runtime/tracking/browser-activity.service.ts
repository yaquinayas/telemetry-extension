import browser from "webextension-polyfill";
import {IDLE_DETECTION_INTERVAL} from "../../../config/config";
export interface BrowserActivity {

    event_type: "TAB_CHANGED" | "URL_CHANGED" | "IDLE";

    occurred_at: string;

    tabId?: number;

    url?: string;

    domain?: string;

    idleState?: browser.Idle.IdleState;

    application_name?: string;

}

export class BrowserActivityService {

    private readonly lastUrls = new Map<number, string>();

    private started = false;

    constructor(
        private readonly onActivity: (activity: BrowserActivity) => void
    ) { }

    start(): void {

        if (this.started) {
            return;
        }

        browser.idle.setDetectionInterval(IDLE_DETECTION_INTERVAL);

        browser.tabs.onActivated.addListener(this.onTabActivated);

        browser.tabs.onUpdated.addListener(this.onTabUpdated);

        browser.tabs.onRemoved.addListener(this.onTabRemoved);

        browser.idle.onStateChanged.addListener(this.onIdleChanged);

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

        browser.idle.onStateChanged.removeListener(this.onIdleChanged);

        this.started = false;

        this.lastUrls.clear();

        console.info("[Tracking] BrowserActivityService stopped");

    }

    private onTabActivated = async (
        activeInfo: browser.Tabs.OnActivatedActiveInfooccurred_at
    ) => {
        
        const tab = await browser.tabs.get(activeInfo.tabId);

        this.lastUrls.set(activeInfo.tabId, tab.url ?? "");
        console.log("[BrowserActivity] TAB_CHANGED", {

            tabId: tab.id,

            url: tab.url,

            domain: new URL(tab.url).hostname

        });
        this.onActivity({

            event_type: "TAB_CHANGED",

            occurred_at: new Date().toISOString(),

            tabId: tab.id,

            url: tab.url,

            domain: new URL(tab.url).hostname,

            application_name: "Chrome"

        });

    };

    private onTabUpdated = (
        tabId: number,
        changeInfo: browser.Tabs.OnUpdatedChangeInfoType,
        tab: browser.Tabs.Tab
    ) => {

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

            application_name: "Chrome"

        });

    };

    private onIdleChanged = (
        state: browser.Idle.IdleState
    ) => {
        console.log("[BrowserActivity] IDLE", state);
        this.onActivity({

            event_type: state.toUpperCase(),

            occurred_at: new Date().toISOString(),

            idleState: state,

            application_name: "Chrome"

        });

    };

    private onTabRemoved = (
        tabId: number
    ) => {

        this.lastUrls.delete(tabId);

    };

}
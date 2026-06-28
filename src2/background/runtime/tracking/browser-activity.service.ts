import browser from "webextension-polyfill";

export interface BrowserActivity {

    type: "TAB_CHANGED" | "URL_CHANGED" | "IDLE";

    timestamp: string;

    tabId?: number;

    url?: string;

    title?: string;

    idleState?: browser.Idle.IdleState;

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

        browser.idle.setDetectionInterval(15);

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
        activeInfo: browser.Tabs.OnActivatedActiveInfoType
    ) => {

        const tab = await browser.tabs.get(activeInfo.tabId);

        this.lastUrls.set(activeInfo.tabId, tab.url ?? "");

        this.onActivity({

            type: "TAB_CHANGED",

            timestamp: new Date().toISOString(),

            tabId: tab.id,

            url: tab.url,

            title: tab.title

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

        this.onActivity({

            type: "URL_CHANGED",

            timestamp: new Date().toISOString(),

            tabId,

            url: changeInfo.url,

            title: tab.title

        });

    };

    private onIdleChanged = (
        state: browser.Idle.IdleState
    ) => {

        this.onActivity({

            type: "IDLE",

            timestamp: new Date().toISOString(),

            idleState: state

        });

    };

    private onTabRemoved = (
        tabId: number
    ) => {

        this.lastUrls.delete(tabId);

    };

}
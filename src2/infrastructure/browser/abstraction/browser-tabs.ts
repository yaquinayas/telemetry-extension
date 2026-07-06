import type { Tabs } from "webextension-polyfill";

export interface BrowserTabs {

    query(queryInfo: Tabs.QueryQueryInfoType): Promise<Tabs.Tab[]>;

    get(tabId: number): Promise<Tabs.Tab>;

    addOnActivatedListener(
        listener: Parameters<Tabs.Static["onActivated"]["addListener"]>[0]
    ): void;

    addOnUpdatedListener(
        listener: Parameters<Tabs.Static["onUpdated"]["addListener"]>[0]
    ): void;

}
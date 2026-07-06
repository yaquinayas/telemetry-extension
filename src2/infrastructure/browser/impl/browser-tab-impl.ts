import browser from "webextension-polyfill";
import type { BrowserTabs } from "../abstraction/browser-tabs";

export class BrowserTabsImpl implements BrowserTabs {

    async query(queryInfo: browser.Tabs.QueryQueryInfoType) {
        return browser.tabs.query(queryInfo);
    }

    async get(tabId: number) {
        return browser.tabs.get(tabId);
    }

    addOnActivatedListener(
        listener: Parameters<typeof browser.tabs.onActivated.addListener>[0]
    ): void {
        browser.tabs.onActivated.addListener(listener);
    }

    addOnUpdatedListener(
        listener: Parameters<typeof browser.tabs.onUpdated.addListener>[0]
    ): void {
        browser.tabs.onUpdated.addListener(listener);
    }

}
import browser from "webextension-polyfill";

export class BrowserTabsImpl {

    async query(query: browser.Tabs.QueryQueryInfoType) {

        return browser.tabs.query(query);

    }

}
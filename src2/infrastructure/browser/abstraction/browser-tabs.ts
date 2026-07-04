export interface BrowserTabs {

    query(
        queryInfo: chrome.tabs.QueryInfo
    ): Promise<chrome.tabs.Tab[]>;

}
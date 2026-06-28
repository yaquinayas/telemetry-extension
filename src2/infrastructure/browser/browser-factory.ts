console.log("chrome:", chrome);
console.log("chrome.storage:", chrome.storage);
console.log("chrome.tabs:", chrome.tabs);
console.log("chrome.runtime:", chrome.runtime);

export class BrowserFactory {

    static create() {

        return {

            storage: chrome.storage.local,

            tabs: chrome.tabs,

            idle: chrome.idle

        };

    }

}
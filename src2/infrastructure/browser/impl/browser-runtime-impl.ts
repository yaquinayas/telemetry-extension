import browser from "webextension-polyfill";

export class BrowserRuntimeImpl {

    async sendMessage(message: unknown) {

        return browser.runtime.sendMessage(message);

    }

}
import browser from "webextension-polyfill";
import type { BrowserRuntime } from "../abstraction/browser-runtime";

export class BrowserRuntimeImpl implements BrowserRuntime {

    async sendMessage<T = unknown>(message: unknown): Promise<T> {
        return browser.runtime.sendMessage(message) as Promise<T>;
    }

    addOnMessageListener(

        listener: Parameters<typeof browser.runtime.onMessage.addListener>[0]

    ): void {

        browser.runtime.onMessage.addListener(listener);

    }

}
import browser from "webextension-polyfill";
import type { BrowserIdle } from "../abstraction/browser-idle";

export class BrowserIdleImpl implements BrowserIdle {

    setDetectionInterval(intervalInSeconds: number): void {
        browser.idle.setDetectionInterval(intervalInSeconds);
    }

    addOnStateChangedListener(
        listener: Parameters<typeof browser.idle.onStateChanged.addListener>[0]
    ): void {
        browser.idle.onStateChanged.addListener(listener);
    }

}
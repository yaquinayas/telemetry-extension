import browser from "webextension-polyfill";
import type { BrowserIdle } from "../abstraction/browser-idle";

export class BrowserIdleImpl implements BrowserIdle {

    setDetectionInterval(intervalInSeconds: number): void {
        if (!browser.idle) {
            console.warn("Idle API no soportada por este navegador.");
            return;
        }
        browser.idle.setDetectionInterval(intervalInSeconds);
    }

    addOnStateChangedListener(
        listener: Parameters<typeof browser.idle.onStateChanged.addListener>[0]
    ): void {
        if (!browser.idle) {
            console.warn("Idle API no soportada por este navegador.");
            return;
        }
        browser.idle.onStateChanged.addListener(listener);
    }

}
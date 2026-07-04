import browser from "webextension-polyfill";

export class BrowserIdleImpl {

    setDetectionInterval(seconds: number) {

        browser.idle.setDetectionInterval(seconds);

    }

    onStateChanged(listener: Parameters<typeof browser.idle.onStateChanged.addListener>[0]) {

        browser.idle.onStateChanged.addListener(listener);

    }

}
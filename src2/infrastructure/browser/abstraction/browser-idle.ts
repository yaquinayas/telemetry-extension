export interface BrowserIdle {

    setDetectionInterval(seconds: number): void;

    onStateChanged(
        callback: (state: chrome.idle.IdleState) => void
    ): void;

}
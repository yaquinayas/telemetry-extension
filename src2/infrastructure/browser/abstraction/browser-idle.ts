import type { Idle } from "webextension-polyfill";

export interface BrowserIdle {

    setDetectionInterval(seconds: number): void;

    addOnStateChangedListener(

        listener: (newState: Idle.IdleState) => void

    ): void;

}
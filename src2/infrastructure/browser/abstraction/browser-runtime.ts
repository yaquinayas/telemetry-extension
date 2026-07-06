import type {Runtime} from "webextension-polyfill";

export interface BrowserRuntime {
    sendMessage<T = unknown>(message: unknown): Promise<T>;

    addOnMessageListener(

        listener: Parameters<Runtime.Static["onMessage"]["addListener"]>[0]

    ): void;
    
}
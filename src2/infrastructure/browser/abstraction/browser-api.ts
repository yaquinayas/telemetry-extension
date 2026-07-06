import type { BrowserStorage } from "./browser-storage";
import type { BrowserIdle } from "./browser-idle";
import type { BrowserTabs } from "./browser-tabs";
import type { BrowserRuntime } from "./browser-runtime";

export interface BrowserApi {

    storage: BrowserStorage;

    tabs: BrowserTabs;

    runtime: BrowserRuntime;

    idle: BrowserIdle;

}
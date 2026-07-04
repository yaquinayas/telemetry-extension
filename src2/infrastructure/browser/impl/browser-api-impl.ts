import type { BrowserApi } from "../abstraction/browser-api";
import { BrowserStorageImpl } from "./browser-storage-impl";
import { BrowserIdleImpl } from "./browser-idle-impl";
import { BrowserRuntimeImpl } from "./browser-runtime-impl";
import { BrowserTabsImpl } from "./browser-tab-impl";

export class BrowserApiImpl implements BrowserApi {

    storage = new BrowserStorageImpl();

    tabs = new BrowserTabsImpl();

  //  runtime = new BrowserRuntimeImpl();

    idle = new BrowserIdleImpl();

}
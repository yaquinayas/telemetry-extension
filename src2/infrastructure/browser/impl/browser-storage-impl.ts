import browser from "webextension-polyfill";

import type { BrowserStorage } from "../abstraction/browser-storage";

export class BrowserStorageImpl implements BrowserStorage {

    async get<T>(key: string): Promise<T | null> {

        const result = await browser.storage.local.get(key);

        return (result[key] as T) ?? null;

    }

    async set<T>(key: string, value: T): Promise<void> {

        await browser.storage.local.set({
            [key]: value
        });

    }

    async remove(key: string): Promise<void> {

        await browser.storage.local.remove(key);

    }

    async clear(): Promise<void> {

        await browser.storage.local.clear();

    }

}
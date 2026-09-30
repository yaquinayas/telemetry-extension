import browser from "webextension-polyfill";

const TRACKING_FLUSH_ALARM = "teacher-app-tracking-flush";

export class FlushScheduler {

    constructor(
        private readonly callback: () => Promise<void>
    ) {
        browser.alarms.onAlarm.addListener(this.onAlarm);
    }

    async schedule(delay: number): Promise<void> {

        const existingAlarm = await browser.alarms.get(TRACKING_FLUSH_ALARM);
        if (existingAlarm) {
            return;
        }

        await browser.alarms.create(TRACKING_FLUSH_ALARM, {
            when: Date.now() + delay
        });

    }

    async cancel(): Promise<void> {
        await browser.alarms.clear(TRACKING_FLUSH_ALARM);
    }

    async isScheduled(): Promise<boolean> {
        return Boolean(await browser.alarms.get(TRACKING_FLUSH_ALARM));
    }

    private onAlarm = (alarm: browser.Alarms.Alarm): void => {
        if (alarm.name !== TRACKING_FLUSH_ALARM) {
            return;
        }

        void this.callback().catch(error => {
            console.error("[Tracking] Error ejecutando alarma de envío:", error);
        });
    };

}

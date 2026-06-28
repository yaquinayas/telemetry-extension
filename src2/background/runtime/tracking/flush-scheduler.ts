export class FlushScheduler {

    private timer: ReturnType<typeof setTimeout> | null = null;

    schedule(
        delay: number,
        callback: () => Promise<void>
    ): void {

        if (this.timer) {
            return;
        }

        this.timer = setTimeout(async () => {

            this.timer = null;

            await callback();

        }, delay);

    }

    cancel(): void {

        if (!this.timer) {
            return;
        }

        clearTimeout(this.timer);

        this.timer = null;

    }

    isScheduled(): boolean {

        return this.timer !== null;

    }

}
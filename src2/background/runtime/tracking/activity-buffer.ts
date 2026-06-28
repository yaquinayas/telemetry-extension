export class ActivityBuffer<T> {

    private readonly events: T[] = [];

    add(event: T): void {

        this.events.push(event);

    }

    drain(): T[] {

        const copy = [...this.events];

        this.events.length = 0;

        return copy;

    }

    size(): number {

        return this.events.length;

    }

    isEmpty(): boolean {

        return this.events.length === 0;

    }

}
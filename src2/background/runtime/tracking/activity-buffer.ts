export class ActivityBuffer<T> {

    private readonly events: T[] = [];

    add(event: T): void {

        this.events.push(event);

    }

    addAll(events: T[]): void {
        this.events.push(...events);
    }

    peek(limit: number): T[] {
        return this.events.slice(0, limit);
    }

    remove(count: number): void {
        this.events.splice(0, count);
    }

    size(): number {

        return this.events.length;

    }

    isEmpty(): boolean {

        return this.events.length === 0;

    }

    toArray(): T[] {
        return [...this.events];
    }

}

/**
 * Accurate timer using setImmediate for better precision than setInterval
 * Based on the original server_accurate_timer.js
 */

export class AccurateTimer {
    private callback: () => void;
    private interval: number;
    private isRunning = false;
    private timeoutId: NodeJS.Timeout | null = null;
    private lastTime = 0;

    constructor(callback: () => void, interval: number) {
        this.callback = callback;
        this.interval = interval;
    }

    start(): void {
        if (this.isRunning) return;

        this.isRunning = true;
        this.lastTime = Date.now();
        this.tick();
    }

    stop(): void {
        this.isRunning = false;
        if (this.timeoutId) {
            clearTimeout(this.timeoutId);
            this.timeoutId = null;
        }
    }

    private tick(): void {
        if (!this.isRunning) return;

        const now = Date.now();
        const delta = now - this.lastTime;

        if (delta >= this.interval) {
            this.lastTime = now - (delta % this.interval); // Drift compensation
            this.callback();
        }

        // Use setImmediate for better accuracy than setTimeout(0)
        this.timeoutId = setTimeout(() => this.tick(), Math.max(0, this.interval - delta));
    }

    isActive(): boolean {
        return this.isRunning;
    }
}

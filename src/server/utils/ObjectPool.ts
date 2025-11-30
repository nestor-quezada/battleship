/**
 * Generic object pool for reusing objects instead of creating/destroying them
 * Improves performance by reducing garbage collection
 */

export class ObjectPool<T> {
    private available: T[] = [];
    private inUse = new Set<T>();
    private factory: () => T;
    private reset: (obj: T) => void;
    private maxSize: number;

    constructor(factory: () => T, reset: (obj: T) => void, initialSize = 10, maxSize = 100) {
        this.factory = factory;
        this.reset = reset;
        this.maxSize = maxSize;

        // Pre-populate pool
        for (let i = 0; i < initialSize; i++) {
            this.available.push(this.factory());
        }
    }

    /**
     * Get an object from the pool
     */
    acquire(): T {
        let obj: T;

        if (this.available.length > 0) {
            obj = this.available.pop()!;
        } else {
            obj = this.factory();
        }

        this.inUse.add(obj);
        return obj;
    }

    /**
     * Return an object to the pool
     */
    release(obj: T): void {
        if (!this.inUse.has(obj)) {
            return; // Object not from this pool
        }

        this.inUse.delete(obj);
        this.reset(obj);

        // Only keep up to maxSize objects
        if (this.available.length < this.maxSize) {
            this.available.push(obj);
        }
    }

    /**
     * Release all objects back to pool
     */
    releaseAll(): void {
        this.inUse.forEach((obj) => {
            this.reset(obj);
            if (this.available.length < this.maxSize) {
                this.available.push(obj);
            }
        });
        this.inUse.clear();
    }

    /**
     * Get pool statistics
     */
    getStats(): { available: number; inUse: number; total: number } {
        return {
            available: this.available.length,
            inUse: this.inUse.size,
            total: this.available.length + this.inUse.size,
        };
    }

    /**
     * Clear the entire pool
     */
    clear(): void {
        this.available = [];
        this.inUse.clear();
    }
}

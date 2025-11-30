/**
 * QuadTree spatial partitioning data structure
 * Optimized TypeScript version with generics
 * Based on https://github.com/timohausmann/quadtree-js/
 * 
 * MIT License - Copyright © 2012 Timo Hausmann
 */

export interface QuadTreeBounds {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface QuadTreeObject {
    x: number;
    y: number;
    width: number;
    height: number;
}

export class QuadTree<T extends QuadTreeObject> {
    private maxObjects: number;
    private maxLevels: number;
    private level: number;
    private bounds: QuadTreeBounds;
    private objects: T[] = [];
    private nodes: QuadTree<T>[] = [];

    constructor(
        bounds: QuadTreeBounds,
        maxObjects: number = 10,
        maxLevels: number = 4,
        level: number = 0
    ) {
        this.maxObjects = maxObjects;
        this.maxLevels = maxLevels;
        this.level = level;
        this.bounds = bounds;
    }

    /**
     * Split the node into 4 subnodes
     */
    private split(): void {
        const nextLevel = this.level + 1;
        const subWidth = Math.round(this.bounds.width / 2);
        const subHeight = Math.round(this.bounds.height / 2);
        const x = Math.round(this.bounds.x);
        const y = Math.round(this.bounds.y);

        // Top right node
        this.nodes[0] = new QuadTree<T>(
            { x: x + subWidth, y, width: subWidth, height: subHeight },
            this.maxObjects,
            this.maxLevels,
            nextLevel
        );

        // Top left node
        this.nodes[1] = new QuadTree<T>(
            { x, y, width: subWidth, height: subHeight },
            this.maxObjects,
            this.maxLevels,
            nextLevel
        );

        // Bottom left node
        this.nodes[2] = new QuadTree<T>(
            { x, y: y + subHeight, width: subWidth, height: subHeight },
            this.maxObjects,
            this.maxLevels,
            nextLevel
        );

        // Bottom right node
        this.nodes[3] = new QuadTree<T>(
            { x: x + subWidth, y: y + subHeight, width: subWidth, height: subHeight },
            this.maxObjects,
            this.maxLevels,
            nextLevel
        );
    }

    /**
     * Determine which quadrant an object belongs to
     * @returns Index of the subnode (0-3), or -1 if object doesn't fit completely in a subnode
     */
    private getIndex(obj: QuadTreeObject): number {
        let index = -1;
        const verticalMidpoint = this.bounds.x + this.bounds.width / 2;
        const horizontalMidpoint = this.bounds.y + this.bounds.height / 2;

        // Object can completely fit within the top quadrants
        const topQuadrant = obj.y < horizontalMidpoint && obj.y + obj.height < horizontalMidpoint;

        // Object can completely fit within the bottom quadrants
        const bottomQuadrant = obj.y > horizontalMidpoint;

        // Object can completely fit within the left quadrants
        if (obj.x < verticalMidpoint && obj.x + obj.width < verticalMidpoint) {
            if (topQuadrant) {
                index = 1;
            } else if (bottomQuadrant) {
                index = 2;
            }
        }
        // Object can completely fit within the right quadrants
        else if (obj.x > verticalMidpoint) {
            if (topQuadrant) {
                index = 0;
            } else if (bottomQuadrant) {
                index = 3;
            }
        }

        return index;
    }

    /**
     * Insert an object into the quadtree
     */
    insert(obj: T): void {
        // If we have subnodes, try to insert into them
        if (this.nodes.length > 0) {
            const index = this.getIndex(obj);

            if (index !== -1) {
                this.nodes[index]!.insert(obj);
                return;
            }
        }

        this.objects.push(obj);

        // Split if we've exceeded capacity and haven't reached max depth
        if (this.objects.length > this.maxObjects && this.level < this.maxLevels) {
            // Split if we don't already have subnodes
            if (this.nodes.length === 0) {
                this.split();
            }

            // Add all objects to their corresponding subnodes
            let i = 0;
            while (i < this.objects.length) {
                const index = this.getIndex(this.objects[i]!);

                if (index !== -1) {
                    this.nodes[index]!.insert(this.objects.splice(i, 1)[0]!);
                } else {
                    i++;
                }
            }
        }
    }

    /**
     * Return all objects that could collide with the given object
     */
    retrieve(obj: QuadTreeObject): T[] {
        const index = this.getIndex(obj);
        let returnObjects = [...this.objects];

        // If we have subnodes
        if (this.nodes.length > 0) {
            // If object fits into a subnode
            if (index !== -1) {
                returnObjects = returnObjects.concat(this.nodes[index]!.retrieve(obj));
            }
            // If object doesn't fit into a subnode, check all subnodes
            else {
                for (const node of this.nodes) {
                    returnObjects = returnObjects.concat(node.retrieve(obj));
                }
            }
        }

        return returnObjects;
    }

    /**
     * Get all objects stored in the quadtree
     */
    getAll(): T[] {
        let allObjects = [...this.objects];

        for (const node of this.nodes) {
            allObjects = allObjects.concat(node.getAll());
        }

        return allObjects;
    }

    /**
     * Get the node in which a certain object is stored
     */
    private getObjectNode(obj: T): QuadTree<T> | null {
        // If there are no subnodes, object must be here
        if (this.nodes.length === 0) {
            return this;
        }

        const index = this.getIndex(obj);

        // If the object doesn't fit into a subnode, it must be here
        if (index === -1) {
            return this;
        }

        // If it fits into a subnode, continue deeper search
        const node = this.nodes[index]!.getObjectNode(obj);
        if (node) return node;

        return null;
    }

    /**
     * Remove a specific object from the quadtree
     */
    removeObject(obj: T): boolean {
        const node = this.getObjectNode(obj);
        if (!node) return false;

        const index = node.objects.indexOf(obj);
        if (index === -1) return false;

        node.objects.splice(index, 1);
        return true;
    }

    /**
     * Clear the quadtree and delete all objects
     */
    clear(): void {
        this.objects = [];

        if (this.nodes.length === 0) return;

        for (const node of this.nodes) {
            node.clear();
        }

        this.nodes = [];
    }

    /**
     * Clean up the quadtree
     * Re-inserts all objects to optimize structure
     */
    cleanup(): void {
        const allObjects = this.getAll();
        this.clear();

        for (const obj of allObjects) {
            this.insert(obj);
        }
    }

    /**
     * Get statistics about the quadtree
     */
    getStats(): { totalObjects: number; maxDepth: number; nodeCount: number } {
        let totalObjects = this.objects.length;
        let maxDepth = this.level;
        let nodeCount = 1;

        for (const node of this.nodes) {
            const stats = node.getStats();
            totalObjects += stats.totalObjects;
            maxDepth = Math.max(maxDepth, stats.maxDepth);
            nodeCount += stats.nodeCount;
        }

        return { totalObjects, maxDepth, nodeCount };
    }
}

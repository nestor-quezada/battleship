/**
 * Base class for all game entities
 */

import { EntityType, Vector2D } from '@shared/types';
import { QuadTreeObject } from '../utils/QuadTree';

export abstract class BaseEntity implements QuadTreeObject {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    vx: number;
    vy: number;
    active: boolean;
    readonly TYPE: EntityType;
    readonly id: number | string;

    constructor(
        x: number,
        y: number,
        width: number,
        height: number,
        type: EntityType,
        id: number | string
    ) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.rotation = 0;
        this.vx = 0;
        this.vy = 0;
        this.active = true;
        this.TYPE = type;
        this.id = id;
    }

    /**
     * Update entity state - to be implemented by subclasses
     */
    abstract update(deltaTime: number): void;

    /**
     * Calculate the 4 corner points of the entity's bounding box
     * Accounts for rotation for accurate collision detection
     */
    getPoints(): Vector2D[] {
        return [
            this.rotatePoint({ x: this.x - this.width / 2, y: this.y - this.height / 2 }),
            this.rotatePoint({ x: this.x + this.width / 2, y: this.y - this.height / 2 }),
            this.rotatePoint({ x: this.x + this.width / 2, y: this.y + this.height / 2 }),
            this.rotatePoint({ x: this.x - this.width / 2, y: this.y - this.height / 2 }),
        ];
    }

    /**
     * Rotate a point around the entity's center
     */
    protected rotatePoint(point: Vector2D): Vector2D {
        const pivot = { x: this.x, y: this.y };
        const angle = this.rotation;

        const x = point.x - pivot.x;
        const y = point.y - pivot.y;

        const x1 = Math.cos(angle) * x - y * Math.sin(angle) + pivot.x;
        const y1 = Math.cos(angle) * y + x * Math.sin(angle) + pivot.y;

        return { x: x1, y: y1 };
    }

    /**
     * Get rectangle for collision detection
     */
    getRectangle(): { x: number; y: number; width: number; height: number; points: Vector2D[] } {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height,
            points: this.getPoints(),
        };
    }

    /**
     * Calculate distance to another point
     */
    protected distance(x1: number, y1: number, x2: number, y2: number): number {
        const dx = x1 - x2;
        const dy = y1 - y2;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Calculate angle between two points
     */
    protected angleBetween(x1: number, y1: number, x2: number, y2: number): number {
        return Math.atan2(y2 - y1, x2 - x1);
    }

    /**
     * Set velocity based on angle and speed
     */
    protected setVelocityFromAngle(angle: number, speed: number): void {
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
    }

    /**
     * Update position based on velocity and delta time
     */
    protected updatePosition(deltaTime: number): void {
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
    }
}

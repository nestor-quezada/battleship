/**
 * Enemy entity - AI-controlled hostile ships
 */

import { BaseEntity } from './BaseEntity';
import { EntityType, EnemyMessageType } from '@shared/types';
import { ENEMY_CONSTANTS, PHYSICS, WORLD_WIDTH, WORLD_HEIGHT } from '@shared/constants';

export class Enemy extends BaseEntity {
    private targetX: number;
    private targetY: number;
    private directionChangeTimer: number;
    private readonly maxVelocity: number;
    sequence: number;
    eliminatePostUpdate: boolean;

    constructor(id: number) {
        const pos = Enemy.getRandomPosition();
        super(
            pos.x,
            pos.y,
            ENEMY_CONSTANTS.WIDTH,
            ENEMY_CONSTANTS.HEIGHT,
            EntityType.ENEMY,
            id
        );

        this.maxVelocity = ENEMY_CONSTANTS.MAX_VELOCITY;
        this.sequence = 0;
        this.eliminatePostUpdate = false;
        this.directionChangeTimer = 0;

        // Set initial random target
        const target = Enemy.getRandomPosition();
        this.targetX = target.x;
        this.targetY = target.y;
    }

    /**
     * Update enemy movement
     */
    update(deltaTime: number = PHYSICS.FIXED_DELTA_TIME): void {
        if (!this.active) return;

        this.sequence++;

        // Update direction change timer
        this.directionChangeTimer += deltaTime * 1000;

        // Change direction periodically
        if (this.directionChangeTimer >= ENEMY_CONSTANTS.DIRECTION_CHANGE_RATE) {
            const target = Enemy.getRandomPosition();
            this.targetX = target.x;
            this.targetY = target.y;
            this.directionChangeTimer = 0;
        }

        // Move toward target
        this.rotation = this.angleBetween(this.x, this.y, this.targetX, this.targetY);
        this.setVelocityFromAngle(this.rotation, this.maxVelocity);
        this.updatePosition(deltaTime);

        // Keep within bounds
        this.keepInBounds();
    }

    /**
     * Keep enemy within world boundaries
     */
    private keepInBounds(): void {
        const halfWidth = this.width / 2;
        const halfHeight = this.height / 2;

        if (this.x < halfWidth) this.x = halfWidth;
        if (this.y < halfHeight) this.y = halfHeight;
        if (this.x > WORLD_WIDTH - halfWidth) this.x = WORLD_WIDTH - halfWidth;
        if (this.y > WORLD_HEIGHT - halfHeight) this.y = WORLD_HEIGHT - halfHeight;
    }

    /**
     * Generate random position within world bounds
     */
    private static getRandomPosition(): { x: number; y: number } {
        const max = WORLD_HEIGHT - 100;
        const min = 100;

        return {
            x: parseFloat((Math.random() * (max - min) + min).toFixed(3)),
            y: parseFloat((Math.random() * (max - min) + min).toFixed(3)),
        };
    }

    /**
     * Get enemy state for client initialization
     */
    status(): { id: number } {
        return {
            id: this.id as number,
        };
    }

    /**
     * Binary status for network transmission
     * Includes message type for create/update/destroy
     */
    binaryStatus(): Buffer {
        // Determine message type
        const isCreate = this.sequence === 1;
        const messageType = this.eliminatePostUpdate
            ? EnemyMessageType.KILL
            : isCreate
                ? EnemyMessageType.CREATE
                : EnemyMessageType.UPDATE;

        // Kill message (2 bytes)
        if (messageType === EnemyMessageType.KILL) {
            const buffer = Buffer.allocUnsafe(2);
            buffer.writeUInt8(EnemyMessageType.KILL, 0);
            buffer.writeUInt8(this.id as number, 1);
            this.kill();
            return buffer;
        }

        // Create message (2 bytes)
        if (messageType === EnemyMessageType.CREATE) {
            const buffer = Buffer.allocUnsafe(2);
            buffer.writeUInt8(EnemyMessageType.CREATE, 0);
            buffer.writeUInt8(this.id as number, 1);
            return buffer;
        }

        // Update message (14 bytes: type + id + x + y + rotation)
        const buffer = Buffer.allocUnsafe(14);
        buffer.writeUInt8(EnemyMessageType.UPDATE, 0);
        buffer.writeUInt8(this.id as number, 1);
        buffer.writeFloatLE(parseFloat(this.x.toFixed(3)), 2);
        buffer.writeFloatLE(parseFloat(this.y.toFixed(3)), 6);
        buffer.writeFloatLE(parseFloat(this.rotation.toFixed(3)), 10);

        return buffer;
    }

    /**
     * Mark enemy for removal
     */
    kill(): void {
        this.active = false;
    }
}

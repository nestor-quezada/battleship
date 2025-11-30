/**
 * Bullet entity - Server-side bullet logic
 */

import { BaseEntity } from './BaseEntity';
import { EntityType } from '@shared/types';
import { BULLET_CONSTANTS, PHYSICS } from '@shared/constants';

// Forward declaration to avoid circular dependency
type Player = import('./Player').Player;

export class Bullet extends BaseEntity {
    readonly playerId: number;
    private readonly lifespan: number;
    private createdAt: number;
    private playerRef: Player;

    constructor(player: Player) {
        super(
            player.x,
            player.y,
            BULLET_CONSTANTS.WIDTH,
            BULLET_CONSTANTS.HEIGHT,
            EntityType.BULLET,
            `${player.id}-${Date.now()}-${Math.random()}`
        );

        this.playerRef = player;
        this.playerId = player.id;
        this.rotation = player.rotation;
        this.lifespan = BULLET_CONSTANTS.LIFESPAN;
        this.createdAt = Date.now();

        // Set velocity based on player's rotation
        this.setVelocityFromAngle(this.rotation, BULLET_CONSTANTS.SPEED);
    }

    /**
     * Update bullet position
     */
    update(deltaTime: number = PHYSICS.FIXED_DELTA_TIME): void {
        if (!this.active) return;

        this.updatePosition(deltaTime);

        // Check if bullet has expired
        if (Date.now() - this.createdAt > this.lifespan) {
            this.kill();
        }
    }

    /**
     * Get the player who shot this bullet
     */
    getPlayer(): Player {
        return this.playerRef;
    }

    /**
     * Mark bullet as inactive
     */
    kill(): void {
        this.active = false;
    }

    /**
     * Reset bullet for object pooling
     */
    reset(player: Player): void {
        this.x = player.x;
        this.y = player.y;
        this.rotation = player.rotation;
        this.playerRef = player;
        this.createdAt = Date.now();
        this.active = true;
        this.setVelocityFromAngle(this.rotation, BULLET_CONSTANTS.SPEED);
    }

    /**
     * Check if bullet is still alive
     */
    isAlive(): boolean {
        return this.active && Date.now() - this.createdAt < this.lifespan;
    }
}

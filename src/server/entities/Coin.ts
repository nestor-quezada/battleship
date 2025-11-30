/**
 * Coin entity - Collectible items for players
 */

import { BaseEntity } from './BaseEntity';
import { EntityType } from '@shared/types';
import { COIN_CONSTANTS, WORLD_HEIGHT } from '@shared/constants';

export class Coin extends BaseEntity {
    private static idCounter = 0;

    constructor() {
        const id = Coin.idCounter++;
        const pos = Coin.getRandomPosition();

        super(pos.x, pos.y, COIN_CONSTANTS.WIDTH, COIN_CONSTANTS.HEIGHT, EntityType.COIN, id);
    }

    /**
     * Coins don't move, so update is empty
     */
    update(_deltaTime: number): void {
        // Coins are static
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
     * Mark coin as collected
     */
    kill(): void {
        this.active = false;
    }

    /**
     * Get coin state for client
     */
    status(): { id: number; x: number; y: number } {
        return {
            id: this.id as number,
            x: parseFloat(this.x.toFixed(3)),
            y: parseFloat(this.y.toFixed(3)),
        };
    }

    /**
     * Binary status for network transmission
     */
    binaryStatus(): Buffer {
        const buffer = Buffer.allocUnsafe(9);
        buffer.writeUInt8(this.id as number, 0);
        buffer.writeFloatLE(this.x, 1);
        buffer.writeFloatLE(this.y, 5);
        return buffer;
    }
}

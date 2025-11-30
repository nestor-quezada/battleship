/**
 * Whirlwind entity - Deadly hazards at fixed positions
 */

import { BaseEntity } from './BaseEntity';
import { EntityType } from '@shared/types';
import { WHIRLWIND_CONSTANTS } from '@shared/constants';

export class Whirlwind extends BaseEntity {
    private static idCounter = 0;

    constructor(x: number, y: number) {
        const id = Whirlwind.idCounter++;
        super(
            x,
            y,
            WHIRLWIND_CONSTANTS.WIDTH,
            WHIRLWIND_CONSTANTS.HEIGHT,
            EntityType.WHIRLWIND,
            id
        );
    }

    /**
     * Whirlwinds are static, no update needed
     */
    update(_deltaTime: number): void {
        // Whirlwinds are static hazards
    }

    /**
     * Get whirlwind state for client
     */
    status(): { id: number; x: number; y: number } {
        return {
            id: this.id as number,
            x: this.x,
            y: this.y,
        };
    }
}

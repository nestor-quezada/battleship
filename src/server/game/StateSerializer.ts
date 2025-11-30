/**
 * State serialization - Handles binary encoding of game state
 */

import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Coin } from '../entities/Coin';
import { EventCode, EntityType } from '@shared/types';

export class StateSerializer {
    /**
     * Create complete game state snapshot in binary format
     */
    static createSnapshot(players: Player[], enemies: Enemy[]): Buffer {
        let buffer = Buffer.from([EventCode.UPDATE_GAME]);

        // Serialize players
        const playerData = this.serializePlayers(players);
        if (playerData.length > 0) {
            buffer = Buffer.concat([buffer, playerData]);
        }

        // Serialize enemies
        const enemyData = this.serializeEnemies(enemies);
        if (enemyData.length > 0) {
            buffer = Buffer.concat([buffer, enemyData]);
        }

        return buffer;
    }

    /**
     * Serialize all active players
     */
    private static serializePlayers(players: Player[]): Buffer {
        const snapshots: Buffer[] = [];

        for (const player of players) {
            const snapshot = player.getSnapshot();
            if (snapshot) {
                snapshots.push(snapshot);
            }
        }

        if (snapshots.length === 0) {
            return Buffer.alloc(0);
        }

        const header = Buffer.from([EntityType.PLAYER, snapshots.length]);
        return Buffer.concat([header, ...snapshots]);
    }

    /**
     * Serialize all enemies
     */
    private static serializeEnemies(enemies: Enemy[]): Buffer {
        if (enemies.length === 0) {
            return Buffer.alloc(0);
        }

        const snapshots = enemies.map((e) => e.binaryStatus());
        const header = Buffer.from([EntityType.ENEMY, enemies.length]);

        return Buffer.concat([header, ...snapshots]);
    }

    /**
     * Serialize coins for initial state or respawn
     */
    static serializeCoins(coins: Coin[]): Buffer {
        const coinBuffers = coins.map((c) => c.binaryStatus());
        return Buffer.concat([Buffer.from([EventCode.COINS]), ...coinBuffers]);
    }
}

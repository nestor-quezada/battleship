/**
 * Collision detection manager - Separates collision logic from game loop
 */

import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Coin } from '../entities/Coin';
import { Whirlwind } from '../entities/Whirlwind';
import { Bullet } from '../entities/Bullet';
import { QuadTree } from '../utils/QuadTree';
import { EntityType } from '@shared/types';
import * as SAT from '../utils/SAT';

export class CollisionManager {
    /**
     * Check collision between two rotated rectangles using SAT
     */
    static checkCollision(
        rect1: { points: Array<{ x: number; y: number }> },
        rect2: { points: Array<{ x: number; y: number }> }
    ): boolean {
        const p1 = new SAT.Polygon(
            new SAT.Vector(0, 0),
            rect1.points.map((p) => new SAT.Vector(p.x, p.y))
        );

        const p2 = new SAT.Polygon(
            new SAT.Vector(0, 0),
            rect2.points.map((p) => new SAT.Vector(p.x, p.y))
        );

        return SAT.testPolygonPolygon(p1, p2);
    }

    /**
     * Handle player collisions with all other entities
     */
    static handlePlayerCollisions(
        player: Player,
        quadTree: QuadTree<Player | Enemy | Coin | Whirlwind | Bullet>,
        onPlayerDeath: (player: Player, type: 'b' | 'w') => void
    ): void {
        if (!player.active) return;

        const candidates = quadTree.retrieve(player);
        const playerRect = player.getRectangle();

        for (const candidate of candidates) {
            if (!this.checkCollision(candidate.getRectangle(), playerRect)) {
                continue;
            }

            // Player vs Player
            if (candidate.TYPE === EntityType.PLAYER && candidate.id !== player.id) {
                if (player.crashedIntoPlayer(candidate as Player)) {
                    onPlayerDeath(player, 'b');
                    return;
                }
            }

            // Bullet vs Player
            else if (candidate.TYPE === EntityType.BULLET && candidate.id !== player.id) {
                const bullet = candidate as unknown as Bullet;
                const attacker = bullet.getPlayer();

                if (player.decreaseLife(attacker.getLevel())) {
                    attacker.incrementKills();
                    onPlayerDeath(player, 'b');
                    bullet.kill();
                    return;
                }
                bullet.kill();
            }

            // Coin vs Player
            else if (candidate.TYPE === EntityType.COIN) {
                candidate.active = false;
                player.increaseCoins();
            }

            // Whirlwind vs Player
            else if (candidate.TYPE === EntityType.WHIRLWIND) {
                onPlayerDeath(player, 'w');
                return;
            }

            // Enemy vs Player
            else if (candidate.TYPE === EntityType.ENEMY) {
                if (player.decreaseLifeByEnemy()) {
                    onPlayerDeath(player, 'b');
                    (candidate as Enemy).eliminatePostUpdate = true;
                    return;
                }
                (candidate as Enemy).eliminatePostUpdate = true;
            }
        }
    }

    /**
     * Handle enemy collisions with bullets
     */
    static handleEnemyCollisions(
        enemy: Enemy,
        quadTree: QuadTree<Player | Enemy | Coin | Whirlwind | Bullet>
    ): void {
        const candidates = quadTree.retrieve(enemy);
        const enemyRect = enemy.getRectangle();

        for (const candidate of candidates) {
            if (candidate.TYPE !== EntityType.BULLET) continue;

            if (this.checkCollision(candidate.getRectangle(), enemyRect)) {
                const bullet = candidate as unknown as Bullet;
                bullet.getPlayer().incrementKills();
                bullet.kill();
                enemy.eliminatePostUpdate = true;
                return;
            }
        }
    }
}

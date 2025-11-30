/**
 * Player entity - Server-side player logic with input buffering
 */

import { BaseEntity } from './BaseEntity';
import { Bullet } from './Bullet';
import {
    EntityType,
    PlayerLevel,
    PlayerInput,
    PlayerState,
    PlayerSnapshot,
    DeathType,
} from '@shared/types';
import {
    PLAYER_CONSTANTS,
    PHYSICS,
    WORLD_WIDTH,
    WORLD_HEIGHT,
    DAMAGE,
} from '@shared/constants';
import { ObjectPool } from '../utils/ObjectPool';
import type { Game } from '../game/Game';
import type { WebSocket } from 'ws';

export class Player extends BaseEntity {
    // Player identity
    readonly nickname: string;
    readonly socket: WebSocket;
    private game: Game;

    // Player stats
    life: number;
    numBullets: number;
    numKills: number;
    level: PlayerLevel;
    maxLife: number;

    // Combat
    bullets: Bullet[] = [];
    private bulletPool: ObjectPool<Bullet>;
    private fired: boolean;
    private bulletTime: number;
    private currentBulletInterval: number;

    // Movement and input
    private inputs: PlayerInput[] = [];
    sequence: number;
    private currentVelocity: number;

    constructor(nickname: string, id: number, game: Game, socket: WebSocket) {
        const pos = Player.getRandomPosition();
        super(
            pos.x,
            pos.y,
            PLAYER_CONSTANTS.WIDTH_LEVEL_ONE,
            PLAYER_CONSTANTS.HEIGHT_LEVEL_ONE,
            EntityType.PLAYER,
            id
        );

        this.nickname = nickname;
        this.socket = socket;
        this.game = game;

        // Initialize stats
        this.life = PLAYER_CONSTANTS.MAX_LIFE_LEVEL_ONE;
        this.maxLife = PLAYER_CONSTANTS.MAX_LIFE_LEVEL_ONE;
        this.numBullets = PLAYER_CONSTANTS.INITIAL_BULLETS;
        this.numKills = 0;
        this.level = PlayerLevel.ONE;

        // Initialize combat
        this.fired = false;
        this.bulletTime = 0;
        this.currentBulletInterval = PLAYER_CONSTANTS.BULLET_INTERVAL_ONE;

        // Initialize movement
        this.sequence = -1;
        this.currentVelocity = PLAYER_CONSTANTS.VEL_LEVEL_ONE;
        this.active = false;

        // Create bullet pool
        this.bulletPool = new ObjectPool<Bullet>(
            () => new Bullet(this),
            (bullet) => bullet.reset(this),
            10,
            50
        );
    }

    /**
     * Add player inputs to buffer with timestamp
     */
    addInput(input: PlayerInput): void {
        // Limit input buffer size to prevent memory issues
        if (this.inputs.length > 10) {
            this.inputs.shift();
        }
        this.inputs.push(input);
    }

    /**
     * Process batched inputs from binary data
     */
    addInputs(data: Uint8Array): void {
        const playerId = data[1];
        if (playerId !== (this.id as number)) return;

        // Each input is 5 bytes: fired + targetX (2 bytes) + targetY (2 bytes)
        const numInputs = Math.floor((data.length - 2) / 5);

        for (let i = 0; i < numInputs; i++) {
            const offset = 2 + 5 * i;
            const fired = data[offset] === 1;
            const targetX = new Uint16Array(new Uint8Array([data[offset + 1]!, data[offset + 2]!]).buffer)[0]!;
            const targetY = new Uint16Array(new Uint8Array([data[offset + 3]!, data[offset + 4]!]).buffer)[0]!;

            this.addInput({
                id: this.id as number,
                sequence: this.sequence + 1,
                fired,
                targetX,
                targetY,
                timestamp: Date.now(),
            });
        }
    }

    /**
     * Update player state
     */
    update(deltaTime: number = PHYSICS.FIXED_DELTA_TIME): void {
        if (this.inputs.length === 0) return;

        this.active = true;
        this.sequence++;

        const input = this.inputs[0]!;
        const distanceToTarget = this.distance(this.x, this.y, input.targetX, input.targetY);

        // Move toward target or just aim
        if (distanceToTarget < 100) {
            this.vx = 0;
            this.vy = 0;
            this.rotation = Math.atan2(input.targetY - this.y, input.targetX - this.x);
        } else {
            this.rotation = this.angleBetween(this.x, this.y, input.targetX, input.targetY);
            this.setVelocityFromAngle(this.rotation, this.currentVelocity);
        }

        // Handle firing
        if (input.fired) {
            this.tryFire();
        }

        // Update position
        this.updatePosition(deltaTime);
        this.keepInBounds();

        // Update bullets
        this.updateBullets(deltaTime);

        // Remove processed input
        this.inputs.shift();
    }

    /**
     * Update all player's bullets
     */
    private updateBullets(deltaTime: number): void {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i]!;
            bullet.update(deltaTime);

            if (!bullet.isAlive()) {
                this.bullets.splice(i, 1);
                this.bulletPool.release(bullet);
            }
        }
    }

    /**
     * Try to fire a bullet
     */
    private tryFire(): void {
        const now = Date.now();
        if (now > this.bulletTime && this.numBullets > 0) {
            const bullet = this.bulletPool.acquire();
            bullet.reset(this);
            this.bullets.push(bullet);
            this.bulletTime = now + this.currentBulletInterval;
            this.decreaseBullets();
        }
    }

    /**
     * Keep player within world bounds
     */
    private keepInBounds(): void {
        const halfWidth = this.width / 2;
        const halfHeight = this.height / 2;

        if (this.x < halfWidth) {
            this.x = halfWidth;
            this.vx = 0;
        }
        if (this.y < halfHeight) {
            this.y = halfHeight;
            this.vy = 0;
        }
        if (this.x > WORLD_WIDTH - halfWidth) {
            this.x = WORLD_WIDTH - halfWidth;
            this.vx = 0;
        }
        if (this.y > WORLD_HEIGHT - halfHeight) {
            this.y = WORLD_HEIGHT - halfHeight;
            this.vy = 0;
        }
    }

    /**
     * Generate random spawn position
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
     * Increase player's coin count
     */
    increaseCoins(): void {
        if (this.numBullets < PLAYER_CONSTANTS.MAX_BULLETS) {
            this.numBullets += PLAYER_CONSTANTS.COINS_PER_PICKUP;
        }
    }

    /**
     * Decrease bullets when firing
     */
    private decreaseBullets(): void {
        if (this.numBullets > 0) this.numBullets--;
    }

    /**
     * Increase kill count and upgrade if necessary
     */
    incrementKills(): void {
        this.numKills++;

        if (this.numKills > 0) {
            this.upgradeTo(PlayerLevel.TWO);
        }
        if (this.numKills > 1) {
            this.upgradeTo(PlayerLevel.THREE);
        }
    }

    /**
     * Upgrade player to new level
     */
    private upgradeTo(level: PlayerLevel): void {
        if (this.level >= level) return;

        this.level = level;

        switch (level) {
            case PlayerLevel.TWO:
                this.width = PLAYER_CONSTANTS.WIDTH_LEVEL_TWO;
                this.height = PLAYER_CONSTANTS.HEIGHT_LEVEL_TWO;
                this.currentVelocity = PLAYER_CONSTANTS.VEL_LEVEL_TWO;
                this.currentBulletInterval = PLAYER_CONSTANTS.BULLET_INTERVAL_TWO;
                break;
            case PlayerLevel.THREE:
                this.width = PLAYER_CONSTANTS.WIDTH_LEVEL_THREE;
                this.height = PLAYER_CONSTANTS.HEIGHT_LEVEL_THREE;
                this.currentVelocity = PLAYER_CONSTANTS.VEL_LEVEL_THREE;
                this.currentBulletInterval = PLAYER_CONSTANTS.BULLET_INTERVAL_THREE;
                break;
        }
    }

    /**
     * Decrease life when hit by bullet
     */
    decreaseLife(attackerLevel: PlayerLevel): boolean {
        let damage = 0;

        switch (attackerLevel) {
            case PlayerLevel.ONE:
                damage = this.level === PlayerLevel.ONE ? DAMAGE.BULLET_LEVEL_1.TO_LEVEL_1 :
                    this.level === PlayerLevel.TWO ? DAMAGE.BULLET_LEVEL_1.TO_LEVEL_2 :
                        DAMAGE.BULLET_LEVEL_1.TO_LEVEL_3;
                break;
            case PlayerLevel.TWO:
                damage = this.level === PlayerLevel.ONE ? DAMAGE.BULLET_LEVEL_2.TO_LEVEL_1 :
                    this.level === PlayerLevel.TWO ? DAMAGE.BULLET_LEVEL_2.TO_LEVEL_2 :
                        DAMAGE.BULLET_LEVEL_2.TO_LEVEL_3;
                break;
            case PlayerLevel.THREE:
                damage = this.level === PlayerLevel.ONE ? DAMAGE.BULLET_LEVEL_3.TO_LEVEL_1 :
                    this.level === PlayerLevel.TWO ? DAMAGE.BULLET_LEVEL_3.TO_LEVEL_2 :
                        DAMAGE.BULLET_LEVEL_3.TO_LEVEL_3;
                break;
        }

        this.life -= damage;
        return this.life <= 0;
    }

    /**
     * Decrease life when hit by enemy
     */
    decreaseLifeByEnemy(): boolean {
        const damage = this.level === PlayerLevel.ONE ? DAMAGE.ENEMY.TO_LEVEL_1 :
            this.level === PlayerLevel.TWO ? DAMAGE.ENEMY.TO_LEVEL_2 :
                DAMAGE.ENEMY.TO_LEVEL_3;

        this.life -= damage;
        return this.life <= 0;
    }

    /**
     * Check if player crashed into another player
     */
    crashedIntoPlayer(otherPlayer: Player): boolean {
        // Calculate the tip of this player's ship
        const tipX = this.x + Math.cos(this.rotation) * (this.width / 2);
        const tipY = this.y + Math.sin(this.rotation) * (this.height / 2);

        // Check if tip is inside other player's bounding box
        const otherRect = otherPlayer.getRectangle();
        const points = otherRect.points;

        // Simple point-in-polygon test
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            const xi = points[i]!.x;
            const yi = points[i]!.y;
            const xj = points[j]!.x;
            const yj = points[j]!.y;

            const intersect = yi > tipY !== yj > tipY && tipX < ((xj - xi) * (tipY - yi)) / (yj - yi) + xi;
            if (intersect) inside = !inside;
        }

        return inside;
    }

    /**
     * Kill player and notify clients
     */
    kill(deathType: DeathType): void {
        this.active = false;
        this.game.handlePlayerDeath(this, deathType);
    }

    /**
     * Get initial player state for client
     */
    status(): PlayerState {
        return {
            id: this.id as number,
            nickname: this.nickname,
            x: parseFloat(this.x.toFixed(3)),
            y: parseFloat(this.y.toFixed(3)),
            rotation: parseFloat(this.rotation.toFixed(3)),
            vx: this.vx,
            vy: this.vy,
            life: this.life,
            numBullets: this.numBullets,
            numKills: this.numKills,
            level: this.level,
            fired: this.fired,
            active: this.active,
            sequence: this.sequence,
        };
    }

    /**
     * Get binary snapshot for network updates (21 bytes)
     */
    getSnapshot(): Buffer | null {
        // Don't send if no valid sequence
        if (this.sequence === -1) return null;

        const buffer = Buffer.allocUnsafe(21);

        // Write stats (5 bytes)
        buffer.writeUInt8(this.id as number, 0);
        buffer.writeUInt8(this.numBullets, 1);
        buffer.writeUInt8(this.fired ? 1 : 0, 2);
        buffer.writeUInt8(this.life, 3);
        buffer.writeUInt8(this.numKills, 4);

        // Write position and rotation (12 bytes)
        buffer.writeFloatLE(parseFloat(this.x.toFixed(3)), 5);
        buffer.writeFloatLE(parseFloat(this.y.toFixed(3)), 9);
        buffer.writeFloatLE(parseFloat(this.rotation.toFixed(3)), 13);

        // Write sequence (4 bytes)
        buffer.writeUInt32LE(this.sequence, 17);

        return buffer;
    }

    /**
     * Get player level
     */
    getLevel(): PlayerLevel {
        return this.level;
    }
}

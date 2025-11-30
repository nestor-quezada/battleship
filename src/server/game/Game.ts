/**
 * Optimized game loop and state management
 * Professional implementation with clear separation of concerns
 */

import { WebSocketServer } from 'ws';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Coin } from '../entities/Coin';
import { Whirlwind } from '../entities/Whirlwind';
import { QuadTree } from '../utils/QuadTree';
import { AccurateTimer } from '../utils/AccurateTimer';
import { Logger } from '../utils/Logger';
import { CollisionManager } from './CollisionManager';
import { StateSerializer } from './StateSerializer';
import {
    EventCode,
    DeathType,
    InitialStatusMessage,
    LeaderboardEntry,
} from '@shared/types';
import {
    WORLD_WIDTH,
    WORLD_HEIGHT,
    GAME_LOOP,
    WHIRLWIND_POSITIONS,
    PHYSICS,
    QUADTREE,
} from '@shared/constants';

export interface GameConfig {
    name: string;
    room: number;
    wss: WebSocketServer;
}

export class Game {
    // Configuration
    private readonly name: string;
    private readonly room: number;
    private readonly wss: WebSocketServer;
    private readonly logger: Logger;

    // Game state
    started: boolean = false;
    players: Player[] = [];
    private enemies: Enemy[] = [];
    private coins: Coin[] = [];
    private whirlwinds: Whirlwind[] = [];

    // Spatial partitioning
    private quadTree: QuadTree<Player | Enemy | Coin | Whirlwind>;

    // Game loop
    private updateTimer: AccurateTimer | null = null;
    private leaderboardTimer: NodeJS.Timeout | null = null;
    private coinsTimer: NodeJS.Timeout | null = null;
    private tickCount: number = 0;

    // Entity management
    private nextEnemyId: number = 0;
    private readonly MAX_COINS = 50;
    private readonly MAX_ENEMIES = 10;

    constructor(config: GameConfig) {
        this.name = config.name;
        this.room = config.room;
        this.wss = config.wss;
        this.logger = new Logger(`Game-${this.room}`);

        this.quadTree = new QuadTree(
            { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT },
            QUADTREE.MAX_OBJECTS,
            QUADTREE.MAX_LEVELS
        );

        this.initialize();
        this.logger.info(`Game created: ${this.name}`);
    }

    /**
     * Initialize game world
     */
    private initialize(): void {
        this.createCoins();
        this.createEnemies();
        this.createWhirlwinds();
    }

    /**
     * Start game loop and periodic tasks
     */
    start(): void {
        if (this.started) return;

        this.logger.info('Starting game');
        this.started = true;

        // Main game loop at 60 TPS
        this.updateTimer = new AccurateTimer(() => this.tick(), GAME_LOOP.FRAME_TIME);
        this.updateTimer.start();

        // Periodic tasks
        this.leaderboardTimer = setInterval(() => this.broadcastLeaderboard(), 1000);
        this.coinsTimer = setInterval(() => this.respawnCoins(), 30000);
    }

    /**
     * Stop game loop
     */
    stop(): void {
        if (!this.started) return;

        this.logger.info('Stopping game');
        this.started = false;

        this.updateTimer?.stop();
        if (this.leaderboardTimer) clearInterval(this.leaderboardTimer);
        if (this.coinsTimer) clearInterval(this.coinsTimer);

        this.updateTimer = null;
        this.leaderboardTimer = null;
        this.coinsTimer = null;
    }

    /**
     * Main game tick - called 60 times per second
     */
    private tick(): void {
        this.updateEntities();
        this.checkCollisions();
        this.cleanupDeadEntities();

        // Send network updates at reduced rate (20 Hz)
        if (this.tickCount % GAME_LOOP.UPDATE_INTERVAL === 0) {
            this.broadcastState();
        }

        this.tickCount++;
    }

    /**
     * Update all entities
     */
    private updateEntities(): void {
        const deltaTime = PHYSICS.FIXED_DELTA_TIME;

        // Rebuild spatial index
        this.quadTree.clear();

        // Update players
        for (const player of this.players) {
            player.update(deltaTime);
            if (player.active) {
                this.quadTree.insert(player);

                // Insert player bullets
                for (const bullet of player.bullets) {
                    this.quadTree.insert(bullet);
                }
            }
        }

        // Update enemies
        for (const enemy of this.enemies) {
            enemy.update(deltaTime);
            this.quadTree.insert(enemy);
        }

        // Insert static entities
        for (const coin of this.coins) {
            this.quadTree.insert(coin);
        }
        for (const whirlwind of this.whirlwinds) {
            this.quadTree.insert(whirlwind);
        }
    }

    /**
     * Check all collisions using spatial partitioning
     */
    private checkCollisions(): void {
        // Player collisions
        for (const player of this.players) {
            CollisionManager.handlePlayerCollisions(player, this.quadTree, (p, type) =>
                this.handlePlayerDeath(p, type)
            );
        }

        // Enemy collisions  
        for (const enemy of this.enemies) {
            CollisionManager.handleEnemyCollisions(enemy, this.quadTree);
        }
    }

    /**
     * Remove dead entities
     */
    private cleanupDeadEntities(): void {
        // Remove dead enemies
        this.enemies = this.enemies.filter((e) => e.active);

        // Respawn enemies if needed
        if (this.enemies.length === 0) {
            this.createEnemies();
        }
    }

    /**
     * Add player to game
     */
    addPlayer(nickname: string, id: number, socket: any): Player {
        const player = new Player(nickname, id, this, socket);
        this.players.push(player);
        this.logger.info(`Player ${nickname} (${id}) joined`);
        return player;
    }

    /**
     * Remove player from game
     */
    removePlayer(playerId: number): void {
        const index = this.players.findIndex((p) => p.id === playerId);
        if (index !== -1) {
            this.logger.info(`Player ${playerId} left`);
            this.players.splice(index, 1);
        }

        if (this.players.length === 0) {
            this.stop();
        }
    }

    /**
     * Handle player death
     */
    handlePlayerDeath(player: Player, deathType: DeathType): void {
        const eventCode =
            deathType === 'w' ? EventCode.GAME_OVER_WHIRLWIND : EventCode.GAME_OVER_BULLET;

        this.broadcast({
            t: eventCode,
            d: { id: player.id, t: deathType },
        });

        this.removePlayer(player.id as number);
    }

    /**
     * Create coins
     */
    private createCoins(): void {
        this.coins = [];
        for (let i = 0; i < this.MAX_COINS; i++) {
            this.coins.push(new Coin());
        }
    }

    /**
     * Create enemies
     */
    private createEnemies(): void {
        for (let i = 0; i < this.MAX_ENEMIES; i++) {
            this.enemies.push(new Enemy(this.nextEnemyId++));
        }
    }

    /**
     * Create whirlwinds
     */
    private createWhirlwinds(): void {
        this.whirlwinds = WHIRLWIND_POSITIONS.map((pos) => new Whirlwind(pos.x, pos.y));
    }

    /**
     * Get initial game state
     */
    getInitialState(): InitialStatusMessage {
        return {
            players: this.players.map((p) => p.status()),
            coins: this.coins.map((c) => c.status()),
            enemies: this.enemies.map((e) => e.status()),
        };
    }

    /**
     * Broadcast game state to all clients
     */
    private broadcastState(): void {
        const snapshot = StateSerializer.createSnapshot(this.players, this.enemies);
        this.broadcast(snapshot, true);
    }

    /**
     * Broadcast leaderboard
     */
    private broadcastLeaderboard(): void {
        const entries: LeaderboardEntry[] = this.players
            .map((p) => ({ nickname: p.nickname, kills: p.numKills }))
            .sort((a, b) => b.kills - a.kills)
            .slice(0, 5);

        this.broadcast({
            t: EventCode.LEADERBOARD,
            d: entries.map((e) => e.nickname),
        });
    }

    /**
     * Respawn coins
     */
    private respawnCoins(): void {
        this.createCoins();
        const buffer = StateSerializer.serializeCoins(this.coins);
        this.broadcast(buffer, true);
    }

    /**
     * Broadcast message to all clients
     */
    private broadcast(message: unknown, isBinary: boolean = false): void {
        const data = isBinary ? (message as Buffer) : JSON.stringify(message);

        this.wss.clients.forEach((client) => {
            if (client.readyState === 1 && (client as any).gameJoined) {
                client.send(data);
            }
        });
    }

    /**
     * Get game info
     */
    info(): { name: string; room: number; players: number } {
        return {
            name: this.name,
            room: this.room,
            players: this.players.length,
        };
    }
}

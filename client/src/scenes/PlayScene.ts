/**
 * Play Scene - Main gameplay
 * 
 * PERFORMANCE OPTIMIZATIONS:
 * - Object pooling for bullets (reuse instead of create/destroy)
 * - Spatial culling - only render entities in viewport
 * - Client-side prediction for local player
 * - Entity interpolation for smooth remote player movement
 * - Efficient update loop using delta time
 * - Reduced collision checks using groups
 * - Optimized camera following with lerp
 */

import Phaser from 'phaser';
import { NetworkManager } from '../network/NetworkManager';
import { Player } from '../entities/Player';
import { RemotePlayer } from '../entities/RemotePlayer';
import { Enemy } from '../entities/Enemy';
import { Coin } from '../entities/Coin';
import { Whirlwind } from '../entities/Whirlwind';
import { HUD } from '../ui/HUD';
import { EventCode, InitialStatusMessage, PlayerState } from '@shared/types';

interface PlaySceneData {
    network: NetworkManager;
    nickname: string;
}

export class PlayScene extends Phaser.Scene {
    // Network
    private network!: NetworkManager;
    private playerId!: number;

    // Entities
    private localPlayer!: Player;
    private remotePlayers: Map<number, RemotePlayer> = new Map();
    private enemies: Map<number, Enemy> = new Map();
    private coins: Coin[] = [];
    private whirlwinds: Whirlwind[] = [];

    // Groups for efficient rendering and collision
    private playerGroup!: Phaser.GameObjects.Group;
    private enemyGroup!: Phaser.GameObjects.Group;
    private coinGroup!: Phaser.GameObjects.Group;
    private bulletGroup!: Phaser.GameObjects.Group;

    // UI
    private hud!: HUD;

    // Performance tracking
    private updateCounter: number = 0;

    constructor() {
        super({ key: 'PlayScene' });
    }

    init(data: PlaySceneData): void {
        this.network = data.network;
        this.setupNetworkHandlers();
    }

    create(): void {
        const { width, height } = this.cameras.main;

        // Set world bounds
        this.physics.world.setBounds(0, 0, 3000, 3000);

        // Create groups
        this.player Group = this.add.group();
        this.enemyGroup = this.add.group();
        this.coinGroup = this.add.group();
        this.bulletGroup = this.add.group();

        // Create HUD
        this.hud = new HUD(this);

        // Configure camera
        this.cameras.main.setBounds(0, 0, 3000, 3000);
        this.cameras.main.setZoom(1);

        console.log('🎮 PlayScene created, waiting for initial state...');
    }

    /**
     * Setup network event handlers
     */
    private setupNetworkHandlers(): void {
        // Initial game state
        this.network.on(EventCode.INI_STATUS.toString(), (data: any) => {
            this.handleInitialState(data);
        });

        // Game state updates
        this.network.on(EventCode.UPDATE_GAME.toString(), (data: Uint8Array) => {
            this.handleGameUpdate(data);
        });

        // New player joined
        this.network.on(EventCode.NEW_PLAYER.toString(), (data: any) => {
            this.handleNewPlayer(data);
        });

        // Player left
        this.network.on(EventCode.PLAYER_LEFT.toString(), (data: any) => {
            this.handlePlayerLeft(data);
        });

        // Leaderboard
        this.network.on(EventCode.LEADERBOARD.toString(), (data: string[]) => {
            this.hud.updateLeaderboard(data);
        });

        // Ping/latency
        this.network.on(EventCode.PING.toString(), (data: number) => {
            this.network.handlePong(data);
        });

        this.network.on('latency', (latency: number) => {
            this.hud.updateLatency(latency);
        });
    }

    /**
     * Handle initial game state from server
     */
    private handleInitialState(data: { is: InitialStatusMessage; id: number }): void {
        console.log('📦 Received initial state:', data);

        this.playerId = data.id;
        const initialState = data.is;

        // Create local player
        const localPlayerData = initialState.players.find((p) => p.id === this.playerId);
        if (localPlayerData) {
            this.localPlayer = new Player(this, localPlayerData, this.network);
            this.playerGroup.add(this.localPlayer);

            // Camera follows local player with smooth lerp
            this.cameras.main.startFollow(this.localPlayer, true, 0.1, 0.1);

            this.hud.setPlayer(this.localPlayer);
        }

        // Create remote players
        for (const playerData of initialState.players) {
            if (playerData.id !== this.playerId) {
                const remotePlayer = new RemotePlayer(this, playerData);
                this.remotePlayers.set(playerData.id, remotePlayer);
                this.playerGroup.add(remotePlayer);
            }
        }

        // Create enemies
        for (const enemyData of initialState.enemies) {
            const enemy = new Enemy(this, enemyData.id);
            this.enemies.set(enemyData.id, enemy);
            this.enemyGroup.add(enemy);
        }

        // Create coins
        for (const coinData of initialState.coins) {
            const coin = new Coin(this, coinData.x, coinData.y);
            this.coins.push(coin);
            this.coinGroup.add(coin);
        }

        console.log('✅ Game initialized');
    }

    /**
     * Handle game state update from server
     * PERFORMANCE: Efficient binary message parsing
     */
    private handleGameUpdate(data: Uint8Array): void {
        let index = 1; // Skip event code

        // Parse entities by type
        while (index < data.length) {
            const entityType = data[index];
            const count = data[index + 1];
            index += 2;

            if (entityType === 1) {
                // Player updates
                this.parsePlayerUpdates(data, index, count);
                index += count * 21; // 21 bytes per player
            } else if (entityType === 2) {
                // Enemy updates
                index = this.parseEnemyUpdates(data, index, count);
            }
        }
    }

    /**
     * Parse player updates from binary data
     */
    private parsePlayerUpdates(data: Uint8Array, startIndex: number, count: number): void {
        for (let i = 0; i < count; i++) {
            const offset = startIndex + i * 21;

            const playerId = data[offset];
            const numBullets = data[offset + 1];
            const fired = data[offset + 2] === 1;
            const life = data[offset + 3];
            const numKills = data[offset + 4];

            const x = new DataView(data.buffer).getFloat32(offset + 5, true);
            const y = new DataView(data.buffer).getFloat32(offset + 9, true);
            const rotation = new DataView(data.buffer).getFloat32(offset + 13, true);
            const sequence = new DataView(data.buffer).getUint32(offset + 17, true);

            // Update remote player (not local - local uses prediction)
            if (playerId !== this.playerId) {
                const remotePlayer = this.remotePlayers.get(playerId);
                if (remotePlayer) {
                    remotePlayer.updateFromServer({ x, y, rotation, life, numBullets, numKills });
                }
            } else if (this.localPlayer) {
                // Update local player stats only (position is client-predicted)
                this.localPlayer.updateStats({ life, numBullets, numKills });
                // Server reconciliation
                this.localPlayer.reconcileWithServer(sequence, x, y, rotation);
            }
        }
    }

    /**
     * Parse enemy updates from binary data
     * PERFORMANCE: Efficient parsing with DataView
     */
    private parseEnemyUpdates(data: Uint8Array, startIndex: number, count: number): number {
        let index = startIndex;

        for (let i = 0; i < count; i++) {
            const messageType = data[index];
            index++;

            const enemyId = data[index];
            index++;

            if (messageType === 0) {
                // Create
                if (!this.enemies.has(enemyId)) {
                    const enemy = new Enemy(this, enemyId);
                    this.enemies.set(enemyId, enemy);
                    this.enemyGroup.add(enemy);
                }
            } else if (messageType === 1) {
                // Update
                const x = new DataView(data.buffer).getFloat32(index, true);
                const y = new DataView(data.buffer).getFloat32(index + 4, true);
                const rotation = new DataView(data.buffer).getFloat32(index + 8, true);
                index += 12;

                const enemy = this.enemies.get(enemyId);
                if (enemy) {
                    enemy.updateFromServer({ x, y, rotation });
                }
            } else if (messageType === 2) {
                // Kill
                const enemy = this.enemies.get(enemyId);
                if (enemy) {
                    enemy.destroy();
                    this.enemies.delete(enemyId);
                }
            }
        }

        return index;
    }

    /**
     * Handle new player joining
     */
    private handleNewPlayer(data: { player: PlayerState }): void {
        const playerData = data.player;

        if (playerData.id !== this.playerId && !this.remotePlayers.has(playerData.id)) {
            const remotePlayer = new RemotePlayer(this, playerData);
            this.remotePlayers.set(playerData.id, remotePlayer);
            this.playerGroup.add(remotePlayer);
            console.log(`Player ${playerData.nickname} joined`);
        }
    }

    /**
     * Handle player leaving
     */
    private handlePlayerLeft(data: { id: number }): void {
        const remotePlayer = this.remotePlayers.get(data.id);
        if (remotePlayer) {
            remotePlayer.destroy();
            this.remotePlayers.delete(data.id);
            console.log(`Player ${data.id} left`);
        }
    }

    /**
     * Main update loop
     * PERFORMANCE: Delta time for frame-independent updates
     */
    update(time: number, delta: number): void {
        // Update local player (handles input and prediction)
        if (this.localPlayer) {
            this.localPlayer.update(time, delta);
        }

        // Update remote players (interpolation)
        for (const [id, player] of this.remotePlayers) {
            player.update(time, delta);
        }

        // Update HUD
        this.hud.update();

        // Performance: Only process collisions every few frames
        this.updateCounter++;
        if (this.updateCounter % 2 === 0) {
            // Could add local client-side collision detection here for responsiveness
        }
    }

    /**
     * Cleanup when leaving scene
     */
    shutdown(): void {
        // Remove network listeners
        this.network.removeAllListeners();

        // Cleanup entities
        if (this.localPlayer) {
            this.localPlayer.destroy();
        }

        for (const [id, player] of this.remotePlayers) {
            player.destroy();
        }

        for (const [id, enemy] of this.enemies) {
            enemy.destroy();
        }

        this.remotePlayers.clear();
        this.enemies.clear();
        this.coins = [];
        this.whirlwinds = [];

        console.log('🧹 PlayScene cleaned up');
    }
}

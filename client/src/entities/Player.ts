/**
 * Local Player Entity with Client Prediction
 * 
 * PERFORMANCE OPTIMIZATIONS:
 * - Client-side prediction for instant feedback
 * - Input buffering with sequence numbers
 * - Server reconciliation to correct prediction errors
 * - Reduced network traffic by sending only inputs
 * - Object pooling for bullets
 */

import Phaser from 'phaser';
import { NetworkManager } from '../network/NetworkManager';
import { EventCode, PlayerState } from '@shared/types';

interface InputState {
    sequence: number;
    targetX: number;
    targetY: number;
    fired: boolean;
    timestamp: number;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
    // Player data
    private playerId: number;
    private playerNickname: string;
    private network: NetworkManager;

    // Stats
    public life: number = 100;
    public numBullets: number = 50;
    public numKills: number = 0;

    // Client prediction
    private inputSequence: number = 0;
    private pendingInputs: InputState[] = [];

    // Input
    private pointer!: Phaser.Input.Pointer;

    // Visual elements
    private nameText!: Phaser.GameObjects.Text;
    private healthBar!: Phaser.GameObjects.Graphics;

    // Bullets (object pooled on server)
    private bullets: Phaser.GameObjects.Group;

    // Performance: Batch input sending
    private inputBatch: InputState[] = [];
    private lastInputSent: number = 0;
    private inputSendRate: number = 50; // Send inputs every 50ms

    constructor(scene: Phaser.Scene, data: PlayerState, network: NetworkManager) {
        super(scene, data.x, data.y, 'player');

        this.playerId = data.id;
        this.playerNickname = data.nickname;
        this.network = network;

        // Setup physics
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setCollideWorldBounds(true);
        this.setDrag(200); // Smooth deceleration

        // Visual setup
        this.setOrigin(0.5);
        this.setTint(0x00aaff);

        // Create nickname text
        this.nameText = scene.add.text(0, -40, this.playerNickname, {
            fontSize: '14px',
            color: '#ffffff',
            backgroundColor: '#000000aa',
            padding: { x: 4, y: 2 },
        });
        this.nameText.setOrigin(0.5);

        // Create health bar
        this.healthBar = scene.add.graphics();

        // Setup input
        this.pointer = scene.input.activePointer;

        // Bullets group
        this.bullets = scene.add.group();

        console.log(`👤 Local player created: ${this.playerNickname}`);
    }

    /**
     * Update loop with client prediction
     * PERFORMANCE: Predicts movement locally, sends inputs to server
     */
    update(time: number, delta: number): void {
        // Update name and health bar positions
        this.nameText.setPosition(this.x, this.y - 40);
        this.updateHealthBar();

        // Handle input
        if (this.pointer.isDown) {
            this.handleInput(time);
        }

        // Send batched inputs to server
        if (time - this.lastInputSent > this.inputSendRate && this.inputBatch.length > 0) {
            this.sendInputBatch();
            this.lastInputSent = time;
        }
    }

    /**
     * Handle player input with client prediction
     */
    private handleInput(time: number): void {
        const worldPoint = this.scene.cameras.main.getWorldPoint(
            this.pointer.x,
            this.pointer.y
        );

        const targetX = worldPoint.x;
        const targetY = worldPoint.y;

        // Client prediction: move immediately
        const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
        this.setRotation(angle);

        const distance = Phaser.Math.Distance.Between(this.x, this.y, targetX, targetY);

        if (distance > 50) {
            // Move towards target
            const velocity = 200;
            this.scene.physics.velocityFromRotation(angle, velocity, this.body!.velocity);
        } else {
            // Stop when close
            this.setVelocity(0, 0);
        }

        // Create input state
        const input: InputState = {
            sequence: ++this.inputSequence,
            targetX: Math.round(targetX),
            targetY: Math.round(targetY),
            fired: this.pointer.isDown,
            timestamp: time,
        };

        // Store for reconciliation
        this.pendingInputs.push(input);
        this.inputBatch.push(input);

        // Limit pending inputs buffer
        if (this.pendingInputs.length > 60) {
            this.pendingInputs.shift();
        }
    }

    /**
     * Send batched inputs to server
     * PERFORMANCE: Reduces network messages by batching
     */
    private sendInputBatch(): void {
        if (this.inputBatch.length === 0) return;

        // Create binary message
        const buffer = new Uint8Array(2 + this.inputBatch.length * 5);
        buffer[0] = EventCode.UPDATE_PLAYER;
        buffer[1] = this.playerId;

        for (let i = 0; i < this.inputBatch.length; i++) {
            const input = this.inputBatch[i]!;
            const offset = 2 + i * 5;

            buffer[offset] = input.fired ? 1 : 0;
            buffer[offset + 1] = input.targetX & 0xff;
            buffer[offset + 2] = (input.targetX >> 8) & 0xff;
            buffer[offset + 3] = input.targetY & 0xff;
            buffer[offset + 4] = (input.targetY >> 8) & 0xff;
        }

        this.network.sendBinary(buffer);
        this.inputBatch = [];
    }

    /**
     * Reconcile client prediction with server state
     * PERFORMANCE: Corrects prediction errors smoothly
     */
    reconcileWithServer(serverSequence: number, serverX: number, serverY: number, serverRotation: number): void {
        // Remove acknowledged inputs
        while (this.pendingInputs.length > 0 && this.pendingInputs[0]!.sequence <= serverSequence) {
            this.pendingInputs.shift();
        }

        // Check if prediction was accurate
        const error = Phaser.Math.Distance.Between(this.x, this.y, serverX, serverY);

        if (error > 20) {
            // Significant error - correct position smoothly
            this.scene.tweens.add({
                targets: this,
                x: serverX,
                y: serverY,
                rotation: serverRotation,
                duration: 100,
                ease: 'Linear',
            });

            // Re-apply pending inputs
            for (const input of this.pendingInputs) {
                const angle = Phaser.Math.Angle.Between(this.x, this.y, input.targetX, input.targetY);
                // Simplified re-simulation
                const velocity = 200;
                const vx = Math.cos(angle) * velocity * 0.016; // Approximate delta
                const vy = Math.sin(angle) * velocity * 0.016;
                this.x += vx;
                this.y += vy;
            }
        }
    }

    /**
     * Update stats from server (not position - that's predicted)
     */
    updateStats(data: { life: number; numBullets: number; numKills: number }): void {
        this.life = data.life;
        this.numBullets = data.numBullets;
        this.numKills = data.numKills;
    }

    /**
     * Update health bar visual
     */
    private updateHealthBar(): void {
        this.healthBar.clear();

        const barWidth = 40;
        const barHeight = 4;
        const x = this.x - barWidth / 2;
        const y = this.y - 50;

        // Background
        this.healthBar.fillStyle(0x000000, 0.5);
        this.healthBar.fillRect(x, y, barWidth, barHeight);

        // Health
        const healthPercent = this.life / 100;
        const healthColor = healthPercent > 0.5 ? 0x00ff00 : healthPercent > 0.25 ? 0xffff00 : 0xff0000;

        this.healthBar.fillStyle(healthColor);
        this.healthBar.fillRect(x, y, barWidth * healthPercent, barHeight);
    }

    /**
     * Cleanup
     */
    destroy(fromScene?: boolean): void {
        this.nameText.destroy();
        this.healthBar.destroy();
        super.destroy(fromScene);
    }
}

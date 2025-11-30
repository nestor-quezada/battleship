/**
 * Remote Player Entity with Entity Interpolation
 * 
 * PERFORMANCE OPTIMIZATION:
 * - Entity interpolation for smooth movement
 * - Lerp between server snapshots
 * - Reduces jitter from network updates
 */

import Phaser from 'phaser';
import { PlayerState } from '@shared/types';

interface ServerSnapshot {
    x: number;
    y: number;
    rotation: number;
    timestamp: number;
}

export class RemotePlayer extends Phaser.Physics.Arcade.Sprite {
    private playerNickname: string;
    private playerId: number;

    // Stats
    public life: number = 100;
    public numBullets: number = 50;
    public numKills: number = 0;

    // Interpolation
    private snapshots: ServerSnapshot[] = [];
    private renderDelay: number = 100; // Interpolate 100ms behind

    // Visual elements
    private nameText!: Phaser.GameObjects.Text;
    private healthBar!: Phaser.GameObjects.Graphics;

    constructor(scene: Phaser.Scene, data: PlayerState) {
        super(scene, data.x, data.y, 'player');

        this.playerId = data.id;
        this.playerNickname = data.nickname;

        // Setup
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setOrigin(0.5);
        this.setTint(0xff8800); // Different color for remote players

        // Create nickname
        this.nameText = scene.add.text(0, -40, this.playerNickname, {
            fontSize: '14px',
            color: '#ffffff',
            backgroundColor: '#000000aa',
            padding: { x: 4, y: 2 },
        });
        this.nameText.setOrigin(0.5);

        // Create health bar
        this.healthBar = scene.add.graphics();
    }

    /**
     * Update from server snapshot
     * PERFORMANCE: Stores snapshots for interpolation
     */
    updateFromServer(data: { x: number; y: number; rotation: number; life: number; numBullets: number; numKills: number }): void {
        this.snapshots.push({
            x: data.x,
            y: data.y,
            rotation: data.rotation,
            timestamp: Date.now(),
        });

        // Keep only recent snapshots
        if (this.snapshots.length > 10) {
            this.snapshots.shift();
        }

        // Update stats
        this.life = data.life;
        this.numBullets = data.numBullets;
        this.numKills = data.numKills;
    }

    /**
     * Update loop with interpolation
     * PERFORMANCE: Smooth movement between server updates
     */
    update(time: number, delta: number): void {
        // Update UI positions
        this.nameText.setPosition(this.x, this.y - 40);
        this.updateHealthBar();

        // Interpolate position
        this.interpolate();
    }

    /**
     * Interpolate between server snapshots
     * PERFORMANCE: Creates smooth movement
     */
    private interpolate(): void {
        if (this.snapshots.length < 2) return;

        const now = Date.now();
        const renderTime = now - this.renderDelay;

        // Find snapshots to interpolate between
        let snapshot0 = this.snapshots[0];
        let snapshot1 = this.snapshots[1];

        for (let i = 0; i < this.snapshots.length - 1; i++) {
            if (this.snapshots[i]!.timestamp <= renderTime && renderTime <= this.snapshots[i + 1]!.timestamp) {
                snapshot0 = this.snapshots[i]!;
                snapshot1 = this.snapshots[i + 1]!;
                break;
            }
        }

        // Calculate interpolation factor
        const t0 = snapshot0!.timestamp;
        const t1 = snapshot1!.timestamp;
        const factor = t1 === t0 ? 0 : (renderTime - t0) / (t1 - t0);

        // Interpolate position
        this.x = Phaser.Math.Linear(snapshot0!.x, snapshot1!.x, factor);
        this.y = Phaser.Math.Linear(snapshot0!.y, snapshot1!.y, factor);
        this.rotation = Phaser.Math.Angle.RotateTo(snapshot0!.rotation, snapshot1!.rotation, factor);
    }

    /**
     * Update health bar
     */
    private updateHealthBar(): void {
        this.healthBar.clear();

        const barWidth = 40;
        const barHeight = 4;
        const x = this.x - barWidth / 2;
        const y = this.y - 50;

        this.healthBar.fillStyle(0x000000, 0.5);
        this.healthBar.fillRect(x, y, barWidth, barHeight);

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

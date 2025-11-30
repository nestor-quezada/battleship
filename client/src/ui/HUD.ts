/**
 * HUD - Heads-Up Display
 * Shows player stats, leaderboard, and ping
 */

import Phaser from 'phaser';
import { Player } from '../entities/Player';

export class HUD {
    private scene: Phaser.Scene;
    private player!: Player;

    // UI Elements
    private statsText!: Phaser.GameObjects.Text;
    private leaderboardText!: Phaser.GameObjects.Text;
    private pingText!: Phaser.GameObjects.Text;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.createUI();
    }

    /**
     * Create UI elements
     */
    private createUI(): void {
        const { width, height } = this.scene.cameras.main;

        // Stats (top-left)
        this.statsText = this.scene.add.text(10, 10, '', {
            fontSize: '16px',
            color: '#ffffff',
            backgroundColor: '#000000aa',
            padding: { x: 8, y: 4 },
        });
        this.statsText.setScrollFactor(0);
        this.statsText.setDepth(1000);

        // Leaderboard (top-right)
        this.leaderboardText = this.scene.add.text(width - 10, 10, 'Leaderboard\n', {
            fontSize: '14px',
            color: '#ffffff',
            backgroundColor: '#000000aa',
            padding: { x: 8, y: 4 },
            align: 'right',
        });
        this.leaderboardText.setOrigin(1, 0);
        this.leaderboardText.setScrollFactor(0);
        this.leaderboardText.setDepth(1000);

        // Ping (bottom-left)
        this.pingText = this.scene.add.text(10, height - 10, 'Ping: 0ms', {
            fontSize: '14px',
            color: '#ffffff',
            backgroundColor: '#000000aa',
            padding: { x: 8, y: 4 },
        });
        this.pingText.setOrigin(0, 1);
        this.pingText.setScrollFactor(0);
        this.pingText.setDepth(1000);
    }

    /**
     * Set player reference
     */
    setPlayer(player: Player): void {
        this.player = player;
    }

    /**
     * Update HUD
     */
    update(): void {
        if (!this.player) return;

        // Update stats
        this.statsText.setText([
            `Health: ${this.player.life}`,
            `Bullets: ${this.player.numBullets}`,
            `Kills: ${this.player.numKills}`,
        ]);
    }

    /**
     * Update leaderboard
     */
    updateLeaderboard(names: string[]): void {
        const leaderboard = ['Leaderboard', ...names.map((name, i) => `${i + 1}. ${name}`)];
        this.leaderboardText.setText(leaderboard);
    }

    /**
     * Update latency display
     */
    updateLatency(latency: number): void {
        const color = latency < 50 ? '#00ff00' : latency < 100 ? '#ffff00' : '#ff0000';
        this.pingText.setText(`Ping: ${latency}ms`);
        this.pingText.setColor(color);
    }
}

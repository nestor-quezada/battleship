/**
 * Preload Scene - Asset loading with progress tracking
 * PERFORMANCE: Optimized asset loading with progress feedback
 */

import Phaser from 'phaser';

export class PreloadScene extends Phaser.Scene {
    private progressBar!: Phaser.GameObjects.Graphics;
    private progressBox!: Phaser.GameObjects.Graphics;

    constructor() {
        super({ key: 'PreloadScene' });
    }

    preload(): void {
        this.createLoadingBar();
        this.loadAssets();
    }

    /**
     * Create visual loading bar
     */
    private createLoadingBar(): void {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        // Progress box
        this.progressBox = this.add.graphics();
        this.progressBox.fillStyle(0x222222, 0.8);
        this.progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

        // Progress bar
        this.progressBar = this.add.graphics();

        // Loading text
        const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
            fontSize: '20px',
            color: '#ffffff',
        });
        loadingText.setOrigin(0.5);

        // Update progress bar
        this.load.on('progress', (value: number) => {
            this.progressBar.clear();
            this.progressBar.fillStyle(0x00ff00, 1);
            this.progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
        });

        this.load.on('complete', () => {
            this.progressBar.destroy();
            this.progressBox.destroy();
            loadingText.destroy();
        });
    }

    /**
     * Load all game assets
     * TODO: Add actual asset paths when available
     */
    private loadAssets(): void {
        // Sprites
        // this.load.image('player', 'assets/sprites/player.png');
        // this.load.image('bullet', 'assets/sprites/bullet.png');
        // this.load.image('enemy', 'assets/sprites/enemy.png');
        // this.load.image('coin', 'assets/sprites/coin.png');
        // this.load.image('whirlwind', 'assets/sprites/whirlwind.png');

        // Temporary: create placeholder graphics
        this.createPlaceholders();
    }

    /**
     * Create placeholder graphics for testing
     * TEMPORARY: Replace with actual assets
     */
    private createPlaceholders(): void {
        const graphics = this.add.graphics();

        // Player
        graphics.fillStyle(0x00aaff);
        graphics.fillTriangle(0, -15, -10, 15, 10, 15);
        graphics.generateTexture('player', 20, 30);

        // Bullet
        graphics.clear();
        graphics.fillStyle(0xffff00);
        graphics.fillCircle(0, 0, 3);
        graphics.generateTexture('bullet', 6, 6);

        // Enemy
        graphics.clear();
        graphics.fillStyle(0xff0000);
        graphics.fillTriangle(0, -12, -8, 12, 8, 12);
        graphics.generateTexture('enemy', 16, 24);

        // Coin
        graphics.clear();
        graphics.fillStyle(0xffd700);
        graphics.fillCircle(0, 0, 5);
        graphics.generateTexture('coin', 10, 10);

        // Whirlwind
        graphics.clear();
        graphics.fillStyle(0x8888ff, 0.5);
        graphics.fillCircle(0, 0, 30);
        graphics.generateTexture('whirlwind', 60, 60);

        graphics.destroy();
    }

    create(): void {
        // Move to menu scene
        this.scene.start('MenuScene');
    }
}

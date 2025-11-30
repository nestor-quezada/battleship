/**
 * Boot Scene - Initial setup
 * IMPROVEMENT: Clean separation of initialization logic
 */

import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload(): void {
        // Set loading base path
        this.load.setBaseURL(window.location.origin);
    }

    create(): void {
        // Start preload scene
        this.scene.start('Preload Scene');
    }
}

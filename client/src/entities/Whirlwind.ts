/**
 * Whirlwind Entity (Hazard)
 */

import Phaser from 'phaser';

export class Whirlwind extends Phaser.Physics.Arcade.Sprite {
    constructor(scene: Phaser.Scene, x: number, y: number) {
        super(scene, x, y, 'whirlwind');

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setOrigin(0.5);
        this.setAlpha(0.6);

        // Spinning animation
        scene.tweens.add({
            targets: this,
            angle: 360,
            duration: 3000,
            repeat: -1,
            ease: 'Linear',
        });
    }
}

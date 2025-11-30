/**
 * Enemy Entity
 */

import Phaser from 'phaser';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
    private enemyId: number;

    // Interpolation for smooth movement
    private targetX: number = 0;
    private targetY: number = 0;
    private targetRotation: number = 0;

    constructor(scene: Phaser.Scene, id: number) {
        super(scene, 0, 0, 'enemy');

        this.enemyId = id;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setOrigin(0.5);
        this.setTint(0xff0000);
    }

    /**
     * Update from server
     */
    updateFromServer(data: { x: number; y: number; rotation: number }): void {
        this.targetX = data.x;
        this.targetY = data.y;
        this.targetRotation = data.rotation;

        // Smooth lerp to target
        this.x = Phaser.Math.Linear(this.x, this.targetX, 0.3);
        this.y = Phaser.Math.Linear(this.y, this.targetY, 0.3);
        this.rotation = Phaser.Math.Angle.RotateTo(this.rotation, this.targetRotation, 0.3);
    }
}

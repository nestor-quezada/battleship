/**
 * Menu Scene - Main menu and nickname input
 * IMPROVEMENT: Replaces Angular landing page with clean Phaser UI
 */

import Phaser from 'phaser';
import { NetworkManager } from '../network/NetworkManager';
import { EventCode } from '@shared/types';

export class MenuScene extends Phaser.Scene {
    private network!: NetworkManager;
    private nicknameInput!: HTMLInputElement;
    private playButton!: Phaser.GameObjects.Text;

    constructor() {
        super({ key: 'MenuScene' });
    }

    create(): void {
        const { width, height } = this.cameras.main;

        // Title
        this.add
            .text(width / 2, height / 4, 'BATTLESHIP.IO', {
                fontSize: '48px',
                color: '#00aaff',
                fontStyle: 'bold',
            })
            .setOrigin(0.5);

        // Subtitle
        this.add
            .text(width / 2, height / 4 + 60, 'Real-time Multiplayer Battle', {
                fontSize: '20px',
                color: '#ffffff',
            })
            .setOrigin(0.5);

        // Create HTML nickname input
        this.createNicknameInput();

        // Play button
        this.playButton = this.add
            .text(width / 2, height / 2 + 100, 'PLAY', {
                fontSize: '32px',
                color: '#00ff00',
                backgroundColor: '#003300',
                padding: { x: 40, y: 20 },
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        // Button hover effects
        this.playButton.on('pointerover', () => {
            this.playButton.setTint(0xaaffaa);
        });

        this.playButton.on('pointerout', () => {
            this.playButton.clearTint();
        });

        this.playButton.on('pointerdown', () => {
            this.startGame();
        });

        // Instructions
        this.add
            .text(width / 2, height - 50, 'Click/Tap to move and shoot', {
                fontSize: '16px',
                color: '#aaaaaa',
            })
            .setOrigin(0.5);
    }

    /**
     * Create HTML input for nickname
     * IMPROVEMENT: Better UX than Angular Material input
     */
    private createNicknameInput(): void {
        const { width, height } = this.cameras.main;

        this.nicknameInput = document.createElement('input');
        this.nicknameInput.type = 'text';
        this.nicknameInput.placeholder = 'Enter nickname';
        this.nicknameInput.maxLength = 20;
        this.nicknameInput.value = localStorage.getItem('nickname') || '';

        this.nicknameInput.style.cssText = `
      position: absolute;
      left: 50%;
      top: ${height / 2}px;
      transform: translate(-50%, -50%);
      width: 300px;
      padding: 15px;
      font-size: 18px;
      text-align: center;
      border: 2px solid #00aaff;
      border-radius: 8px;
      background: rgba(0, 0, 0, 0.7);
      color: white;
      outline: none;
    `;

        document.body.appendChild(this.nicknameInput);
        this.nicknameInput.focus();

        // Enter key to play
        this.nicknameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.startGame();
            }
        });
    }

    /**
     * Start the game
     */
    private async startGame(): Promise<void> {
        const nickname = this.nicknameInput.value.trim() || 'Player';

        // Save nickname
        localStorage.setItem('nickname', nickname);

        // Remove input
        if (this.nicknameInput) {
            this.nicknameInput.remove();
        }

        // Show connecting message
        const connectingText = this.add
            .text(
                this.cameras.main.width / 2,
                this.cameras.main.height / 2,
                'Connecting...',
                {
                    fontSize: '24px',
                    color: '#ffffff',
                }
            )
            .setOrigin(0.5);

        try {
            // Connect to server
            const wsUrl = `ws://${window.location.hostname}:8000`;
            this.network = new NetworkManager(wsUrl);

            await this.network.connect();

            // Join game
            this.network.send(EventCode.JOIN_GAME, { nickname }, true);

            // Start play scene
            this.scene.start('PlayScene', { network: this.network, nickname });
        } catch (error) {
            console.error('Failed to connect:', error);
            connectingText.setText('Connection failed! Please refresh.');
        }
    }

    shutdown(): void {
        // Cleanup
        if (this.nicknameInput && this.nicknameInput.parentNode) {
            this.nicknameInput.remove();
        }
    }
}

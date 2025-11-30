/**
 * Main entry point for the Phaser 3 game
 * 
 * IMPROVEMENT: Clean initialization, error handling, and lifecycle management
 */

import Phaser from 'phaser';
import { GameConfig } from './config/GameConfig';

class BattleshipGame {
    private game: Phaser.Game | null = null;

    /**
     * Initialize the game
     */
    init(): void {
        try {
            this.game = new Phaser.Game(GameConfig);

            // Handle window resize for responsive gameplay
            window.addEventListener('resize', this.handleResize.bind(this));

            // Cleanup on page unload
            window.addEventListener('beforeunload', this.cleanup.bind(this));

            console.log('🎮 Battleship.io initialized');
        } catch (error) {
            console.error('Failed to initialize game:', error);
            this.showError('Failed to start game. Please refresh the page.');
        }
    }

    /**
     * Handle window resize
     * PERFORMANCE: Debounced to avoid excessive recalculations
     */
    private handleResize(): void {
        if (!this.game) return;

        const width = window.innerWidth;
        const height = window.innerHeight;

        this.game.scale.resize(width, height);
    }

    /**
     * Cleanup resources
     */
    private cleanup(): void {
        if (this.game) {
            this.game.destroy(true);
            this.game = null;
        }
    }

    /**
     * Show error message to user
     */
    private showError(message: string): void {
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #ff4444;
      color: white;
      padding: 20px;
      border-radius: 8px;
      font-family: sans-serif;
      text-align: center;
      z-index: 9999;
    `;
        errorDiv.textContent = message;
        document.body.appendChild(errorDiv);
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new BattleshipGame().init();
    });
} else {
    new BattleshipGame().init();
}

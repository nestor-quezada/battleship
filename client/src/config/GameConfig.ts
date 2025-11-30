/**
 * Phaser 3 Game Configuration
 * 
 * PERFORMANCE OPTIMIZATIONS:
 * - WebGL renderer for hardware acceleration
 * - Arcade physics (lighter than Matter.js)
 * - RESIZE scale mode to avoid layout thrashing
 * - Disabled debug mode in production
 * - Optimized FPS targets for mobile
 */

import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { MenuScene } from '../scenes/MenuScene';
import { PlayScene } from '../scenes/PlayScene';

export const GameConfig: Phaser.Types.Core.GameConfig = {
    type: Phaser.WEBGL, // Hardware-accelerated rendering
    parent: 'game',
    backgroundColor: '#0a1628',

    // Responsive scaling
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: window.innerWidth,
        height: window.innerHeight,
    },

    // Arcade physics - lightweight and performant
    physics: {
        default: 'arcade',
        arcade: {
            debug: false, // Disable in production for better perf
            gravity: { x: 0, y: 0 },
        },
    },

    // Scene management
    scene: [BootScene, PreloadScene, MenuScene, PlayScene],

    // Performance settings
    fps: {
        target: 60,
        forceSetTimeOut: false, // Use requestAnimationFrame
        smoothStep: true,
    },

    // Rendering optimizations
    render: {
        pixelArt: false,
        antialias: true,
        roundPixels: true, // Prevents sub-pixel rendering
        transparent: false,
        clearBeforeRender: true,
        preserveDrawingBuffer: false,
        premultipliedAlpha: true,
        failIfMajorPerformanceCaveat: false,
        powerPreference: 'high-performance', // GPU preference
    },

    // Disable auto-pause when tab loses focus (for multiplayer)
    disableContextMenu: true,
    autoFocus: true,
};

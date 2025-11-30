/**
 * Shared constants for the Battleship game
 */

import { Vector2D } from './types';

// ============================================================================
// World Constants
// ============================================================================

export const WORLD_WIDTH = 1905 * 2;
export const WORLD_HEIGHT = 1770 * 2;

// ============================================================================
// Player Constants
// ============================================================================

export const PLAYER_CONSTANTS = {
    // Level 1
    WIDTH_LEVEL_ONE: 105,
    HEIGHT_LEVEL_ONE: 54,
    VEL_LEVEL_ONE: 300,
    MAX_LIFE_LEVEL_ONE: 30,
    BULLET_INTERVAL_ONE: 400,

    // Level 2
    WIDTH_LEVEL_TWO: 179,
    HEIGHT_LEVEL_TWO: 62,
    VEL_LEVEL_TWO: 200,
    BULLET_INTERVAL_TWO: 500,

    // Level 3
    WIDTH_LEVEL_THREE: 368,
    HEIGHT_LEVEL_THREE: 122,
    VEL_LEVEL_THREE: 170,
    BULLET_INTERVAL_THREE: 400,

    // Bullet limits
    MAX_BULLETS: 250,
    INITIAL_BULLETS: 30,
    COINS_PER_PICKUP: 5,
} as const;

// ============================================================================
// Bullet Constants
// ============================================================================

export const BULLET_CONSTANTS = {
    WIDTH: 44,
    HEIGHT: 44,
    SPEED: 700,
    LIFESPAN: 1200, // ms
} as const;

// ============================================================================
// Enemy Constants
// ============================================================================

export const ENEMY_CONSTANTS = {
    WIDTH: 96,
    HEIGHT: 49,
    MAX_VELOCITY: 200,
    DIRECTION_CHANGE_RATE: 3000, // ms
} as const;

// ============================================================================
// Coin Constants
// ============================================================================

export const COIN_CONSTANTS = {
    WIDTH: 40,
    HEIGHT: 40,
} as const;

// ============================================================================
// Whirlwind Constants
// ============================================================================

export const WHIRLWIND_CONSTANTS = {
    WIDTH: 200,
    HEIGHT: 200,
} as const;

export const WHIRLWIND_POSITIONS: Vector2D[] = [
    { x: 960, y: 960 },
    { x: 960, y: 960 * 3 },
    { x: 960 * 3, y: 960 },
    { x: 960 * 3, y: 960 * 3 },
];

// ============================================================================
// Game Loop Constants
// ============================================================================

export const GAME_LOOP = {
    TICK_RATE: 60, // Server updates per second
    FRAME_TIME: 16, // ~60 FPS (1000ms / 60)
    UPDATE_RATE: 20, // Network broadcasts per second
    UPDATE_INTERVAL: 3, // Send every 3 ticks (60/3 = 20 updates/sec)
} as const;

// ============================================================================
// Network Constants
// ============================================================================

export const NETWORK = {
    PING_INTERVAL: 1000,
    CONNECTION_TIMEOUT: 30000,
    MAX_INPUT_BUFFER: 10,
    SNAPSHOT_HISTORY_SIZE: 60, // 1 second at 60 TPS
} as const;

// ============================================================================
// Physics Constants
// ============================================================================

export const PHYSICS = {
    FIXED_DELTA_TIME: 1 / 60, // 60 TPS
    MAX_DELTA_TIME: 0.1, // Prevent huge jumps
} as const;

// ============================================================================
// QuadTree Constants
// ============================================================================

export const QUADTREE = {
    MAX_OBJECTS: 4,
    MAX_LEVELS: 8,
} as const;

// ============================================================================
// Damage Constants
// ============================================================================

export const DAMAGE = {
    // Bullet damage by level
    BULLET_LEVEL_1: {
        TO_LEVEL_1: 5,
        TO_LEVEL_2: 1,
        TO_LEVEL_3: 1,
    },
    BULLET_LEVEL_2: {
        TO_LEVEL_1: 10,
        TO_LEVEL_2: 2,
        TO_LEVEL_3: 1,
    },
    BULLET_LEVEL_3: {
        TO_LEVEL_1: 15,
        TO_LEVEL_2: 3,
        TO_LEVEL_3: 1,
    },
    // Enemy damage by player level
    ENEMY: {
        TO_LEVEL_1: 10,
        TO_LEVEL_2: 2,
        TO_LEVEL_3: 1,
    },
} as const;

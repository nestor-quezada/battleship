/**
 * Shared type definitions for the Battleship game
 * Used by both server and client (future)
 */

// ============================================================================
// Event Codes
// ============================================================================

export enum EventCode {
    PING = 0,
    JOIN_GAME = 1,
    UPDATE_GAME = 2,
    CHAT_MESSAGE = 3,
    UPDATE_GAMES_LIST = 4,
    NEW_PLAYER = 5,
    INI_STATUS = 6,
    PLAYER_LEFT = 7,
    GAME_OVER_WHIRLWIND = 8,
    UPDATE_PLAYER = 9,
    LEADERBOARD = 10,
    COINS = 11,
    GAME_OVER_BULLET = 12,
}

// ============================================================================
// Entity Types
// ============================================================================

export enum EntityType {
    PLAYER = 0,
    BULLET = 1,
    COIN = 2,
    WHIRLWIND = 3,
    ENEMY = 4,
}

export enum PlayerLevel {
    ONE = 1,
    TWO = 2,
    THREE = 3,
}

// ============================================================================
// Game Configuration
// ============================================================================

export interface GameConfig {
    worldWidth: number;
    worldHeight: number;
    frameTime: number;
    tickRate: number;
    updateRate: number;
    maxCoins: number;
    maxEnemies: number;
    leaderboardInterval: number;
    coinsInterval: number;
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
    worldWidth: 1905 * 2,
    worldHeight: 1770 * 2,
    frameTime: 16, // ~60 FPS
    tickRate: 60, // Server ticks per second
    updateRate: 20, // Network updates per second
    maxCoins: 50,
    maxEnemies: 10,
    leaderboardInterval: 1000,
    coinsInterval: 30000, // 30 seconds
};

// ============================================================================
// Vector and Position Types
// ============================================================================

export interface Vector2D {
    x: number;
    y: number;
}

export interface Rectangle {
    x: number;
    y: number;
    width: number;
    height: number;
    points: Vector2D[];
}

// ============================================================================
// Player Types
// ============================================================================

export interface PlayerInput {
    id: number;
    sequence: number;
    fired: boolean;
    targetX: number;
    targetY: number;
    timestamp: number;
}

export interface PlayerState {
    id: number;
    nickname: string;
    x: number;
    y: number;
    rotation: number;
    vx: number;
    vy: number;
    life: number;
    numBullets: number;
    numKills: number;
    level: PlayerLevel;
    fired: boolean;
    active: boolean;
    sequence: number;
}

export interface PlayerSnapshot {
    id: number;
    x: number;
    y: number;
    rotation: number;
    life: number;
    numBullets: number;
    numKills: number;
    fired: boolean;
    sequence: number;
}

// ============================================================================
// Bullet Types
// ============================================================================

export interface BulletState {
    id: string;
    playerId: number;
    x: number;
    y: number;
    rotation: number;
    vx: number;
    vy: number;
}

// ============================================================================
// Enemy Types
// ============================================================================

export interface EnemyState {
    id: number;
    x: number;
    y: number;
    rotation: number;
    sequence: number;
}

export enum EnemyMessageType {
    UPDATE = 0,
    KILL = 1,
    CREATE = 2,
}

// ============================================================================
// Coin Types
// ============================================================================

export interface CoinState {
    id: number;
    x: number;
    y: number;
}

// ============================================================================
// Whirlwind Types
// ============================================================================

export interface WhirlwindState {
    id: number;
    x: number;
    y: number;
}

// ============================================================================
// Network Message Types
// ============================================================================

export interface JoinGameMessage {
    nickname: string;
}

export interface InitialStatusMessage {
    players: PlayerState[];
    coins: CoinState[];
    enemies: EnemyState[];
}

export interface UpdateGameMessage {
    players: PlayerSnapshot[];
    enemies: EnemyState[];
    timestamp: number;
}

export interface ChatMessage {
    id: number;
    message: string;
}

export interface LeaderboardEntry {
    nickname: string;
    kills: number;
}

export interface PlayerLeftMessage {
    id: number;
    type: 'b' | 'w'; // bullet or whirlwind
}

// ============================================================================
// Game State Types
// ============================================================================

export interface GameSnapshot {
    timestamp: number;
    players: Map<number, PlayerState>;
    enemies: Map<number, EnemyState>;
    bullets: Map<string, BulletState>;
}

// ============================================================================
// WebSocket Message Wrapper
// ============================================================================

export interface WSMessage<T = unknown> {
    t: EventCode; // type
    d: T; // data
}

// ============================================================================
// Client Info
// ============================================================================

export interface ClientInfo {
    room: number;
    publicId: number;
}

// ============================================================================
// Utility Types
// ============================================================================

export type DeathType = 'b' | 'w'; // bullet or whirlwind

export interface QuadTreeBounds {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface QuadTreeObject {
    x: number;
    y: number;
    width: number;
    height: number;
    TYPE: EntityType;
    id: number | string;
}

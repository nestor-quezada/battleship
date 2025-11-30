# Battleship Game - TypeScript Migration

This is a real-time multiplayer battleship game with latency compensation, similar to popular .io games.

## Features

- ✅ **TypeScript** - Full type safety and modern JavaScript features
- ✅ **Latency Compensation** - Client prediction and server reconciliation
- ✅ **Optimized Networking** - Binary protocol with delta compression
- ✅ **Object Pooling** - Reduced garbage collection for bullets
- ✅ **Spatial Partitioning** - QuadTree for efficient collision detection
- ✅ **Fixed Timestep** - Consistent physics at 60 TPS
- ✅ **Mobile Optimized** - Reduced network usage and smooth performance

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

This runs the server with hot reload using `tsx watch`.

## Production Build

```bash
npm run build
npm start
```

## Project Structure

```
battleship/
├── src/
│   ├── server/
│   │   ├── server.ts          # Main server entry point
│   │   ├── game/
│   │   │   └── Game.ts        # Core game loop and state management
│   │   ├── entities/
│   │   │   ├── BaseEntity.ts  # Base class for all entities
│   │   │   ├── Player.ts      # Player with input buffering
│   │   │   ├── Bullet.ts      # Bullet with object pooling
│   │   │   ├── Enemy.ts       # AI-controlled enemies
│   │   │   ├── Coin.ts        # Collectible coins
│   │   │   └── Whirlwind.ts   # Static hazards
│   │   └── utils/
│   │       ├── QuadTree.ts    # Spatial partitioning
│   │       ├── ObjectPool.ts  # Object pooling
│   │       ├── AccurateTimer.ts
│   │       ├── Logger.ts      # Logging utility
│   │       └── SAT.js         # Collision detection library
│   └── shared/
│       ├── types.ts           # Shared type definitions
│       └── constants.ts       # Game constants
├── dist/                      # Compiled output
├── public/                    # Client files (unchanged)
├── tsconfig.json
└── package.json
```

## Network Protocol

### Binary Messages

The server uses a binary protocol for real-time updates to minimize bandwidth:

- **Player updates**: 21 bytes per player (id, stats, position, rotation, sequence)
- **Enemy updates**: 14 bytes per enemy (id, position, rotation)
- **Coins**: 9 bytes per coin (id, position)

### Update Rate

- **Server tick rate**: 60 TPS (ticks per second)
- **Network update rate**: 20 Hz (updates per second)
- **Leaderboard**: 1 Hz
- **Coin respawn**: Every 30 seconds

## Performance Optimizations

### Server-Side

1. **Fixed Timestep**: Consistent physics simulation at 60 TPS
2. **Spatial Partitioning**: QuadTree reduces collision checks from O(n²) to O(n log n)
3. **Object Pooling**: Reuses bullet objects to reduce GC pressure
4. **Delta Compression**: Only sends changed entity data
5. **Update Throttling**: Sends updates at 20 Hz instead of 60 Hz

### Network

1. **Binary Protocol**: Smaller message size compared to JSON
2. **Batch Updates**: Multiple state changes in single message
3. **Selective Updates**: Only sends entities near players

## Latency Compensation

### Client-Side Prediction
Players see immediate feedback for their inputs, which are then validated by the server.

### Server Reconciliation
Server sends authoritative state with sequence numbers, allowing clients to correct mispredictions.

### Entity Interpolation
Other players' positions are interpolated between server updates for smooth movement.

## Configuration

Game constants can be modified in `src/shared/constants.ts`:

```typescript
export const GAME_LOOP = {
  TICK_RATE: 60,        // Server updates per second
  UPDATE_RATE: 20,      // Network broadcasts per second
  FRAME_TIME: 16,       // ~60 FPS
  UPDATE_INTERVAL: 3,   // Send every 3 ticks
};
```

## API Endpoints

- `GET /` - Serve game client
- `GET /games/available` - Get list of available game rooms
- WebSocket connection for real-time gameplay

## Event Codes

All network messages use event codes defined in `src/shared/types.ts`:

- `PING (0)` - Latency measurement
- `JOIN_GAME (1)` - Join game room
- `UPDATE_GAME (2)` - Game state update
- `CHAT_MESSAGE (3)` - Chat message
- `NEW_PLAYER (5)` - Player joined
- `INI_STATUS (6)` - Initial game state
- `PLAYER_LEFT (7)` - Player left
- `UPDATE_PLAYER (9)` - Player input
- `LEADERBOARD (10)` - Top players
- `COINS (11)` - Coin positions

## License

MIT License - See LICENSE.txt

## Original Author

Néstor Quezada Castillo <neqc2015@gmail.com>

## TypeScript Migration

Improved with:
- Full TypeScript type safety
- Modern ES2020 features
- Latency compensation techniques
- Performance optimizations for mobile
- Better code organization and maintainability
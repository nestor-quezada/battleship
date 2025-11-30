/**
 * Main server file - TypeScript version with improved architecture
 */

import express, { Request, Response } from 'express';
import { createServer, Server as HTTPServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { Game } from './game/Game';
import { Logger } from './utils/Logger';
import { EventCode, ClientInfo, WSMessage, JoinGameMessage } from '@shared/types';

const logger = new Logger('Server');

class GameServer {
    private app: express.Application;
    private httpServer: HTTPServer;
    private wss: WebSocketServer;
    private games: Map<number, Game> = new Map();
    private clientInfo: Map<string, ClientInfo> = new Map();

    // Server configuration
    private nextRoomId = 1;
    private nextPublicId = 1;
    private readonly gameNames = ['Against All'];

    constructor() {
        this.app = express();
        this.httpServer = createServer();
        this.wss = new WebSocketServer({ server: this.httpServer });

        this.setupServer();
        this.initializeGames();
    }

    /**
     * Setup Express routes and WebSocket listeners
     */
    private setupServer(): void {
        // Serve static files
        this.app.get('/', (_req: Request, res: Response) => {
            res.sendFile(__dirname + '/../../public/views/index.html');
        });

        // Static file routes
        this.app.use('/js', express.static(__dirname + '/../../public/dist'));
        this.app.use('/assets', express.static(__dirname + '/../../public/assets'));
        this.app.use('/static', express.static(__dirname + '/../../public'));
        this.app.use('/vendors', express.static(__dirname + '/../../public/vendors'));
        this.app.use('/styles', express.static(__dirname + '/../../public/styles'));

        // API routes
        this.app.get('/games/available', (_req: Request, res: Response) => {
            res.setHeader('Content-Type', 'application/json');
            res.json(this.getGamesInfo());
        });

        // Fallback route
        this.app.get('*', (_req: Request, res: Response) => {
            res.redirect('/');
        });

        // Port configuration
        const port = process.env['OPENSHIFT_NODEJS_PORT'] || process.env['PORT'] || 8000;
        const ip = process.env['OPENSHIFT_NODEJS_IP'] || '';

        // WebSocket connection handler
        this.wss.on('connection', (socket: WebSocket) => this.handleConnection(socket));

        // Start HTTP server
        this.httpServer.on('request', this.app);
        this.httpServer.listen(port, ip as string, () => {
            logger.info(`Server listening on ${ip}:${port}`);
        });
    }

    /**
     * Initialize game rooms
     */
    private initializeGames(): void {
        const game = new Game({
            name: this.gameNames[0]!,
            room: this.nextRoomId,
            wss: this.wss,
        });

        this.games.set(this.nextRoomId, game);
        this.nextRoomId++;

        logger.info(`Initialized ${this.games.size} game room(s)`);
    }

    /**
     * Handle new WebSocket connection
     */
    private handleConnection(socket: WebSocket): void {
        const socketId = uuidv4();
        (socket as any).id = socketId;

        logger.debug(`New connection: ${socketId}`);

        socket.on('message', (data: Buffer) => this.handleMessage(socket, data));
        socket.on('close', () => this.handleDisconnect(socket));
        socket.on('error', (error) => {
            logger.error(`WebSocket error for ${socketId}:`, error);
        });
    }

    /**
     * Handle incoming WebSocket messages
     */
    private handleMessage(socket: WebSocket, data: Buffer): void {
        const decoded = this.decodeMessage(data);
        if (!decoded) return;

        const { type, data: messageData } = decoded;

        try {
            switch (type) {
                case EventCode.JOIN_GAME:
                    this.handleJoinGame(socket, messageData as JoinGameMessage);
                    break;

                case EventCode.UPDATE_PLAYER:
                    this.handlePlayerUpdate(socket, messageData as Uint8Array);
                    break;

                case EventCode.CHAT_MESSAGE:
                    this.handleChatMessage(socket, messageData);
                    break;

                case EventCode.PING:
                    this.handlePing(socket, messageData);
                    break;

                default:
                    logger.warn(`Unknown event code: ${type}`);
            }
        } catch (error) {
            logger.error('Error handling message:', error);
        }
    }

    /**
     * Decode incoming message (binary or JSON)
     */
    private decodeMessage(
        data: Buffer
    ): { type: EventCode; data: Uint8Array | unknown } | null {
        if (data instanceof Buffer) {
            const uint8Array = new Uint8Array(data);
            const type = uint8Array[0] as EventCode;
            return { type, data: uint8Array };
        }

        // Try JSON parsing
        try {
            const message = JSON.parse(data.toString()) as WSMessage;
            if (typeof message.t === 'number' && message.d) {
                return { type: message.t, data: message.d };
            }
        } catch {
            // Invalid message
        }

        return null;
    }

    /**
     * Handle player joining the game
     */
    private handleJoinGame(socket: WebSocket, clientData: JoinGameMessage): void {
        const socketId = (socket as any).id as string;
        const gameId = 1; // Default game room
        const game = this.games.get(gameId);

        if (!game) {
            logger.error(`Game ${gameId} not found`);
            return;
        }

        const playerId = this.nextPublicId++;
        const nickname = this.sanitizeNickname(clientData.nickname);

        // Store client info
        this.clientInfo.set(socketId, {
            room: gameId,
            publicId: playerId,
        });

        // Add player to game
        const newPlayer = game.addPlayer(nickname, playerId, socket);

        // Start game loop if this is the first player
        if (game.players.length === 1 && !game.started) {
            game.start();
        }

        // Mark socket as joined
        (socket as any).gameJoined = true;

        // Send initial game state to new player
        socket.send(
            JSON.stringify({
                t: EventCode.INI_STATUS,
                d: {
                    is: game.getInitialState(),
                    id: playerId,
                },
            })
        );

        // Notify other players
        this.broadcastToOthers(socket, {
            t: EventCode.NEW_PLAYER,
            d: { player: newPlayer.status() },
        });

        logger.info(`Player ${nickname} (ID: ${playerId}) joined game ${gameId}`);
    }

    /**
     * Handle player movement/input update
     */
    private handlePlayerUpdate(socket: WebSocket, data: Uint8Array): void {
        const socketId = (socket as any).id as string;
        const clientInfo = this.clientInfo.get(socketId);

        if (!clientInfo) return;

        const playerId = data[1];
        if (playerId !== clientInfo.publicId) {
            logger.warn(`Invalid player ID from ${socketId}`);
            return;
        }

        const game = this.games.get(clientInfo.room);
        if (!game || !game.started) return;

        const player = game.players.find((p) => p.id === playerId);
        if (player) {
            player.addInputs(data);
        }
    }

    /**
     * Handle chat message
     */
    private handleChatMessage(socket: WebSocket, data: unknown): void {
        const socketId = (socket as any).id as string;
        const clientInfo = this.clientInfo.get(socketId);

        if (!clientInfo) return;

        const messageData = data as { id: number; m: string };
        if (typeof messageData.id !== 'number' || typeof messageData.m !== 'string') {
            return;
        }

        // Sanitize message
        const sanitized = messageData.m.replace(/[^A-Za-z0-9 ].*/g, '');

        this.broadcast({
            t: EventCode.CHAT_MESSAGE,
            d: { id: messageData.id, m: sanitized },
        });
    }

    /**
     * Handle ping message
     */
    private handlePing(socket: WebSocket, data: unknown): void {
        socket.send(JSON.stringify({ t: EventCode.PING, d: data }));
    }

    /**
     * Handle client disconnect
     */
    private handleDisconnect(socket: WebSocket): void {
        const socketId = (socket as any).id as string;
        const clientInfo = this.clientInfo.get(socketId);

        if (!clientInfo) {
            logger.debug(`Client ${socketId} disconnected (not in game)`);
            return;
        }

        const game = this.games.get(clientInfo.room);
        if (game) {
            game.removePlayer(clientInfo.publicId);
            logger.info(`Player ${clientInfo.publicId} left game ${clientInfo.room}`);
        }

        this.clientInfo.delete(socketId);
    }

    /**
     * Sanitize nickname
     */
    private sanitizeNickname(nickname: string): string {
        return nickname.replace(/[^A-Za-z0-9 _-]/g, '').substring(0, 20) || 'Player';
    }

    /**
     * Broadcast message to all clients
     */
    private broadcast(message: WSMessage): void {
        const data = JSON.stringify(message);
        this.wss.clients.forEach((client) => {
            if (client.readyState === 1) {
                client.send(data);
            }
        });
    }

    /**
     * Broadcast to all clients except the sender
     */
    private broadcastToOthers(sender: WebSocket, message: WSMessage): void {
        const data = JSON.stringify(message);
        const senderId = (sender as any).id;

        this.wss.clients.forEach((client) => {
            if (client.readyState === 1 && (client as any).id !== senderId) {
                client.send(data);
            }
        });
    }

    /**
     * Get information about all games
     */
    private getGamesInfo(): Array<{ name: string; room: number; players: number }> {
        return Array.from(this.games.values()).map((game) => game.info());
    }
}

// Start the server
new GameServer();
logger.info('GameServer initialized');

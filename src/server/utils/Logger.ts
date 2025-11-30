/**
 * Simple logging utility for the game server
 */

enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
}

class Logger {
    private level: LogLevel;
    private prefix: string;

    constructor(prefix: string = 'BattleShip', level: LogLevel = LogLevel.INFO) {
        this.prefix = prefix;
        this.level = level;
    }

    setLevel(level: LogLevel): void {
        this.level = level;
    }

    private log(level: LogLevel, message: string, ...args: unknown[]): void {
        if (level < this.level) return;

        const timestamp = new Date().toISOString();
        const levelName = LogLevel[level];
        const fullMessage = `[${timestamp}] [${this.prefix}] [${levelName}] ${message}`;

        switch (level) {
            case LogLevel.DEBUG:
            case LogLevel.INFO:
                console.log(fullMessage, ...args);
                break;
            case LogLevel.WARN:
                console.warn(fullMessage, ...args);
                break;
            case LogLevel.ERROR:
                console.error(fullMessage, ...args);
                break;
        }
    }

    debug(message: string, ...args: unknown[]): void {
        this.log(LogLevel.DEBUG, message, ...args);
    }

    info(message: string, ...args: unknown[]): void {
        this.log(LogLevel.INFO, message, ...args);
    }

    warn(message: string, ...args: unknown[]): void {
        this.log(LogLevel.WARN, message, ...args);
    }

    error(message: string, ...args: unknown[]): void {
        this.log(LogLevel.ERROR, message, ...args);
    }
}

export { Logger, LogLevel };

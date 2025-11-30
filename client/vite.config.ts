import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            '@shared': path.resolve(__dirname, '../src/shared'),
        },
    },
    server: {
        port: 3000,
        proxy: {
            '/socket.io': {
                target: 'ws://localhost:8000',
                ws: true,
            },
        },
    },
    build: {
        target: 'es2020',
        outDir: 'dist',
        sourcemap: true,
        rollupOptions: {
            output: {
                manualChunks: {
                    phaser: ['phaser'],
                },
            },
        },
    },
});

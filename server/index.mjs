import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createLocalApi, createLocalDatabase } from './localApi.mjs';
import { createBackgroundMonitor } from './backgroundMonitor.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 5173);
const development = process.argv.includes('--dev');
const databasePath = process.env.DATABASE_PATH || path.join(root, 'data', 'cryptosignal.sqlite');
mkdirSync(path.dirname(databasePath), { recursive: true });

const database = createLocalDatabase(databasePath);
const handleApi = createLocalApi(database);
const backgroundScanner = await import(
    pathToFileURL(path.join(root, 'dist', 'server', 'backgroundScanner.mjs')).href
);
const stopBackgroundMonitor = createBackgroundMonitor(database, {
    fetchMarketData: backgroundScanner.loadBackgroundMarket,
    runBackgroundScan: backgroundScanner.runBackgroundScan,
    getBackgroundLearningAdjustment: backgroundScanner.getBackgroundLearningAdjustment
});
let vite;

const server = createServer((request, response) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/api' || pathname.startsWith('/api/')) {
        void handleApi(request, response);
        return;
    }

    if (development) {
        vite.middlewares(request, response, (error) => {
            if (error) {
                console.error('Vite request failed:', error);
                if (!response.headersSent) response.writeHead(500).end('Development server error');
            }
        });
        return;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405).end('Method not allowed');
        return;
    }

    const dist = path.join(root, 'dist');
    let requestedPath;
    try {
        requestedPath = decodeURIComponent(pathname);
    } catch {
        response.writeHead(400).end('Invalid URL');
        return;
    }
    const filePath = path.resolve(dist, `.${requestedPath}`);
    if (!filePath.startsWith(`${dist}${path.sep}`) && filePath !== dist) {
        response.writeHead(403).end('Forbidden');
        return;
    }

    const candidate = existsSync(filePath) && statSync(filePath).isFile()
        ? filePath
        : path.join(dist, 'index.html');
    if (!existsSync(candidate)) {
        response.writeHead(503).end('Build the application first with npm run build');
        return;
    }

    const contentTypes = {
        '.avif': 'image/avif',
        '.css': 'text/css; charset=utf-8',
        '.gif': 'image/gif',
        '.html': 'text/html; charset=utf-8',
        '.ico': 'image/x-icon',
        '.jpeg': 'image/jpeg',
        '.jpg': 'image/jpeg',
        '.js': 'text/javascript; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.png': 'image/png',
        '.svg': 'image/svg+xml',
        '.ttf': 'font/ttf',
        '.webmanifest': 'application/manifest+json',
        '.webp': 'image/webp',
        '.woff': 'font/woff',
        '.woff2': 'font/woff2'
    };
    response.writeHead(200, {
        'Content-Type': contentTypes[path.extname(candidate)] || 'application/octet-stream',
        'Cache-Control': candidate.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600'
    });
    if (request.method === 'HEAD') {
        response.end();
        return;
    }
    createReadStream(candidate).pipe(response);
});

if (development) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
        configFile: path.join(root, 'vite.config.ts'),
        appType: 'spa',
        server: {
            middlewareMode: true,
            hmr: { server },
            host
        }
    });
}

server.listen(port, host, () => {
    console.log(`CryptoSignal Pro listening at http://${host}:${port}`);
    console.log(`SQLite database: ${databasePath}`);
});

const shutdown = async () => {
    server.close();
    await stopBackgroundMonitor();
    await vite?.close();
    database.close();
};

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);


// Centralized WebSocket Manager to handle connection limits and error recovery
type PriceCallback = (symbol: string, price: number, time: number, quantity: number) => void;

export class WebSocketManager {
    private connections = new Set<WebSocket>();
    private activeSymbols: string[] = [];
    private callback: PriceCallback | null = null;
    private reconnectTimers = new Set<ReturnType<typeof setTimeout>>();
    private generation = 0;

    public connect(symbols: string[], callback: PriceCallback) {
        this.disconnect();
        const generation = this.generation;
        this.activeSymbols = symbols;
        this.callback = callback;

        if (symbols.length === 0) return;

        // 1. Chunk symbols (Binance limit ~1024 chars per URL, roughly 10-15 streams)
        // We'll be safe with 10 streams per socket
        const chunkSize = 10;
        const chunks = [];
        for (let i = 0; i < symbols.length; i += chunkSize) {
            chunks.push(symbols.slice(i, i + chunkSize));
        }

        // 2. Create connections
        chunks.forEach((chunk, index) => {
            this.createSocket(chunk, index, generation);
        });
    }

    private createSocket(chunk: string[], index: number, generation: number, retry = 0) {
        if (generation !== this.generation || this.activeSymbols.length === 0) return;
        const streams = chunk.map(s => `${s.toLowerCase()}@trade`).join('/');
        const url = `wss://stream.binance.com:9443/stream?streams=${streams}`;

        try {
            const ws = new WebSocket(url);
            this.connections.add(ws);
            
            ws.onmessage = (event) => {
                if (generation !== this.generation || !this.callback) return;
                try {
                    const msg = JSON.parse(event.data);
                    if (
                        msg?.data &&
                        typeof msg.data.s === 'string' &&
                        Number.isFinite(Number(msg.data.p)) &&
                        Number.isFinite(Number(msg.data.T))
                    ) {
                        // Binance Trade Object: { s: symbol, p: price, q: quantity, T: time }
                        this.callback(msg.data.s, parseFloat(msg.data.p), msg.data.T, parseFloat(msg.data.q));
                    }
                } catch {
                    // Ignore malformed exchange messages.
                }
            };

            ws.onerror = () => {
                if (generation === this.generation) {
                    console.warn(`WebSocket ${index + 1} failed; reconnecting.`);
                }
            };

            ws.onclose = () => {
                this.connections.delete(ws);
                this.scheduleReconnect(chunk, index, generation, retry);
            };
        } catch (error) {
            console.error(`WebSocket ${index + 1} creation failed:`, error);
            this.scheduleReconnect(chunk, index, generation, retry);
        }
    }

    private scheduleReconnect(chunk: string[], index: number, generation: number, retry: number) {
        if (generation !== this.generation || this.activeSymbols.length === 0) return;
        const delay = Math.min(30_000, 1_000 * 2 ** Math.min(retry, 5));
        const timer = setTimeout(() => {
            this.reconnectTimers.delete(timer);
            this.createSocket(chunk, index, generation, retry + 1);
        }, delay);
        this.reconnectTimers.add(timer);
    }

    public disconnect() {
        this.generation++;
        this.reconnectTimers.forEach(timer => clearTimeout(timer));
        this.reconnectTimers.clear();
        this.connections.forEach(ws => {
            if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
                ws.close();
            }
        });
        this.connections.clear();
        this.activeSymbols = [];
        this.callback = null;
    }
}

export const wsManager = new WebSocketManager();

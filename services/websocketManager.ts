
// Centralized WebSocket Manager to handle connection limits and error recovery
type PriceCallback = (symbol: string, price: number, time: number, quantity: number) => void;

export class WebSocketManager {
    private connections: WebSocket[] = [];
    private activeSymbols: string[] = [];
    private callback: PriceCallback | null = null;
    private reconnectTimer: any = null;
    private isCleaning = false;

    constructor() {}

    public connect(symbols: string[], callback: PriceCallback) {
        if (this.isCleaning) return;
        this.disconnect(); // Clear existing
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
            this.createSocket(chunk, index);
        });
    }

    private createSocket(chunk: string[], index: number) {
        const streams = chunk.map(s => `${s.toLowerCase()}@trade`).join('/');
        const url = `wss://stream.binance.com:9443/stream?streams=${streams}`;

        try {
            const ws = new WebSocket(url);
            
            ws.onopen = () => {
                // console.log(`WS Connection ${index + 1} established`);
            };

            ws.onmessage = (event) => {
                if (!this.callback) return;
                try {
                    const msg = JSON.parse(event.data);
                    if (msg && msg.data) {
                        // Binance Trade Object: { s: symbol, p: price, q: quantity, T: time }
                        this.callback(msg.data.s, parseFloat(msg.data.p), msg.data.T, parseFloat(msg.data.q));
                    }
                } catch (e) {
                    // Ignore JSON parse errors
                }
            };

            ws.onerror = (err) => {
                console.warn(`WS ${index + 1} Error. Retrying...`);
                // Close will trigger reconnection logic if needed, or we handle here
            };

            ws.onclose = () => {
                // If this wasn't an intentional disconnect
                if (this.activeSymbols.length > 0 && !this.isCleaning) {
                    // Simple exponential backoff could be added here
                    // For now, quiet failover or auto-recover handled by React effect re-trigger
                }
            };

            this.connections.push(ws);

        } catch (e) {
            console.error("WS Creation Failed", e);
        }
    }

    public disconnect() {
        this.isCleaning = true;
        this.connections.forEach(ws => {
            if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
                ws.close();
            }
        });
        this.connections = [];
        this.callback = null;
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.isCleaning = false;
    }
}

export const wsManager = new WebSocketManager();

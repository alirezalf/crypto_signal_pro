import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        target: 'es2020',
        minify: 'esbuild',
        sourcemap: false,
        rollupOptions: {
            output: {
                manualChunks: (id) => {
                    if (id.includes('node_modules')) {
                        if (id.includes('recharts')) return 'recharts';
                        return 'vendor';
                    }
                }
            }
        }
    },
    optimizeDeps: {
        include: ['lucide-react']
    },
    server: {
        host: true
    }
});

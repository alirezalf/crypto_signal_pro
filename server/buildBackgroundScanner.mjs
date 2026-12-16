import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

await build({
    configFile: false,
    root,
    logLevel: 'warn',
    build: {
        lib: {
            entry: path.join(root, 'server', 'backgroundScanner.ts'),
            formats: ['es']
        },
        outDir: path.join(root, 'dist', 'server'),
        emptyOutDir: false,
        rollupOptions: {
            output: {
                entryFileNames: 'backgroundScanner.mjs',
                inlineDynamicImports: true
            }
        }
    }
});

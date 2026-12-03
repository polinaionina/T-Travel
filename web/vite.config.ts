import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

import { ordersDemo } from './dev/orders-demo.js';

// https://vite.dev/config/
export default defineConfig(({ command, isPreview, mode }) => {
    const { ORCHESTRATOR_URL } = loadEnv(mode, process.cwd(), 'ORCHESTRATOR_URL');
    const orchestratorUrl = ORCHESTRATOR_URL?.trim() || undefined;
    const useDemo = command === 'serve' && !isPreview && !orchestratorUrl;

    return {
        plugins: [react(), useDemo && ordersDemo()],
        server: {
            proxy: useDemo
                ? undefined
                : { '^/orders(?:[/?]|$)': orchestratorUrl ?? 'http://127.0.0.1:8082' },
        },
    };
});

import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ command, isPreview, mode }) => {
    const { ORCHESTRATOR_URL } = loadEnv(mode, process.cwd(), 'ORCHESTRATOR_URL');
    const orchestratorUrl = ORCHESTRATOR_URL?.trim() || undefined;
    const useDemo = command === 'serve' && !isPreview && !orchestratorUrl;

    return {
        plugins: [react()],
        define: {
            'import.meta.env.VITE_ENABLE_MSW': JSON.stringify(String(useDemo)),
        },
        server: {
            proxy: useDemo
                ? undefined
                : { '^/(orders|offers)(?:[/?]|$)': orchestratorUrl ?? 'http://127.0.0.1:8082' },
        },
    };
});

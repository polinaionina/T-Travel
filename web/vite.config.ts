import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ command, isPreview, mode }) => {
    const { AUTH_URL, ORCHESTRATOR_URL, REFERENCE_URL } = loadEnv(mode, process.cwd(), [
        'AUTH_URL',
        'ORCHESTRATOR_URL',
        'REFERENCE_URL',
    ]);
    const authUrl = AUTH_URL?.trim() || undefined;
    const orchestratorUrl = ORCHESTRATOR_URL?.trim() || undefined;
    const referenceUrl = REFERENCE_URL?.trim() || undefined;
    const useDemo =
        command === 'serve' && !isPreview && !authUrl && !orchestratorUrl && !referenceUrl;

    return {
        plugins: [react()],
        define: {
            'import.meta.env.VITE_ENABLE_MSW': JSON.stringify(String(useDemo)),
        },
        server: {
            proxy: useDemo
                ? undefined
                : {
                      '^/auth/': authUrl ?? 'http://127.0.0.1:8083',
                      '^/(orders|offers|notifications)(?:[/?]|$)':
                          orchestratorUrl ?? 'http://127.0.0.1:8082',
                      '^/cities(?:[/?]|$)': referenceUrl ?? 'http://127.0.0.1:8085',
                  },
        },
    };
});

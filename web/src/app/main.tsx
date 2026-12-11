import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import '@fontsource-variable/inter';
import { AppRoutes } from './routes/AppRoutes';
import './styles/global.css';

async function startApp(): Promise<void> {
    if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true') {
        const { worker } = await import('../mocks/browser');
        await worker.start();
    }

    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <BrowserRouter>
                <AppRoutes />
            </BrowserRouter>
        </StrictMode>,
    );
}

void startApp();

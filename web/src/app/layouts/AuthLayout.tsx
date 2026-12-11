import type { ReactElement } from 'react';
import { Outlet, useMatch } from 'react-router';

import { registerPath } from '../../shared/routes';
import { Brand } from '../../shared/ui/brand';
import styles from './AuthLayout.module.css';

export function AuthLayout(): ReactElement {
    const isRegistration = useMatch(registerPath) !== null;

    return (
        <div className={styles.layout} data-registration={isRegistration}>
            <main className={styles.content}>
                <div className={styles.brand}>
                    <Brand />
                </div>
                <Outlet />
            </main>
            <footer className={styles.footer}>© 2026 Т-Путешествия</footer>
        </div>
    );
}

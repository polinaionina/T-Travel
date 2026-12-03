import type { ReactElement } from 'react';
import { Outlet } from 'react-router';

import { Sidebar } from '../../widgets/sidebar';
import styles from './RootLayout.module.css';

export function RootLayout(): ReactElement {
    return (
        <div className={styles.layout}>
            <Sidebar />
            <main className={styles.content}>
                <Outlet />
            </main>
        </div>
    );
}

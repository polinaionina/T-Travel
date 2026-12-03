import type { ReactElement } from 'react';
import { Outlet } from 'react-router';

import { Header } from '../../widgets/header';
import { Sidebar } from '../../widgets/sidebar';
import styles from './RootLayout.module.css';

export function RootLayout(): ReactElement {
    return (
        <div className={styles.layout}>
            <Sidebar />
            <div>
                <Header profileName="Анна К." initials="АК" />
                <main className={styles.content}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

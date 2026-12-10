import type { ReactElement } from 'react';
import { Outlet, useNavigate } from 'react-router';

import { useAuthStore } from '../../pages/auth';
import { useProfile } from '../../pages/profile';
import { loginPath } from '../../shared/routes';
import { Header } from '../../widgets/header';
import { Sidebar } from '../../widgets/sidebar';
import styles from './RootLayout.module.css';

export function RootLayout(): ReactElement {
    const userId = useAuthStore((state) => state.userId);
    const accountEmail = useAuthStore((state) => state.email);
    const fullName = useAuthStore((state) => state.fullName);
    const signOut = useAuthStore((state) => state.signOut);
    const { name, initials, email } = useProfile(userId, accountEmail, fullName);
    const navigate = useNavigate();

    function exit(): void {
        signOut();
        void navigate(loginPath, { replace: true });
    }

    return (
        <div className={styles.layout}>
            <Sidebar signedIn={Boolean(userId)} />
            <div>
                <Header profile={userId ? { name, initials, email, onSignOut: exit } : undefined} />
                <main className={styles.content}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

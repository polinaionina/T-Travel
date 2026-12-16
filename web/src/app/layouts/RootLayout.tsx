import type { ReactElement } from 'react';
import { Outlet, useNavigate } from 'react-router';

import { useProfile } from '../../pages/profile';
import { logout } from '../../shared/auth/auth-api';
import { useAuthStore } from '../../shared/auth/auth-store';
import { loginPath } from '../../shared/routes';
import { Header } from '../../widgets/header';
import { Sidebar } from '../../widgets/sidebar';
import styles from './RootLayout.module.css';

export function RootLayout(): ReactElement {
    const account = useAuthStore((state) => state.session?.account);
    const userId = account?.userId;
    const profile = useProfile(account);
    const { name, initials, email } = profile;
    const navigate = useNavigate();

    function exit(): void {
        void logout().then(
            () => {
                if (!useAuthStore.getState().session) void navigate(loginPath, { replace: true });
            },
            () => {
                if (!useAuthStore.getState().session) {
                    void navigate(loginPath, { replace: true, state: 'logout-failed' });
                }
            },
        );
    }

    return (
        <div className={styles.layout}>
            <Sidebar signedIn={Boolean(userId)} />
            <div>
                <Header
                    key={userId}
                    profile={userId ? { name, initials, email, onSignOut: exit } : undefined}
                />
                <main className={styles.content}>
                    <Outlet context={profile} />
                </main>
            </div>
        </div>
    );
}

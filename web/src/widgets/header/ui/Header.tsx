import { lazy, Suspense, useId, useState } from 'react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { loginPath } from '../../../shared/routes';
import chevronDownIcon from '../assets/chevron-down.svg?no-inline';
import { useNotifications } from '../model/useNotifications';
import styles from './Header.module.css';

const ProfileMenu = lazy(() => import('./ProfileMenu'));
const NotificationsPopover = lazy(() => import('./NotificationsPopover'));

interface HeaderProps {
    profile?: { name: string; initials: string; email: string; onSignOut: () => void };
}

export function Header({ profile }: HeaderProps): ReactElement {
    const id = useId();
    const notifications = useNotifications(Boolean(profile));
    const [popup, setPopup] = useState<{
        type: 'notifications' | 'profile';
        anchor: HTMLButtonElement;
    }>();
    const notificationsOpen = popup?.type === 'notifications';
    const profileOpen = popup?.type === 'profile';
    const close = (): void => setPopup(undefined);

    return (
        <header className={styles.header}>
            <button
                type="button"
                className={`${styles.control} ${styles.notifications}`}
                aria-label={
                    notifications.unreadCount
                        ? `Уведомления, непрочитанных: ${notifications.unreadCount}`
                        : 'Уведомления'
                }
                aria-haspopup="dialog"
                aria-expanded={notificationsOpen}
                aria-controls={notificationsOpen ? `${id}-notifications` : undefined}
                onClick={(event) => {
                    notifications.refresh();
                    setPopup({ type: 'notifications', anchor: event.currentTarget });
                }}
            >
                <span className={styles.bell} aria-hidden="true" />
                {notifications.unreadCount > 0 && (
                    <span className={styles.bellUnread} aria-hidden="true" />
                )}
            </button>
            <span className={styles.divider} aria-hidden="true" />
            {profile ? (
                <button
                    type="button"
                    id={`${id}-trigger`}
                    className={`${styles.control} ${styles.profile}`}
                    aria-label={`Профиль пользователя ${profile.name}`}
                    aria-haspopup="menu"
                    aria-expanded={profileOpen}
                    aria-controls={profileOpen ? id : undefined}
                    onClick={(event) => setPopup({ type: 'profile', anchor: event.currentTarget })}
                >
                    <span className={styles.avatar} aria-hidden="true">
                        {profile.initials}
                    </span>
                    <span className={styles.name}>{profile.name}</span>
                    <img
                        className={`${styles.icon} ${styles.chevron}`}
                        src={chevronDownIcon}
                        alt=""
                        width={14}
                        height={14}
                    />
                </button>
            ) : (
                <Link className={styles.login} to={loginPath}>
                    Войти
                </Link>
            )}
            {profileOpen && profile && (
                <Suspense fallback={null}>
                    <ProfileMenu id={id} anchor={popup.anchor} onClose={close} profile={profile} />
                </Suspense>
            )}
            {notificationsOpen && (
                <Suspense fallback={null}>
                    <NotificationsPopover
                        id={`${id}-notifications`}
                        anchor={popup.anchor}
                        onClose={close}
                        signedIn={Boolean(profile)}
                        state={notifications}
                    />
                </Suspense>
            )}
        </header>
    );
}

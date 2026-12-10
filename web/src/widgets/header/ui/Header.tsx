import { lazy, Suspense, useId, useState } from 'react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { loginPath } from '../../../shared/routes';
import bellIcon from '../assets/bell.svg?no-inline';
import chevronDownIcon from '../assets/chevron-down.svg?no-inline';
import styles from './Header.module.css';

const ProfileMenu = lazy(() => import('./ProfileMenu'));

interface HeaderProps {
    profile?: { name: string; initials: string; email: string; onSignOut: () => void };
}

export function Header({ profile }: HeaderProps): ReactElement {
    const id = useId();
    const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
    const open = anchor !== null;
    const close = (): void => setAnchor(null);

    return (
        <header className={styles.header}>
            <button type="button" className={styles.control} aria-label="Уведомления" disabled>
                <img className={styles.icon} src={bellIcon} alt="" width={20} height={20} />
            </button>
            <span className={styles.divider} aria-hidden="true" />
            {profile ? (
                <button
                    type="button"
                    id={`${id}-trigger`}
                    className={`${styles.control} ${styles.profile}`}
                    aria-label={`Профиль пользователя ${profile.name}`}
                    aria-haspopup="menu"
                    aria-expanded={open}
                    aria-controls={open ? id : undefined}
                    onClick={(event) => setAnchor(event.currentTarget)}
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
            {anchor && profile && (
                <Suspense fallback={null}>
                    <ProfileMenu id={id} anchor={anchor} onClose={close} profile={profile} />
                </Suspense>
            )}
        </header>
    );
}

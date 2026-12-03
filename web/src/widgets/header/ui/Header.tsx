import type { ReactElement } from 'react';

import bellIcon from '../assets/bell.svg?no-inline';
import chevronDownIcon from '../assets/chevron-down.svg?no-inline';
import styles from './Header.module.css';

interface HeaderProps {
    profileName: string;
    initials: string;
}

export function Header({ profileName, initials }: HeaderProps): ReactElement {
    return (
        <header className={styles.header}>
            <button type="button" className={styles.control} aria-label="Уведомления" disabled>
                <img className={styles.icon} src={bellIcon} alt="" width={20} height={20} />
            </button>
            <span className={styles.divider} aria-hidden="true" />
            <button
                type="button"
                className={`${styles.control} ${styles.profile}`}
                aria-label={`Профиль пользователя ${profileName}`}
                disabled
            >
                <span className={styles.avatar} aria-hidden="true">
                    {initials}
                </span>
                {profileName}
                <img className={styles.icon} src={chevronDownIcon} alt="" width={14} height={14} />
            </button>
        </header>
    );
}

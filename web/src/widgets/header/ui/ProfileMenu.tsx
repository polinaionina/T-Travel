import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { profileSettingsPath } from '../../../shared/routes';
import styles from './Header.module.css';

export default function ProfileMenu({
    id,
    anchor,
    onClose,
    profile,
}: {
    id: string;
    anchor: HTMLButtonElement;
    onClose: () => void;
    profile: { name: string; email: string; onSignOut: () => void };
}): ReactElement {
    return (
        <Menu
            anchorEl={anchor}
            open
            onClose={onClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{
                paper: { className: styles.menu },
                list: { id, 'aria-labelledby': `${id}-trigger`, className: styles.menuList },
            }}
        >
            <MenuItem
                className={styles.account}
                component={Link}
                to={profileSettingsPath}
                onClick={onClose}
            >
                <span className={styles.accountDetails}>
                    <strong>{profile.name}</strong>
                    {profile.email && <span>{profile.email}</span>}
                </span>
                <span className={styles.accountArrow} aria-hidden="true" />
            </MenuItem>
            <MenuItem
                className={styles.signOut}
                onClick={() => {
                    onClose();
                    profile.onSignOut();
                }}
            >
                Выйти
            </MenuItem>
        </Menu>
    );
}

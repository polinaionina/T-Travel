import Popover from '@mui/material/Popover';
import type { ReactElement } from 'react';

import styles from './Header.module.css';

export default function NotificationsPopover({
    id,
    anchor,
    onClose,
}: {
    id: string;
    anchor: HTMLButtonElement;
    onClose: () => void;
}): ReactElement {
    return (
        <Popover
            anchorEl={anchor}
            open
            onClose={onClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{
                paper: { id, role: 'dialog', 'aria-label': 'Уведомления', className: styles.menu },
            }}
        >
            <p className={styles.notificationsEmpty}>Уведомлений нет</p>
        </Popover>
    );
}

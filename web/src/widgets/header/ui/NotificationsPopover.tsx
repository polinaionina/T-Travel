import Popover from '@mui/material/Popover';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { loginPath, tripDetailsPath } from '../../../shared/routes';
import { Button } from '../../../shared/ui/button';
import { LoadingMessage } from '../../../shared/ui/LoadingMessage';
import type { NotificationPanelState } from '../model/useNotifications';
import styles from './Header.module.css';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});

export default function NotificationsPopover({
    id,
    anchor,
    onClose,
    signedIn,
    state,
}: {
    id: string;
    anchor: HTMLButtonElement;
    onClose: () => void;
    signedIn: boolean;
    state: NotificationPanelState;
}): ReactElement {
    const { notifications, unreadCount, loadFailed, markFailed, marking, refresh, markAllRead } =
        state;

    return (
        <Popover
            anchorEl={anchor}
            open
            onClose={onClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{
                paper: {
                    id,
                    role: 'dialog',
                    'aria-labelledby': `${id}-heading`,
                    className: `${styles.menu} ${styles.notificationPanel}`,
                },
            }}
        >
            <header className={styles.notificationHeader}>
                <div className={styles.notificationHeading}>
                    <h2 id={`${id}-heading`}>Уведомления</h2>
                    <span
                        className={styles.notificationCount}
                        hidden={unreadCount === 0}
                        aria-label={`Непрочитанных: ${unreadCount}`}
                        aria-live="polite"
                    >
                        {unreadCount}
                    </span>
                </div>
                <button
                    type="button"
                    className={styles.notificationReadAll}
                    disabled={marking || unreadCount === 0}
                    hidden={!notifications?.length}
                    onClick={() => void markAllRead()}
                >
                    {marking ? 'Отмечаем…' : 'Прочитать все'}
                </button>
            </header>
            {!signedIn ? (
                <p className={styles.notificationsEmpty}>
                    <Link className={styles.notificationLink} to={loginPath} onClick={onClose}>
                        Войдите
                    </Link>
                    , чтобы посмотреть уведомления
                </p>
            ) : loadFailed && !notifications ? (
                <div className={styles.notificationsEmpty}>
                    <p role="alert">Не удалось загрузить уведомления</p>
                    <Button variant="secondary" onClick={refresh}>
                        Повторить
                    </Button>
                </div>
            ) : !notifications ? (
                <LoadingMessage className={styles.notificationsEmpty}>
                    Загружаем уведомления…
                </LoadingMessage>
            ) : notifications.length === 0 ? (
                <p className={styles.notificationsEmpty}>Уведомлений нет</p>
            ) : (
                <>
                    {markFailed && (
                        <p className={styles.notificationsEmpty} role="alert">
                            Не удалось отметить все уведомления прочитанными
                        </p>
                    )}
                    <ul className={styles.notificationList}>
                        {notifications.map((item) => (
                            <li
                                key={item.id}
                                className={styles.notificationItem}
                                data-unread={item.status === 'UNREAD' || undefined}
                            >
                                <div className={styles.notificationContent}>
                                    <p className={styles.notificationTitle}>
                                        {item.status === 'UNREAD' && (
                                            <span className={styles.notificationSrOnly}>
                                                Непрочитано:{' '}
                                            </span>
                                        )}
                                        {item.message.trimEnd().replace(/(?<!\.)\.$/u, '')}
                                    </p>
                                    <time dateTime={item.createdAt}>
                                        {dateFormat
                                            .format(new Date(item.createdAt))
                                            .replace(' г.', '')}
                                    </time>
                                </div>
                                {item.orderId && (
                                    <Link
                                        className={styles.notificationOpen}
                                        to={tripDetailsPath(item.orderId)}
                                        onClick={onClose}
                                    >
                                        Открыть поездку
                                    </Link>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </Popover>
    );
}

import { useId, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import bookingProgress from '../assets/booking-progress.svg';
import bookingUnconfirmed from '../assets/booking-unconfirmed.svg';
import check from '../assets/check.svg';
import type { BookingStatus } from '../model/review';
import styles from './OrderReview.module.css';

const bookingBadges: Record<
    BookingStatus,
    { label: string; icon?: string; width?: number; height?: number }
> = {
    confirmed: { label: 'Забронировано', icon: check, width: 12, height: 9 },
    booking: { label: 'Бронируется', icon: bookingProgress, width: 10, height: 10 },
    unconfirmed: { label: 'Не подтверждено', icon: bookingUnconfirmed, width: 12, height: 12 },
    reserved: { label: 'Зарезервировано' },
    'not-started': { label: 'Не начато' },
};

export function ReviewSection({
    title,
    status,
    editPath,
    onRemove,
    children,
}: {
    title: string;
    status?: BookingStatus;
    editPath?: string;
    onRemove?: () => void;
    children: ReactNode;
}): ReactElement {
    const id = useId();
    const [expanded, setExpanded] = useState(false);
    const badge = status && bookingBadges[status];

    return (
        <section className={styles.reviewSection}>
            <h2 className={styles.sectionHeading}>
                <button
                    type="button"
                    className={styles.sectionToggle}
                    aria-expanded={expanded}
                    aria-controls={id}
                    onClick={() => setExpanded((current) => !current)}
                >
                    <span className={styles.sectionTitle}>
                        {title}
                        {badge && (
                            <span className={styles.bookingStatus} data-status={status}>
                                {badge.icon && (
                                    <img
                                        src={badge.icon}
                                        width={badge.width}
                                        height={badge.height}
                                        alt=""
                                    />
                                )}
                                {badge.label}
                            </span>
                        )}
                    </span>
                    <span className={styles.sectionAction} aria-hidden="true">
                        {expanded ? 'Свернуть' : 'Развернуть'}
                    </span>
                </button>
            </h2>
            {(status === 'unconfirmed' && editPath) || onRemove ? (
                <div className={styles.sectionActions}>
                    {status === 'unconfirmed' && editPath && (
                        <Link
                            className={styles.editService}
                            to={editPath}
                            aria-label={`Изменить выбор: ${title}`}
                        >
                            Изменить выбор
                        </Link>
                    )}
                    {onRemove && (
                        <button
                            type="button"
                            className={styles.removeService}
                            onClick={onRemove}
                            aria-label={`Удалить: ${title}`}
                        >
                            Удалить
                        </button>
                    )}
                </div>
            ) : null}
            <div className={styles.sectionBody} id={id} hidden={!expanded}>
                {status === 'unconfirmed' ? (
                    <p className={styles.muted}>
                        Это предложение недоступно. Выберите другой вариант.
                    </p>
                ) : (
                    children
                )}
            </div>
        </section>
    );
}

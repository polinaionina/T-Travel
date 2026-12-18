import type { ReactElement } from 'react';

import { Button, ButtonLink } from '../button';
import styles from './EmptyOffers.module.css';

export function EmptyOffers({
    image,
    width,
    title,
    description,
    to,
    onRetry,
}: {
    image: string;
    width: number;
    title: string;
    description?: string;
    to: string;
    onRetry?: () => void;
}): ReactElement {
    return (
        <section className={styles.empty}>
            <img src={image} alt="" width={width} height={200} />
            <div role={onRetry ? 'alert' : 'status'}>
                <h2>{title}</h2>
                {description && <p>{description}</p>}
            </div>
            {onRetry ? (
                <Button variant="secondary" onClick={onRetry}>
                    Повторить
                </Button>
            ) : (
                <ButtonLink to={to} variant="secondary">
                    Изменить даты
                </ButtonLink>
            )}
        </section>
    );
}

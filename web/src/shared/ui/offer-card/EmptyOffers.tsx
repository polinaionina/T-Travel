import type { ReactElement } from 'react';

import { ButtonLink } from '../button';
import styles from './EmptyOffers.module.css';

export function EmptyOffers({
    image,
    width,
    title,
    description,
    to,
}: {
    image: string;
    width: number;
    title: string;
    description: string;
    to: string;
}): ReactElement {
    return (
        <section className={styles.empty}>
            <img src={image} alt="" width={width} height={200} />
            <div>
                <h2>{title}</h2>
                <p>{description}</p>
            </div>
            <ButtonLink to={to} variant="secondary">
                Изменить даты
            </ButtonLink>
        </section>
    );
}

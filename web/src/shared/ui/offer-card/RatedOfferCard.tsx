import type { ReactElement, ReactNode } from 'react';

import { priceLabel } from '../../lib/price-label';
import styles from './RatedOfferCard.module.css';

interface RatedOfferCardProps {
    title: string;
    image?: string;
    largeImage?: boolean;
    rating?: string;
    reviews?: string;
    price: number;
    priceNote?: string;
    badge?: ReactNode;
    action: ReactNode;
    selected: boolean;
    children: ReactNode;
}

export function OfferRating({
    rating,
    reviews,
}: Pick<RatedOfferCardProps, 'rating' | 'reviews'>): ReactElement {
    return (
        <p className={styles.rating}>
            <strong>{rating}</strong> {reviews}
        </p>
    );
}

export function RatedOfferCard({
    title,
    image,
    largeImage,
    rating,
    reviews,
    price,
    priceNote,
    badge,
    action,
    selected,
    children,
}: RatedOfferCardProps): ReactElement {
    const imageSize = largeImage ? 272 : 224;

    return (
        <article
            className={styles.card}
            data-selected={selected}
            data-large-image={largeImage}
            data-has-image={Boolean(image)}
        >
            {image && (
                <img
                    className={styles.image}
                    src={image}
                    alt=""
                    width={imageSize}
                    height={imageSize}
                />
            )}
            <div className={styles.body}>
                <header className={styles.heading}>
                    <h2>{title}</h2>
                    {badge}
                </header>
                {rating && <OfferRating rating={rating} reviews={reviews} />}
                {children}
                <footer className={styles.footer}>
                    <div className={styles.price}>
                        <strong>{priceLabel(price)}</strong>
                        {priceNote && <span>{priceNote}</span>}
                    </div>
                    {action}
                </footer>
            </div>
        </article>
    );
}

import type { ReactElement, ReactNode } from 'react';

import { priceLabel } from '../../lib/price-label';
import styles from './RatedOfferCard.module.css';
import { useOfferImage } from './useOfferImage';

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
}: Pick<RatedOfferCardProps, 'rating' | 'reviews'>): ReactElement | null {
    if (!rating && !reviews) return null;

    return (
        <p className={styles.rating}>
            {rating && <strong>{rating}</strong>}
            {reviews && <span>{reviews}</span>}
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
    const photo = useOfferImage(image);

    return (
        <article
            className={styles.card}
            data-selected={selected}
            data-large-image={largeImage}
            data-has-image={Boolean(photo.src)}
        >
            {photo.src && (
                <img
                    className={styles.image}
                    src={photo.src}
                    alt=""
                    width={imageSize}
                    height={imageSize}
                    loading="lazy"
                    onError={photo.onError}
                />
            )}
            <div className={styles.body}>
                <header className={styles.heading}>
                    <h2>{title}</h2>
                    {badge}
                </header>
                <OfferRating rating={rating} reviews={reviews} />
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

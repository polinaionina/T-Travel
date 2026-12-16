import { z } from 'zod';

export const offerPresentationSchema = z.object({
    image: z
        .url({ protocol: /^https?$/ })
        .nullish()
        .catch(undefined),
    guestRating: z.number().min(0).max(5).nullish().catch(undefined),
    reviewCount: z.number().int().nonnegative().nullish().catch(undefined),
});

export interface OfferPresentation {
    image?: string;
    rating?: string;
    reviews?: string;
}

const ratingFormat = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
});
const countFormat = new Intl.NumberFormat('ru-RU');
const plurals = new Intl.PluralRules('ru-RU');
const reviewWords = { one: 'отзыв', few: 'отзыва', many: 'отзывов' } as const;

export function offerPresentation({
    image,
    guestRating,
    reviewCount,
}: z.infer<typeof offerPresentationSchema>): OfferPresentation {
    const form = reviewCount == null ? undefined : plurals.select(reviewCount);
    const word = form === 'one' || form === 'few' ? reviewWords[form] : reviewWords.many;
    const reviews =
        reviewCount === 0 || (reviewCount == null && guestRating == null)
            ? 'Пока нет оценок'
            : reviewCount == null
              ? undefined
              : `${countFormat.format(reviewCount)} ${word}`;

    return {
        image: image ?? undefined,
        rating: guestRating == null ? undefined : ratingFormat.format(guestRating),
        reviews,
    };
}

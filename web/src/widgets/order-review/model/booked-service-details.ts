import { z } from 'zod';

import type { ReviewFlight, ReviewHotel, ReviewInsurance, ReviewTransfer } from './review';

const price = z.number().nonnegative();
const endpoint = z.object({
    code: z.string(),
    time: z.string(),
    date: z.iso.date(),
    city: z.string(),
    airport: z.string(),
});

export const bookedFlightSchema = z.object({
    price,
    travelers: z.number().int().positive(),
    cabin: z.string(),
    carriers: z.array(
        z.object({
            name: z.string(),
            logo: z.string().optional(),
            flightNumber: z.string().optional(),
        }),
    ),
    legs: z
        .array(
            z.object({
                departure: endpoint,
                arrival: endpoint,
                duration: z.string(),
                durationMinutes: z.number().nonnegative(),
                dates: z.string(),
                route: z.string(),
                baggage: z.boolean(),
                fare: z
                    .object({
                        offerId: z.string(),
                        price,
                        baggage: z.string().optional(),
                        handLuggage: z.string().optional(),
                        refundConditions: z.string().optional(),
                    })
                    .optional(),
            }),
        )
        .min(1),
}) satisfies z.ZodType<ReviewFlight>;

export const bookedHotelSchema = z.object({
    title: z.string(),
    city: z.string(),
    price,
    nights: z.string(),
    address: z.string().optional(),
    amenities: z.array(z.string()).optional(),
    cancellation: z.string().optional(),
}) satisfies z.ZodType<ReviewHotel>;

const transferDate = z
    .string()
    .refine((value) => z.iso.date().safeParse(value.slice(0, 10)).success);

export const bookedTransferSchema = z.object({
    title: z.string(),
    seats: z.number().int().positive(),
    shuttle: z.boolean().optional(),
    demo: z.boolean().optional(),
    legs: z
        .array(
            z.object({
                departure: transferDate,
                arrival: transferDate.optional(),
                durationMinutes: z.number().nonnegative().optional(),
                from: z.string(),
                to: z.string(),
                luggage: z.string().optional(),
                price,
            }),
        )
        .min(1),
}) satisfies z.ZodType<ReviewTransfer>;

export const bookedInsuranceSchema = z.object({
    price,
    title: z.string(),
    coverage: z.string(),
    activity: z.string().optional(),
    basePrice: price.optional(),
    options: z
        .array(
            z.object({
                id: z.string(),
                title: z.string(),
                price: price.optional(),
            }),
        )
        .optional(),
}) satisfies z.ZodType<ReviewInsurance>;

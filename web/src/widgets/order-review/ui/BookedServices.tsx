import type { ReactElement } from 'react';
import { z } from 'zod';

import type { CheckoutOrder, OrderComponentType } from '../../../entities/order';
import { priceLabel } from '../../../shared/lib/price-label';
import {
    bookedFlightSchema,
    bookedHotelSchema,
    bookedInsuranceSchema,
    bookedTransferSchema,
} from '../model/booked-service-details';
import { FlightDetails, HotelDetails, InsuranceDetails, TransferDetails } from './ReviewServices';
import { ReviewSection } from './ReviewSection';
import styles from './OrderReview.module.css';

type Component = CheckoutOrder['components'][number];

const componentNames: Record<OrderComponentType, string> = {
    FLIGHT: 'Перелёт',
    HOTEL: 'Проживание',
    TRANSFER: 'Трансфер',
    INSURANCE: 'Страхование',
};

const offerSchema = z.record(z.string(), z.unknown());
const dateLabel = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });

function savedDetails(component: Component, details: unknown): ReactElement | undefined {
    const price = component.price === undefined ? undefined : component.price / 100;
    const itemAt = (index: number) =>
        component.items?.find(
            ({ direction }) => direction === (index === 0 ? 'OUTBOUND' : 'RETURN'),
        );

    switch (component.type) {
        case 'FLIGHT': {
            const result = bookedFlightSchema.safeParse(details);
            if (result.success) {
                const flight = result.data;
                const prices = flight.legs.map((_, index) => {
                    const item = itemAt(index);
                    if (item?.price != null) return item.price / (100 * item.passengers);
                    if (price !== undefined && flight.legs.length === 1)
                        return price / flight.travelers;
                });
                return <FlightDetails flight={flight} prices={prices} />;
            }
            break;
        }
        case 'HOTEL': {
            const result = bookedHotelSchema.safeParse(details);
            if (result.success)
                return (
                    <HotelDetails hotel={{ ...result.data, price: price ?? result.data.price }} />
                );
            break;
        }
        case 'TRANSFER': {
            const result = bookedTransferSchema.safeParse(details);
            if (result.success) {
                const transfer = result.data;
                const legs = transfer.legs.map((leg, index) => {
                    const item = itemAt(index);
                    return {
                        ...leg,
                        price:
                            item?.price != null
                                ? item.price / 100
                                : ((transfer.legs.length === 1 ? price : undefined) ?? leg.price),
                    };
                });
                return <TransferDetails transfer={{ ...transfer, legs }} />;
            }
            break;
        }
        case 'INSURANCE': {
            const result = bookedInsuranceSchema.safeParse(details);
            if (result.success)
                return (
                    <InsuranceDetails
                        insurance={{ ...result.data, price: price ?? result.data.price }}
                    />
                );
            break;
        }
    }
}

function LegacyDetails({
    component,
    offer,
}: {
    component: Component;
    offer?: Record<string, unknown>;
}): ReactElement {
    const text = (key: string): string | undefined => {
        const value = offer?.[key];
        return typeof value === 'string' ? value.trim() || undefined : undefined;
    };
    const name =
        text('name') ??
        text('hotelName') ??
        text('flightNumber') ??
        text('transportType') ??
        text('programName');
    const destination = [text('from'), text('to')].filter(Boolean).join(' → ') || text('city');
    const departure = text('departure')?.slice(0, 10);
    const date =
        departure && z.iso.date().safeParse(departure).success
            ? dateLabel.format(new Date(departure))
            : undefined;
    const coverage = text('coverage');

    return (
        <div className={styles.card}>
            {(name || component.price !== undefined) && (
                <div className={styles.row}>
                    <h4>{name ?? 'Стоимость услуги'}</h4>
                    {component.price !== undefined && (
                        <strong className={styles.price}>
                            {priceLabel(component.price / 100)}
                        </strong>
                    )}
                </div>
            )}
            {destination && <p>{destination}</p>}
            {date && <time dateTime={departure}>{date}</time>}
            {coverage && <p>Страховое покрытие: {coverage}</p>}
            {component.items?.map((item, index) => (
                <div className={styles.row} key={item.id ?? index}>
                    <span>
                        {item.direction === 'RETURN'
                            ? 'Обратно'
                            : item.direction === 'OUTBOUND'
                              ? 'Туда'
                              : 'Участок'}
                        {' · Пассажиров: '}
                        {item.passengers}
                    </span>
                    {item.price != null && <span>{priceLabel(item.price / 100)}</span>}
                </div>
            ))}
            {!name && !destination && !date && !coverage && !component.items?.length && (
                <p className={styles.muted}>Подробности услуги недоступны</p>
            )}
        </div>
    );
}

export function BookedServices({ components }: { components: readonly Component[] }): ReactElement {
    if (components.length === 0) return <p>Услуги ещё не выбраны</p>;

    return (
        <div className={styles.services}>
            {components.map((component) => {
                const { data: offer } = offerSchema.safeParse(component.offer);
                const details = savedDetails(component, offer?.details);
                return (
                    <ReviewSection
                        key={component.id ?? component.type}
                        title={componentNames[component.type]}
                    >
                        {details ?? <LegacyDetails component={component} offer={offer} />}
                    </ReviewSection>
                );
            })}
        </div>
    );
}

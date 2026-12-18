import type { CheckoutOrder, OrderComponentType } from '../../../entities/order';
import type { CheckoutPriceApproval } from '../../../entities/order/api/order-checkout';
import type { ComponentEvent } from '../../../entities/order/api/order-events';
import type { BookingService } from './review';

export interface BookingPriceChange {
    direction?: string;
    oldPrice: number;
    newPrice: number;
}

interface BookingIssue {
    service: BookingService;
    price?: BookingPriceIssue;
}

export interface BookingPriceIssue {
    changes: BookingPriceChange[];
    approval: CheckoutPriceApproval;
}

function priceChange(reason?: string | null): BookingPriceChange | undefined {
    const match = reason?.match(
        /^Цена изменилась(?: для участка (OUTBOUND|RETURN))?: (\d+) (?:->|→) (\d+)$/,
    );
    if (!match) return;
    const [, direction, previous, next] = match;
    return { direction, oldPrice: Number(previous), newPrice: Number(next) };
}

function priceChanges(
    fallback: BookingPriceChange,
    events: readonly ComponentEvent[],
): BookingPriceChange[] {
    const ordered = [...events].sort((a, b) => a.id - b.id);
    const failed = ordered.findLastIndex(
        ({ eventType }) => eventType === 'COMPONENT_CONFIRM_FAILED',
    );
    const attempt = ordered.slice(0, failed);
    const started = attempt.findLastIndex(
        ({ reason }) => reason === 'Начато подтверждение компонента',
    );
    const changes = new Map([[fallback.direction, fallback]]);
    if (failed >= 0 && started >= 0) {
        for (const event of attempt.slice(started + 1)) {
            const change = event.eventType === 'PRICE_CHANGED' && priceChange(event.reason);
            if (change) changes.set(change.direction, change);
        }
    }
    return [...changes.values()].sort((a, b) =>
        (a.direction ?? '').localeCompare(b.direction ?? ''),
    );
}

export function readBookingIssue(
    order?: CheckoutOrder,
    unavailable?: OrderComponentType,
    events: readonly ComponentEvent[] = [],
): BookingIssue | undefined {
    if (unavailable) return { service: unavailable.toLowerCase() as BookingService };
    if (order?.status !== 'ACTION_REQUIRED' || !order.actionRequiredFor) return;
    const componentId = order.actionRequiredComponentId;
    const component = order.components.find(({ id }) => id === componentId);
    if (!componentId || !component) return;

    const service = order.actionRequiredFor.toLowerCase() as BookingService;
    const reason = order.failureReason ?? '';
    const change = priceChange(reason);
    if (change) {
        const changes = priceChanges(change, events);
        const previousTotal = order.components.reduce(
            (total, item) =>
                item === component || ['RESERVED', 'CONFIRMED'].includes(item.status)
                    ? total + (item.price ?? 0)
                    : total,
            0,
        );
        return {
            service,
            price: {
                changes,
                approval: {
                    componentId,
                    type: component.type,
                    reason,
                    total:
                        previousTotal +
                        changes.reduce((sum, item) => sum + item.newPrice - item.oldPrice, 0),
                    componentPrice:
                        (component.price ?? 0) +
                        changes.reduce((sum, item) => sum + item.newPrice - item.oldPrice, 0),
                    itemPrices: component.items?.map(({ direction, offerId, price }) => ({
                        direction,
                        offerId,
                        price:
                            changes.find((item) => item.direction === direction)?.newPrice ??
                            price ??
                            0,
                    })),
                },
            },
        };
    }

    if (/^Supplier returned status (?:404|409)$/.test(reason)) return { service };
}

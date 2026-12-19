import { z } from 'zod';

import { fetchOrchestrator } from '../../../shared/auth/auth-api';

const componentType = z.enum(['FLIGHT', 'HOTEL', 'INSURANCE', 'TRANSFER']);
export type OrderComponentType = z.infer<typeof componentType>;

const componentItemSchema = z.object({
    id: z.number().int().positive().nullish(),
    direction: z.string(),
    offerId: z.string().min(1),
    passengers: z.number().int().positive(),
    price: z.number().nonnegative().nullish(),
});

const orderSchema = z.object({
    id: z.number().int().positive(),
    status: z.string(),
    totalPrice: z.number().nonnegative(),
    currency: z.literal('RUB'),
    failureReason: z.string().nullish(),
    actionRequiredFor: componentType.nullish(),
    actionRequiredComponentId: z.number().int().positive().nullish(),
    title: z.string().nullish(),
    destination: z.string().nullish(),
    dateFrom: z.string().nullish(),
    dateTo: z.string().nullish(),
    components: z.array(
        z.object({
            id: z.number().int().positive().optional(),
            type: componentType,
            status: z.string(),
            price: z.number().nonnegative().optional(),
            offer: z.unknown(),
            offerId: z.string().nullish(),
            deadlineAt: z.string().nullish(),
            items: z.array(componentItemSchema).nullish(),
        }),
    ),
});

export type CheckoutOrder = z.infer<typeof orderSchema>;

export interface CheckoutOffer {
    type: OrderComponentType;
    offerId: string;
    offer?: object;
    items?: readonly { direction: string; offerId: string; passengers: number }[];
}

export interface CheckoutPriceApproval {
    componentId: number;
    type: OrderComponentType;
    reason: string;
    total: number;
    componentPrice: number;
    itemPrices?: readonly { direction: string; offerId: string; price: number }[];
}

export function matchesCheckoutOffer(
    component: CheckoutOrder['components'][number],
    offer: CheckoutOffer,
): boolean {
    if (component.type !== offer.type) return false;
    if (!offer.items) return component.offerId === offer.offerId;
    return (
        component.items?.length === offer.items.length &&
        component.items.every((item, index) => {
            const selected = offer.items?.[index];
            return (
                item.offerId === selected?.offerId &&
                item.direction === selected.direction &&
                item.passengers === selected.passengers
            );
        })
    );
}

const jsonHeaders = { Accept: 'application/json', 'Content-Type': 'application/json' };

export class OrderError extends Error {
    readonly code?: string;
    readonly status: number;
    readonly componentType?: OrderComponentType;

    constructor(
        status: number,
        message: string,
        code?: string,
        componentType?: OrderComponentType,
    ) {
        super(message);
        this.status = status;
        this.code = code;
        this.componentType = componentType;
    }
}

const errorSchema = z.object({
    code: z.string().optional(),
    message: z.string().optional(),
});

function readError(response: Response, body: unknown): OrderError {
    const { data } = errorSchema.safeParse(body);
    const code = data?.code;
    const messages: Record<string, string> = {
        OFFER_UNAVAILABLE: 'Предложение больше не доступно. Выберите другой вариант.',
        INVALID_STATUS_TRANSITION: 'Заказ нельзя изменить в текущем состоянии.',
        CONCURRENT_MODIFICATION: 'Заказ изменился параллельно. Повторите попытку.',
        SUPPLIER_UNAVAILABLE: 'Поставщик временно недоступен. Повторите попытку позже.',
    };
    return new OrderError(
        response.status,
        code && messages[code]
            ? messages[code]
            : (data?.message ?? `Заказ недоступен (HTTP ${response.status})`),
        code,
    );
}

async function readOrder(response: Response): Promise<CheckoutOrder> {
    if (!response.ok) {
        const body: unknown = await response.json().catch(() => undefined);
        throw readError(response, body);
    }
    return orderSchema.parse(await response.json());
}

export interface TripMetadata {
    title?: string;
    destination?: string;
    dateFrom?: string;
    dateTo?: string;
}

export async function resolveOrderDraft(
    userId: string,
    checkoutKey: string,
    signal: AbortSignal,
    metadata?: TripMetadata,
): Promise<CheckoutOrder> {
    const ownerId = Number(userId);
    if (!Number.isSafeInteger(ownerId) || ownerId <= 0)
        throw new Error('Не удалось определить владельца заказа');

    const body: Record<string, unknown> = { userId: ownerId };
    if (metadata?.title) body.title = metadata.title;
    if (metadata?.destination) body.destination = metadata.destination;
    if (metadata?.dateFrom) body.dateFrom = metadata.dateFrom;
    if (metadata?.dateTo) body.dateTo = metadata.dateTo;

    return readOrder(
        await fetchOrchestrator('/orders', {
            method: 'POST',
            headers: { ...jsonHeaders, 'Idempotency-Key': checkoutKey },
            body: JSON.stringify(body),
            signal,
        }),
    );
}

export async function readCheckoutOrder(id: number, signal: AbortSignal): Promise<CheckoutOrder> {
    return readOrder(await fetchOrchestrator(`/orders/${id}`, { signal }));
}

export async function cancelOrder(id: number, signal: AbortSignal): Promise<CheckoutOrder> {
    return readOrder(
        await fetchOrchestrator(`/orders/${id}/cancel`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ reason: 'Пользователь отменил поездку' }),
            signal,
        }),
    );
}

export async function confirmCheckoutOrder(
    id: number,
    offers: readonly CheckoutOffer[],
    signal: AbortSignal,
    onUpdate: (order: CheckoutOrder) => void,
    approval?: CheckoutPriceApproval,
): Promise<CheckoutOrder> {
    let order = await readCheckoutOrder(id, signal);
    onUpdate(order);
    if (order.status !== 'DRAFT' && order.status !== 'ACTION_REQUIRED') return order;

    // A replacement may be selected before the background cancellation releases the old reservation.
    const waitingForRelease = (current: CheckoutOrder): boolean =>
        ['DRAFT', 'ACTION_REQUIRED'].includes(current.status) &&
        current.components.some(
            (component) =>
                (offers.some(({ type }) => type === component.type) &&
                    ['RESERVING', 'UNKNOWN'].includes(component.status)) ||
                (component.id === current.actionRequiredComponentId &&
                    component.status === 'COMPENSATING'),
        );
    const deadline = Date.now() + 12_000;
    while (waitingForRelease(order) && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        signal.throwIfAborted();
        order = await readCheckoutOrder(id, signal);
        onUpdate(order);
    }
    if (order.status !== 'DRAFT' && order.status !== 'ACTION_REQUIRED') return order;
    if (approval) {
        const component = order.components.find(({ id }) => id === approval.componentId);
        if (
            order.actionRequiredComponentId !== approval.componentId ||
            order.failureReason !== approval.reason ||
            !component ||
            !offers.some((offer) => matchesCheckoutOffer(component, offer))
        ) {
            throw new OrderError(409, 'Данные заказа снова изменились', 'PRICE_APPROVAL_STALE');
        }
    }

    if (order.components.some((component) => !offers.some(({ type }) => type === component.type))) {
        throw new Error(
            'В черновике уже есть услуги, которых нет в текущем выборе. Верните их в заказ или начните новый заказ.',
        );
    }

    for (const selection of offers) {
        const { type, offerId, offer, items } = selection;
        const existing = order.components.find((component) => component.type === type);
        const matches = existing && matchesCheckoutOffer(existing, selection);
        if (existing?.status === 'CONFIRMED') {
            if (!matches) throw new Error('Подтверждённую услугу нельзя заменить в этом заказе.');
            continue;
        }
        if (existing && ['RESERVING', 'UNKNOWN', 'COMPENSATING'].includes(existing.status)) {
            throw new OrderError(
                409,
                'Поставщик ещё обрабатывает услугу',
                'BOOKING_PROCESSING',
                type,
            );
        }
        if (
            existing?.status === 'RESERVED' &&
            matches &&
            (!existing.deadlineAt || Date.parse(existing.deadlineAt) > Date.now())
        )
            continue;

        const body: Record<string, unknown> = { offerId, offer };
        if (items) body.items = items;
        try {
            order = await readOrder(
                await fetchOrchestrator(`/orders/${id}/components/${type}`, {
                    method: 'PUT',
                    headers: jsonHeaders,
                    body: JSON.stringify(body),
                    signal,
                }),
            );
        } catch (reason) {
            if (
                reason instanceof OrderError &&
                (reason.code === 'OFFER_UNAVAILABLE' || reason.code === 'SUPPLIER_UNAVAILABLE')
            )
                throw new OrderError(reason.status, reason.message, reason.code, type);
            throw reason;
        }
        onUpdate(order);
    }

    if (approval) {
        const component = order.components.find(({ type }) => type === approval.type);
        const priceTooHigh =
            !component ||
            component.price === undefined ||
            component.price > approval.componentPrice ||
            order.totalPrice > approval.total;
        const approvedItems = approval.itemPrices;
        const itemsTooHigh =
            approvedItems &&
            (component?.items?.length !== approvedItems.length ||
                component.items.some(({ direction, offerId, price }) => {
                    const limit = approvedItems.find(
                        (item) => item.direction === direction && item.offerId === offerId,
                    );
                    return !limit || price == null || price > limit.price;
                }));
        if (priceTooHigh || itemsTooHigh)
            throw new OrderError(
                409,
                'Цена при повторном бронировании выше согласованной',
                'PRICE_APPROVAL_EXCEEDED',
            );
    }

    const response = await fetchOrchestrator(`/orders/${id}/submit`, {
        method: 'POST',
        signal,
    });
    if (!response.ok) return readOrder(response);

    const body: unknown = await response.json().catch(() => undefined);
    const submitSchema = z.object({ order: orderSchema });
    const parsed = submitSchema.safeParse(body);
    if (parsed.success) return parsed.data.order;
    return readCheckoutOrder(id, signal);
}

import { fetchOrchestrator } from '../../../shared/auth/auth-api';
import { mockAuthEnabled } from '../../../shared/auth/auth-store';

export interface OrderSummary {
    id: number | string;
    status: string;
    title?: string;
    destination?: string;
    country?: string;
    dateFrom?: string;
    dateTo?: string;
}

const pageSize = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string | undefined {
    return typeof value === 'string' ? value.trim() || undefined : undefined;
}

function findOffer(components: unknown, type: string): Record<string, unknown> | undefined {
    if (!Array.isArray(components)) return;

    const component: unknown = components.find(
        (item: unknown) => isRecord(item) && item.type === type && isRecord(item.offer),
    );
    if (isRecord(component) && isRecord(component.offer)) return component.offer;
}

export function parseOrderSummary(value: unknown): OrderSummary {
    if (!isRecord(value)) throw new Error('Invalid order in the orders response');

    const { id, status } = value;
    if (
        !(
            (typeof id === 'number' && Number.isSafeInteger(id)) ||
            (typeof id === 'string' && id.trim())
        ) ||
        typeof status !== 'string'
    ) {
        throw new Error('Invalid order ID or status in the orders response');
    }

    const flight = findOffer(value.components, 'FLIGHT');
    const hotel = findOffer(value.components, 'HOTEL');

    return {
        id,
        status,
        title: readText(value.title),
        destination: readText(value.destination) ?? readText(hotel?.city) ?? readText(flight?.to),
        country: readText(value.country),
        dateFrom: readText(value.dateFrom) ?? readText(flight?.departure),
        dateTo: readText(value.dateTo),
    };
}

interface OrdersPage {
    orders: OrderSummary[];
    totalPages: number;
}

function parseOrdersPage(value: unknown): OrdersPage {
    if (!isRecord(value) || !Array.isArray(value.content)) {
        throw new Error('Invalid orders page in the API response');
    }

    const pagination = isRecord(value.page) ? value.page : value;
    const totalPages = pagination.totalPages;
    if (typeof totalPages !== 'number' || !Number.isSafeInteger(totalPages) || totalPages < 0) {
        throw new Error('Invalid pagination in the orders response');
    }

    return { orders: value.content.map(parseOrderSummary), totalPages };
}

export async function getUserOrders(userId: string, signal: AbortSignal): Promise<OrderSummary[]> {
    const orders = new Map<number | string, OrderSummary>();
    let totalPages = 1;

    for (let page = 0; page < totalPages; page += 1) {
        const query = new URLSearchParams({ page: String(page), size: String(pageSize) });
        if (mockAuthEnabled) query.set('userId', userId);
        const response = await fetchOrchestrator(`/orders?${query}`, {
            headers: { Accept: 'application/json' },
            signal,
        });

        if (!response.ok) throw new Error(`GET /orders failed with HTTP ${response.status}`);

        const result = parseOrdersPage(await response.json());
        totalPages = result.totalPages;
        for (const order of result.orders) orders.set(order.id, order);
    }

    return [...orders.values()];
}

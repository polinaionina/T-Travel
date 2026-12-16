import type { OrderSummary } from '../../../entities/order';

export interface TripCardData {
    id: OrderSummary['id'];
    title: string;
    destination: string;
    dates: string;
    status: string;
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
});

const statusNames = new Map([
    ['DRAFT', 'Черновик'],
    ['SUBMITTED', 'Отправлена на подтверждение'],
    ['CONFIRMING', 'Подтверждается'],
    ['CONFIRMED', 'Подтверждена'],
    ['ACTION_REQUIRED', 'Требуется действие'],
    ['PAYMENT_PENDING', 'Ожидает оплаты'],
    ['PAYMENT_FAILED', 'Оплата не прошла'],
    ['COMPENSATING', 'Отменяется'],
    ['CANCELLING', 'Отменяется'],
    ['CANCELLED', 'Отменена'],
    ['COMPENSATION_FAILED', 'Требуется помощь'],
    ['NEEDS_HELP', 'Требуется помощь'],
]);

function parseDate(value: string | undefined): Date | undefined {
    if (!value) return;
    const date = new Date(value);
    if (Number.isFinite(date.getTime())) return date;
}

function formatDates(start: Date | undefined, end: Date | undefined): string {
    const knownDate = start ?? end;
    if (!knownDate) return 'Даты не указаны';

    const formatted =
        start && end ? dateFormatter.formatRange(start, end) : dateFormatter.format(knownDate);
    return formatted.replace(/\sг\./gu, '');
}

export function orderStatusLabel(status: string): string {
    return statusNames.get(status) ?? 'Статус уточняется';
}

export function tripDatesLabel(order: OrderSummary): string {
    const start = parseDate(order.dateFrom);
    const end = parseDate(order.dateTo);
    return formatDates(start, start && end && end < start ? undefined : end);
}

export function groupTrips(
    orders: OrderSummary[],
    now = new Date(),
): { upcoming: TripCardData[]; past: TripCardData[] } {
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const upcoming: Array<{ date: number; card: TripCardData }> = [];
    const past: typeof upcoming = [];

    for (const order of orders) {
        const start = parseDate(order.dateFrom);
        const reportedEnd = parseDate(order.dateTo);
        const end = start && reportedEnd && reportedEnd < start ? undefined : reportedEnd;
        const lastDate = end ?? start;
        const isPast = lastDate !== undefined && lastDate.getTime() < today;
        const card = {
            id: order.id,
            title: order.title ?? `Поездка №${order.id}`,
            destination: [order.destination, order.country].filter(Boolean).join(', '),
            dates: formatDates(start, end),
            status:
                isPast && end && order.status === 'CONFIRMED'
                    ? 'Завершена'
                    : orderStatusLabel(order.status),
        };

        if (isPast) {
            past.push({ date: lastDate.getTime(), card });
        } else {
            upcoming.push({ date: (start ?? end)?.getTime() ?? Number.MAX_SAFE_INTEGER, card });
        }
    }

    return {
        upcoming: upcoming.sort((a, b) => a.date - b.date).map(({ card }) => card),
        past: past.sort((a, b) => b.date - a.date).map(({ card }) => card),
    };
}

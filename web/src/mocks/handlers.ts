import { delay } from 'msw';
import { http, HttpResponse } from 'msw/http';

import { getDemoHotelOffers } from './hotel-offers';

const demoUser = {
    id: '8',
    fullName: 'Анна Кузнецова',
    email: 'new-traveler@example.test',
    password: 'demo1234',
};

function dateOffset(days: number): string {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

const demoOrders = [
    {
        id: 101,
        title: 'Выходные в Стамбуле',
        destination: 'Стамбул',
        country: 'Турция',
        dateFrom: dateOffset(16),
        dateTo: dateOffset(19),
        status: 'CONFIRMED',
    },
    {
        id: 102,
        title: 'Зимние каникулы в Альпах',
        destination: 'Альпы',
        country: 'Швейцария',
        dateFrom: dateOffset(37),
        dateTo: dateOffset(43),
        status: 'CONFIRMED',
    },
    {
        id: 103,
        title: 'Отдых на Санторини',
        destination: 'Санторини',
        country: 'Греция',
        dateFrom: dateOffset(-181),
        dateTo: dateOffset(-174),
        status: 'CONFIRMED',
    },
];

const bookingDelay = new Map([
    ['flight', 1100],
    ['hotel', 1600],
    ['transfer', 900],
    ['insurance', 700],
]);

export const handlers = [
    http.post('/demo/bookings/:service', async ({ params, request }) => {
        const duration =
            typeof params.service === 'string' ? bookingDelay.get(params.service) : undefined;
        if (duration === undefined) return new HttpResponse(null, { status: 404 });

        await delay(duration);
        if (params.service === 'hotel') {
            const booking: unknown = await request.json().catch(() => null);
            if (
                !booking ||
                typeof booking !== 'object' ||
                !('offerId' in booking) ||
                typeof booking.offerId !== 'string'
            ) {
                return HttpResponse.json({ code: 'OFFER_REQUIRED' }, { status: 400 });
            }
            if (booking.offerId === 'central') {
                return HttpResponse.json({ code: 'HOTEL_UNAVAILABLE' }, { status: 409 });
            }
        }
        return new HttpResponse(null, { status: 204 });
    }),
    http.get('/offers', ({ request }) => {
        const { searchParams } = new URL(request.url);
        if (searchParams.get('type') !== 'HOTEL') return;

        const city = searchParams.get('city')?.trim();
        if (!city) return HttpResponse.json({ code: 'VALIDATION_ERROR' }, { status: 400 });

        return HttpResponse.json(getDemoHotelOffers(city));
    }),
    http.post('/auth/login', async ({ request }) => {
        const credentials: unknown = await request.json().catch(() => null);

        if (
            !credentials ||
            typeof credentials !== 'object' ||
            !('email' in credentials) ||
            typeof credentials.email !== 'string' ||
            credentials.email.trim().toLowerCase() !== demoUser.email ||
            !('password' in credentials) ||
            credentials.password !== demoUser.password
        ) {
            return HttpResponse.json({ code: 'INVALID_CREDENTIALS' }, { status: 401 });
        }

        return HttpResponse.json({ userId: demoUser.id, fullName: demoUser.fullName });
    }),
    http.get('/orders', ({ request }) => {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId')?.trim();
        const page = Number(searchParams.get('page') ?? '0');
        const size = Number(searchParams.get('size') ?? '50');

        if (
            !userId ||
            !Number.isSafeInteger(page) ||
            page < 0 ||
            !Number.isSafeInteger(size) ||
            size < 1
        ) {
            return HttpResponse.json(
                { code: 'VALIDATION_ERROR', message: 'Invalid orders query' },
                { status: 400 },
            );
        }

        const orders = userId === demoUser.id ? [] : demoOrders;
        const content = orders.slice(page * size, (page + 1) * size);
        return HttpResponse.json({ content, totalPages: Math.ceil(orders.length / size) });
    }),
    http.get('/orders/:orderId', ({ params }) => {
        const order = demoOrders.find(({ id }) => String(id) === params.orderId);
        if (!order) {
            return HttpResponse.json({ message: 'Поездка не найдена' }, { status: 404 });
        }

        return HttpResponse.json({
            ...order,
            currency: 'RUB',
            totalPrice: 3_900_000,
            components: [
                { id: 1, type: 'FLIGHT', price: 2_500_000, status: 'CONFIRMED' },
                { id: 2, type: 'HOTEL', price: 1_400_000, status: 'CONFIRMED' },
            ],
        });
    }),
    http.get('/notifications', () => HttpResponse.json([])),
];

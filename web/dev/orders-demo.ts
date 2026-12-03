import type { Plugin } from 'vite';

function dateOffset(days: number): string {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

export function ordersDemo(): Plugin {
    const orders = [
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

    return {
        name: 'orders-demo',
        configureServer(server): void {
            server.config.logger.info(
                'GET /orders uses demo data. Set ORCHESTRATOR_URL to use the API.',
            );
            server.middlewares.use((request, response, next) => {
                const url = new URL(request.url ?? '/', 'http://localhost');
                if (request.method !== 'GET' || url.pathname !== '/orders') {
                    next();
                    return;
                }

                response.setHeader('content-type', 'application/json; charset=utf-8');
                const page = Number(url.searchParams.get('page') ?? '0');
                const size = Number(url.searchParams.get('size') ?? '50');
                if (
                    !url.searchParams.get('userId')?.trim() ||
                    !Number.isSafeInteger(page) ||
                    page < 0 ||
                    !Number.isSafeInteger(size) ||
                    size < 1
                ) {
                    response.statusCode = 400;
                    response.end(
                        JSON.stringify({
                            code: 'VALIDATION_ERROR',
                            message: 'Invalid orders query',
                        }),
                    );
                    return;
                }

                const content = orders.slice(page * size, (page + 1) * size);
                response.end(
                    JSON.stringify({ content, totalPages: Math.ceil(orders.length / size) }),
                );
            });
        },
    };
}

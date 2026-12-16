import { z } from 'zod';

const citySchema = z.object({
    id: z.number().int().positive(),
    code: z.string().min(1),
    name: z.string().min(1),
    countryCode: z.string().min(1),
    timezone: z.string().min(1),
    airports: z.array(z.object({ code: z.string().min(1), name: z.string().min(1) })),
});

export type TripCity = z.infer<typeof citySchema>;

const cityLabels = new Map([
    ['Moscow', 'Москва'],
    ['Saint Petersburg', 'Санкт-Петербург'],
    ['Sochi', 'Сочи'],
    ['Kazan', 'Казань'],
    ['Kaliningrad', 'Калининград'],
    ['Yekaterinburg', 'Екатеринбург'],
    ['Istanbul', 'Стамбул'],
]);

export function cityLabel(city: TripCity): string {
    return cityLabels.get(city.name) ?? city.name;
}

export async function fetchCities(signal: AbortSignal): Promise<TripCity[]> {
    const response = await fetch('/cities', { headers: { Accept: 'application/json' }, signal });
    if (!response.ok) throw new Error(`GET /cities failed with HTTP ${response.status}`);

    return z.array(citySchema).parse(await response.json());
}

export const demoCities: TripCity[] = [
    {
        id: 1,
        code: 'MOW',
        name: 'Moscow',
        countryCode: 'RU',
        timezone: 'Europe/Moscow',
        airports: [
            { code: 'DME', name: 'Домодедово' },
            { code: 'VKO', name: 'Внуково' },
            { code: 'SVO', name: 'Шереметьево' },
        ],
    },
    {
        id: 7,
        code: 'IST',
        name: 'Istanbul',
        countryCode: 'TR',
        timezone: 'Europe/Istanbul',
        airports: [{ code: 'IST', name: 'Стамбул' }],
    },
    {
        id: 6,
        code: 'SVX',
        name: 'Yekaterinburg',
        countryCode: 'RU',
        timezone: 'Asia/Yekaterinburg',
        airports: [{ code: 'SVX', name: 'Кольцово' }],
    },
    {
        id: 3,
        code: 'AER',
        name: 'Sochi',
        countryCode: 'RU',
        timezone: 'Europe/Moscow',
        airports: [{ code: 'AER', name: 'Сочи' }],
    },
];

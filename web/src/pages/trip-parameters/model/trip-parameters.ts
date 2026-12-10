export const cities = {
    MOW: 'Москва',
    IST: 'Стамбул',
    SVX: 'Екатеринбург',
    AER: 'Сочи',
};

export const cabins = {
    economy: 'Эконом',
    comfort: 'Комфорт',
    business: 'Бизнес',
    first: 'Первый',
};

export type City = keyof typeof cities;
export const russianCities: ReadonlySet<City> = new Set(['MOW', 'SVX', 'AER']);
export type Cabin = keyof typeof cabins;
export type Passenger = 'adults' | 'children' | 'infants';
export type Passengers = Record<Passenger, number>;

export interface TripDates {
    kind: 'round-trip' | 'one-way';
    start: string;
    end: string;
}

export interface TripParameters {
    from: City | '';
    to: City | '';
    dates: TripDates;
    passengers: Passengers;
    cabin: Cabin;
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
});

export function isoDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function todayIso(): string {
    const now = new Date();
    return isoDate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function dateLabel({ start, end }: TripDates): string {
    if (!start) return 'дд.мм.гггг';
    const departure = dateFormatter.format(new Date(start));
    return end ? `${departure} – ${dateFormatter.format(new Date(end))}` : departure;
}

function readDate(value: string | null): string {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && isoDate(date) === value ? value : '';
}

function count(value: string | null, fallback: number): number {
    if (value === null) return fallback;
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 0 ? number : fallback;
}

export function readTripParameters(query: URLSearchParams): TripParameters {
    const from = query.get('from') as City;
    const to = query.get('to') as City;
    const cabin = query.get('cabin') as Cabin;
    const adults = Math.max(1, count(query.get('adults'), 2));
    const kind = query.get('kind') === 'one-way' ? 'one-way' : 'round-trip';
    const start = readDate(query.get('dateFrom'));
    const end = readDate(query.get('dateTo'));

    return {
        from: Object.hasOwn(cities, from) ? from : '',
        to: Object.hasOwn(cities, to) ? to : '',
        dates: { kind, start, end: kind === 'round-trip' && start && end >= start ? end : '' },
        passengers: {
            adults,
            children: count(query.get('children'), 0),
            infants: Math.min(adults, count(query.get('infants'), 0)),
        },
        cabin: Object.hasOwn(cabins, cabin) ? cabin : 'economy',
    };
}

export function tripParametersQuery(parameters: TripParameters): URLSearchParams {
    const { from, to, dates, passengers, cabin } = parameters;
    const query = new URLSearchParams({
        from,
        to,
        kind: dates.kind,
        dateFrom: dates.start,
        adults: String(passengers.adults),
        children: String(passengers.children),
        infants: String(passengers.infants),
        cabin,
    });
    if (dates.kind === 'round-trip' && dates.end) query.set('dateTo', dates.end);
    return query;
}

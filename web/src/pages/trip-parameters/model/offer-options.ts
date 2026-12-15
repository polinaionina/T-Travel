import type { FlightLeg, FlightOffer } from '../../../entities/flight-offer/flight-offer';
import aeroflot from '../assets/offers/aeroflot.png';
import pobeda from '../assets/offers/pobeda.png';
import ural from '../assets/offers/ural.png';
import { cities, isoDate } from './trip-parameters';
import type { City, TripParameters } from './trip-parameters';

export type PlannedTrip = TripParameters & { from: City; to: City };

export function isPlannedTrip(trip: TripParameters): trip is PlannedTrip {
    return Boolean(
        trip.from &&
        trip.to &&
        trip.from !== trip.to &&
        trip.dates.start &&
        (trip.dates.kind === 'one-way' || trip.dates.end),
    );
}

export function passengerCount({ passengers }: TripParameters): number {
    return passengers.adults + passengers.children + passengers.infants;
}

const shortDate = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
});
const flightDate = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
    timeZone: 'UTC',
});

export function tripDateLabel({ start, end }: TripParameters['dates']): string {
    const label = end
        ? shortDate.formatRange(new Date(start), new Date(end))
        : shortDate.format(new Date(start));
    return label.replace(/(\d) (?=\p{L})/gu, '$1\u00a0');
}

export function nightCount({ start, end }: TripParameters['dates']): number {
    return end ? Math.max(1, (Date.parse(end) - Date.parse(start)) / 86_400_000) : 1;
}

const plural = new Intl.PluralRules('ru');

const fullWeekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', timeZone: 'UTC' });
const passengerForms = {
    adults: ['взрослый', 'взрослых', 'взрослых'],
    children: ['ребёнок', 'ребёнка', 'детей'],
    infants: ['младенец', 'младенца', 'младенцев'],
} as const;

export function reviewTripLabel({ dates, passengers }: TripParameters): string {
    const formatDate = (iso: string): string => {
        const date = new Date(iso);
        return `${shortDate.format(date)}, ${fullWeekday.format(date)}`;
    };
    const dateLabel = dates.end
        ? `${formatDate(dates.start)} — ${formatDate(dates.end)}`
        : formatDate(dates.start);
    const travelers = (Object.keys(passengerForms) as (keyof typeof passengerForms)[])
        .filter((type) => passengers[type] > 0)
        .map((type) => {
            const count = passengers[type];
            const form = plural.select(count);
            const [one, few, many] = passengerForms[type];
            return `${count}\u00a0${form === 'one' ? one : form === 'few' ? few : many}`;
        });

    return [dateLabel, ...travelers].join(', ');
}

export function passengerLabel(passengers: number): string {
    const form = plural.select(passengers);
    const noun = form === 'one' ? 'пассажир' : form === 'few' ? 'пассажира' : 'пассажиров';
    return `${passengers}\u00a0${noun}`;
}

export function nightLabel(nights: number): string {
    const form = plural.select(nights);
    return `${nights} ${form === 'one' ? 'ночь' : form === 'few' ? 'ночи' : 'ночей'}`;
}

const moscowAirports = { DME: 'Домодедово', VKO: 'Внуково', SVO: 'Шереметьево' };

function flightLeg(
    from: City,
    to: City,
    moscowCode: keyof typeof moscowAirports,
    details: {
        departureTime: string;
        arrivalTime: string;
        durationMinutes: number;
        date: string;
        overnight?: boolean;
        baggage: boolean;
    },
): FlightLeg {
    const endpoint = (city: City, date: string, time: string): FlightLeg['departure'] => ({
        code: city === 'MOW' ? moscowCode : city,
        city: cities[city],
        airport: city === 'MOW' ? moscowAirports[moscowCode] : cities[city],
        date,
        time,
    });
    const arrivalDate = new Date(details.date);
    if (details.overnight) arrivalDate.setUTCDate(arrivalDate.getUTCDate() + 1);
    const { durationMinutes } = details;
    const departure = endpoint(from, details.date, details.departureTime);
    const arrival = endpoint(to, isoDate(arrivalDate), details.arrivalTime);

    return {
        departure,
        arrival,
        duration: `${Math.floor(durationMinutes / 60)}\u00a0ч\u00a0${durationMinutes % 60}\u00a0мин`,
        durationMinutes,
        dates: `${flightDate.format(new Date(details.date))} – ${flightDate.format(arrivalDate)}`,
        route: `${departure.airport} (${departure.code}) – ${arrival.airport} (${arrival.code})`,
        baggage: details.baggage,
    };
}

export function flightOffers(trip: PlannedTrip): FlightOffer[] {
    const { from, to, dates } = trip;
    const outbound = flightLeg(from, to, 'DME', {
        departureTime: '12:25',
        arrivalTime: '16:10',
        durationMinutes: 225,
        date: dates.start,
        baggage: dates.kind === 'round-trip',
    });
    const carrier = { name: 'Ural Airlines', logo: ural, flightNumber: 'U6 274' };

    if (dates.kind === 'one-way') {
        return [{ id: 'ural', price: 22_800, carriers: [carrier], legs: [outbound] }];
    }

    return [
        {
            id: 'ural-aeroflot',
            price: 48_600,
            carriers: [carrier, { name: 'Аэрофлот', logo: aeroflot, flightNumber: 'SU 2136' }],
            legs: [
                outbound,
                flightLeg(to, from, 'VKO', {
                    departureTime: '17:00',
                    arrivalTime: '21:45',
                    durationMinutes: 285,
                    date: dates.end,
                    baggage: true,
                }),
            ],
        },
        {
            id: 'ural-pobeda',
            price: 52_100,
            carriers: [carrier, { name: 'Победа', logo: pobeda }],
            legs: [
                outbound,
                flightLeg(to, from, 'SVO', {
                    departureTime: '20:00',
                    arrivalTime: '00:45',
                    durationMinutes: 285,
                    date: dates.end,
                    overnight: true,
                    baggage: true,
                }),
            ],
        },
    ];
}

interface DemoTransferOffer {
    id: string;
    title: string;
    rating: string;
    reviews: string;
    price: number;
    description: string;
    seats: number;
    returnPrice: number;
    durationMinutes: number;
    shuttle?: boolean;
    legs?: undefined;
}

export interface TransferLeg {
    departure: string;
    arrival?: string;
    durationMinutes?: number;
    from: string;
    to: string;
    price: number;
    luggage?: string;
}

interface LiveTransferOffer {
    id: string;
    title: string;
    seats: number;
    legs: TransferLeg[];
    shuttle?: undefined;
    rating: string;
    reviews: string;
}

export type TransferOffer = DemoTransferOffer | LiveTransferOffer;

export const transfers: DemoTransferOffer[] = [
    {
        id: 'comfort',
        title: 'Комфортное авто',
        rating: '9,1',
        reviews: '13 оценок',
        price: 3_500,
        returnPrice: 3_200,
        durationMinutes: 45,
        description: 'Личный автомобиль с водителем для комфортной поездки',
        seats: 3,
    },
    {
        id: 'minivan',
        title: 'Минивэн',
        rating: '8,1',
        reviews: '17 оценок',
        price: 4_300,
        returnPrice: 3_900,
        durationMinutes: 45,
        description: 'Просторный минивэн для вашей компании',
        seats: 6,
    },
    {
        id: 'shuttle',
        title: 'Шаттл',
        rating: '9,7',
        reviews: '28 оценок',
        price: 750,
        returnPrice: 650,
        durationMinutes: 60,
        description: 'Общий шаттл для комфортной поездки',
        seats: 0,
        shuttle: true,
    },
];

export function transferPrice(
    transfer: TransferOffer,
    passengers: number,
    roundTrip: boolean,
): number {
    if (transfer.legs) return transfer.legs.reduce((total, leg) => total + leg.price, 0);

    const fare = transfer.price + (roundTrip ? transfer.returnPrice : 0);
    return fare * (transfer.shuttle ? passengers : 1);
}

export function transferSchedule(
    transfer: TransferOffer,
    passengers: number,
    flight: FlightOffer,
): TransferLeg[] {
    if (transfer.legs) return transfer.legs;

    const { durationMinutes } = transfer;
    const quantity = transfer.shuttle ? passengers : 1;
    const minute = 60_000;

    return flight.legs.map((leg, index) => {
        const returnLeg = index > 0;
        const endpoint = returnLeg ? leg.departure : leg.arrival;
        const flightTime = Date.parse(`${endpoint.date}T${endpoint.time}:00Z`);
        const offset = returnLeg ? -(120 + durationMinutes) : 40;
        const departure = flightTime + offset * minute;

        return {
            departure: new Date(departure).toISOString().slice(0, 16),
            arrival: new Date(departure + durationMinutes * minute).toISOString().slice(0, 16),
            durationMinutes,
            from: returnLeg ? 'Отель' : 'Аэропорт',
            to: returnLeg ? 'Аэропорт' : 'Отель',
            price: (returnLeg ? transfer.returnPrice : transfer.price) * quantity,
        };
    });
}

export const insuranceAmounts = ['35 000 €', '50 000 €', '100 000 €'];
export const insuranceActivities = ['Спокойный отдых', 'Активный отдых'];

export const insuranceOptions = [
    {
        id: 'accident',
        title: 'Несчастный случай',
        description:
            'Компенсация при тяжком вреде здоровью или жизни в результате несчастного случая во время поездки',
        price: 122,
    },
    {
        id: 'alcohol',
        title: 'Алкогольное опьянение',
        description: 'Медицинские расходы, если травма получена в состоянии алкогольного опьянения',
        price: 165,
    },
    {
        id: 'documents',
        title: 'Утеря документов',
        description: 'Расходы на восстановление документов, потерянных в поездке',
        price: 341,
    },
    {
        id: 'legal',
        title: 'Юридическая помощь',
        description: 'Расходы на консультацию юриста во время поездки',
        price: 341,
    },
];

import aeroflot from '../assets/offers/aeroflot.png';
import central from '../assets/offers/central.png';
import comfort from '../assets/offers/comfort.png';
import milport from '../assets/offers/milport.png';
import minivan from '../assets/offers/minivan.png';
import pobeda from '../assets/offers/pobeda.png';
import shuttle from '../assets/offers/shuttle.png';
import ural from '../assets/offers/ural.png';
import zoom from '../assets/offers/zoom.png';
import { cities } from './trip-parameters';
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

const money = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
});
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

export function priceLabel(price: number): string {
    return money.format(price);
}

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

export function passengerLabel(passengers: number): string {
    const form = plural.select(passengers);
    const noun = form === 'one' ? 'пассажир' : form === 'few' ? 'пассажира' : 'пассажиров';
    return `${passengers}\u00a0${noun}`;
}

export function nightLabel(nights: number): string {
    const form = plural.select(nights);
    return `${nights} ${form === 'one' ? 'ночь' : form === 'few' ? 'ночи' : 'ночей'}`;
}

export interface FlightLeg {
    time: string;
    duration: string;
    dates: string;
    route: string;
    baggage: boolean;
}

export interface FlightOffer {
    id: string;
    price: number;
    carriers: Array<{ name: string; logo: string }>;
    legs: FlightLeg[];
}

function airport(city: City, moscowAirport: string): string {
    return city === 'MOW' ? moscowAirport : `${cities[city]} (${city})`;
}

function legDates(date: string, overnight = false): string {
    const departure = new Date(date);
    const arrival = new Date(departure);
    if (overnight) arrival.setUTCDate(arrival.getUTCDate() + 1);
    return `${flightDate.format(departure)} – ${flightDate.format(arrival)}`;
}

export function flightOffers(trip: PlannedTrip): FlightOffer[] {
    const { from, to, dates } = trip;
    const outbound = {
        time: '12:25–16:10',
        duration: '3\u00a0ч\u00a045\u00a0мин',
        dates: legDates(dates.start),
        route: `${airport(from, 'Домодедово (DME)')} – ${airport(to, 'Домодедово (DME)')}`,
        baggage: dates.kind === 'round-trip',
    };
    const carrier = { name: 'Ural Airlines', logo: ural };

    if (dates.kind === 'one-way') {
        return [{ id: 'ural', price: 22_800, carriers: [carrier], legs: [outbound] }];
    }

    return [
        {
            id: 'ural-aeroflot',
            price: 48_600,
            carriers: [carrier, { name: 'Аэрофлот', logo: aeroflot }],
            legs: [
                outbound,
                {
                    time: '17:00–21:45',
                    duration: '4\u00a0ч\u00a045\u00a0мин',
                    dates: legDates(dates.end),
                    route: `${airport(to, 'Внуково (VKO)')} – ${airport(from, 'Внуково (VKO)')}`,
                    baggage: true,
                },
            ],
        },
        {
            id: 'ural-pobeda',
            price: 52_100,
            carriers: [carrier, { name: 'Победа', logo: pobeda }],
            legs: [
                outbound,
                {
                    time: '20:00–00:45',
                    duration: '4\u00a0ч\u00a045\u00a0мин',
                    dates: legDates(dates.end, true),
                    route: `${airport(to, 'Шереметьево (SVO)')} – ${airport(from, 'Шереметьево (SVO)')}`,
                    baggage: true,
                },
            ],
        },
    ];
}

interface RatedOffer {
    id: string;
    title: string;
    image: string;
    rating: string;
    reviews: string;
    price: number;
}

export interface HotelOffer extends RatedOffer {
    distance: string;
    stars: number;
}

export const hotels: HotelOffer[] = [
    {
        id: 'central',
        title: 'Istanbul Central Hotel',
        image: central,
        rating: '8,7',
        reviews: '758 оценок',
        price: 42_500,
        distance: '320 м',
        stars: 4,
    },
    {
        id: 'milport',
        title: 'Milport Hotel Levent',
        image: milport,
        rating: '7,8',
        reviews: '333 оценки',
        price: 31_000,
        distance: '7,3 км',
        stars: 3,
    },
    {
        id: 'zoom',
        title: 'Zoom Hotel',
        image: zoom,
        rating: '8,2',
        reviews: '946 оценок',
        price: 22_800,
        distance: '1,1 км',
        stars: 3,
    },
];

export interface TransferOffer extends RatedOffer {
    description: string;
    seats: number;
    shuttle?: boolean;
}

export const transfers: TransferOffer[] = [
    {
        id: 'comfort',
        title: 'Комфортное авто',
        image: comfort,
        rating: '9,1',
        reviews: '13 оценок',
        price: 3_500,
        description: 'Личный автомобиль с водителем для комфортной поездки',
        seats: 3,
    },
    {
        id: 'minivan',
        title: 'Минивэн',
        image: minivan,
        rating: '8,1',
        reviews: '17 оценок',
        price: 4_300,
        description: 'Просторный минивэн для вашей компании',
        seats: 6,
    },
    {
        id: 'shuttle',
        title: 'Шаттл',
        image: shuttle,
        rating: '9,7',
        reviews: '28 оценок',
        price: 750,
        description: 'Общий шаттл для комфортной поездки',
        seats: 0,
        shuttle: true,
    },
];

export function transferPrice(transfer: TransferOffer, passengers: number): number {
    return transfer.price * (transfer.shuttle ? passengers : 1);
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

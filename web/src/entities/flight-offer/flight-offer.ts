export interface FlightEndpoint {
    code: string;
    time: string;
    date: string;
    city: string;
    airport: string;
}

export interface FlightLeg {
    departure: FlightEndpoint;
    arrival: FlightEndpoint;
    duration: string;
    durationMinutes: number;
    dates: string;
    route: string;
    baggage: boolean;
    fare?: {
        offerId: string;
        price: number;
        baggage?: string;
        handLuggage?: string;
        refundConditions?: string;
    };
}

export interface FlightOffer {
    id: string;
    price: number;
    carriers: Array<{ name: string; logo?: string; flightNumber?: string }>;
    legs: FlightLeg[];
}

function localizeWeight(value: string): string {
    return value.replace(/(\d)\s*kg\b/gi, '$1\u00a0кг');
}

export function flightBaggageLabel(leg: FlightLeg): string {
    if (!leg.fare) return leg.baggage ? 'Багаж 20 кг × 1' : 'Багаж платный';

    const { baggage, handLuggage } = leg.fare;
    return [
        baggage && `Багаж: ${localizeWeight(baggage)}`,
        handLuggage && `Ручная кладь: ${localizeWeight(handLuggage)}`,
    ]
        .filter(Boolean)
        .join(' · ');
}

import type { FlightOffer } from '../../../entities/flight-offer/flight-offer';

export interface ReviewFlight extends Pick<FlightOffer, 'price' | 'carriers' | 'legs'> {
    travelers: number;
    cabin: string;
}

export interface ReviewHotel {
    title: string;
    city: string;
    stars?: number;
    room?: string;
    nights: string;
    price: number;
}

export interface ReviewTransfer {
    title: string;
    legs: readonly {
        departure: string;
        arrival?: string;
        durationMinutes?: number;
        from: string;
        to: string;
        luggage?: string;
        price: number;
    }[];
    seats: number;
    shuttle?: boolean;
    demo?: boolean;
}

export interface ReviewInsurance {
    price: number;
    activity: string;
    coverage: string;
    basePrice: number;
    options: readonly { id: string; title: string; price: number }[];
}

export interface ReviewServices {
    flight: ReviewFlight;
    hotel: ReviewHotel;
    transfer?: ReviewTransfer;
    insurance?: ReviewInsurance;
    bookingStatuses?: BookingStatuses;
}

export type BookingService = 'flight' | 'hotel' | 'transfer' | 'insurance';
export type BookingStatus = 'confirmed' | 'booking' | 'unconfirmed';
export type BookingStatuses = Partial<Record<BookingService, BookingStatus>>;

export interface ReviewBooking {
    id: string;
    offers: Partial<Record<BookingService, string>>;
    hotelOfferId?: string;
    editPaths: Record<BookingService, string>;
    previousKey: string;
}

import type { FlightOffer } from '../../../entities/flight-offer/flight-offer';
import type { HotelOffer } from '../../../entities/hotel-offer';
import type { CheckoutOffer } from '../../../entities/order';

export interface ReviewFlight extends Pick<FlightOffer, 'price' | 'carriers' | 'legs'> {
    travelers: number;
    cabin: string;
}

export interface ReviewHotel extends Pick<
    HotelOffer,
    'title' | 'city' | 'price' | 'address' | 'amenities' | 'cancellation'
> {
    nights: string;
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
    title: string;
    coverage: string;
    activity?: string;
    basePrice?: number;
    options?: readonly { id: string; title: string; price?: number }[];
}

export interface ReviewServices {
    flight: ReviewFlight;
    hotel: ReviewHotel;
    transfer?: ReviewTransfer;
    insurance?: ReviewInsurance;
    bookingStatuses?: BookingStatuses;
}

export type BookingService = 'flight' | 'hotel' | 'transfer' | 'insurance';
export type BookingStatus = 'confirmed' | 'booking' | 'unconfirmed' | 'reserved' | 'not-started';
export type BookingStatuses = Partial<Record<BookingService, BookingStatus>>;

export interface ReviewBooking {
    id: string;
    offers: Partial<Record<BookingService, string>>;
    hotelOfferId?: string;
    editPaths: Record<BookingService, string>;
    previousKey: string;
    checkout?: {
        key: string;
        userId: string;
        offers: readonly CheckoutOffer[];
        blocked?: string;
        title?: string;
        destination?: string;
        dateFrom?: string;
        dateTo?: string;
    };
}

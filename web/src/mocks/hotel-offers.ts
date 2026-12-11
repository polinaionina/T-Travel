import type { HotelOffer } from '../entities/hotel-offer';
import central from './assets/hotels/central.png';
import milport from './assets/hotels/milport.png';
import zoom from './assets/hotels/zoom.png';

const istanbulOffers: readonly HotelOffer[] = [
    {
        id: 'central',
        title: 'Istanbul Central Hotel',
        image: central,
        city: 'Стамбул',
        rating: '8,7',
        reviews: '758 оценок',
        price: 42_500,
        distance: '320 м',
        stars: 4,
        room: 'Стандартный номер для двоих',
    },
    {
        id: 'milport',
        title: 'Milport Hotel Levent',
        image: milport,
        city: 'Стамбул',
        rating: '7,8',
        reviews: '333 оценки',
        price: 31_000,
        distance: '7,3 км',
        stars: 3,
        room: 'Стандартный номер',
    },
    {
        id: 'zoom',
        title: 'Zoom Hotel',
        image: zoom,
        city: 'Стамбул',
        rating: '8,2',
        reviews: '946 оценок',
        price: 22_800,
        distance: '1,1 км',
        stars: 3,
        room: 'Стандартный номер',
    },
];

export function getDemoHotelOffers(destinationCode: string): readonly HotelOffer[] {
    return destinationCode === 'IST' ? istanbulOffers : [];
}

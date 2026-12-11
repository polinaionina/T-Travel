export const internationalPassport = 'Загранпаспорт';

export interface Passenger {
    surname: string;
    givenName: string;
    patronymic: string;
    birthDate: string;
    gender: 'female' | 'male';
    citizenship: string;
    documentType: string;
    documentNumber: string;
    documentExpiry: string;
}

export interface PassengerDraft {
    email: string;
    phone: string;
    passengers: Passenger[];
}

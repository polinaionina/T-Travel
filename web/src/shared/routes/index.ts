export const homePath = '/';
export const tripViewParam = 'view';
export const createTripView = 'create-trip';
export const createTripPath = `${homePath}?${tripViewParam}=${createTripView}`;
export const tripDetailsRoute = '/trips/:orderId';
export const tripDetailsPath = (orderId: number | string): string =>
    `/trips/${encodeURIComponent(orderId)}`;
export const loginPath = '/login';
export const registerPath = '/register';
export const profilePath = '/profile';

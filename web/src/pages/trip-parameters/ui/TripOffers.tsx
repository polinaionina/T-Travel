import { useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import type { FlightOffer } from '../../../entities/flight-offer/flight-offer';
import { useHotelOffers } from '../../../entities/hotel-offer';
import {
    getOrderPassengers,
    PassengerError,
    readCheckoutOrder,
    sendOrderPassengers,
} from '../../../entities/order';
import type { CheckoutOffer } from '../../../entities/order';
import type { PassengerDraft } from '../../../entities/passenger';
import { mockAuthEnabled } from '../../../shared/auth/auth-store';
import { priceLabel } from '../../../shared/lib/price-label';
import { reviewTripLabel } from '../../../shared/lib/review-trip-label';
import { Button } from '../../../shared/ui/button';
import { LoadingMessage } from '../../../shared/ui/LoadingMessage';
import { EmptyOffers } from '../../../shared/ui/offer-card/EmptyOffers';
import { HotelOffers } from '../../../widgets/hotel-offers';
import {
    BookingIssueDialog,
    OrderReview,
    readRejectedOffers,
    readReviewHotel,
    RouteDirection,
} from '../../../widgets/order-review';
import type { BookingService, ReviewServices } from '../../../widgets/order-review';
import calendarIcon from '../assets/calendar.svg?no-inline';
import flight from '../assets/offers/flight.svg?no-inline';
import flightActive from '../assets/offers/flight-active.svg?no-inline';
import hotel from '../assets/offers/hotel.svg?no-inline';
import hotelActive from '../assets/offers/hotel-active.svg?no-inline';
import insurance from '../assets/offers/insurance.svg?no-inline';
import insuranceActive from '../assets/offers/insurance-active.svg?no-inline';
import insuranceLoadError from '../assets/offers/insurance-load-error.svg?no-inline';
import noFlights from '../assets/offers/no-flights.svg?no-inline';
import noTransfers from '../assets/offers/no-transfers.svg?no-inline';
import transfer from '../assets/offers/transfer.svg?no-inline';
import transferActive from '../assets/offers/transfer-active.svg?no-inline';
import { cityLabel } from '../model/cities';
import { insuranceActivities, insuranceCatalog } from '../model/insurance-catalog';
import {
    insuranceAmounts,
    nightCount,
    nightLabel,
    passengerCount,
    passengerLabel,
    transferPrice,
    transferSchedule,
    tripDateLabel,
} from '../model/offer-options';
import type { PlannedTrip } from '../model/offer-options';
import {
    readReviewDraft,
    reviewDraftParam,
    saveReviewDraft,
} from '../model/passenger-review-draft';
import {
    cabins,
    dateLabel,
    isoDate,
    readDate,
    todayIso,
    tripParametersQuery,
} from '../model/trip-parameters';
import type { TripDates } from '../model/trip-parameters';
import { useFlightOffers } from '../model/useFlightOffers';
import { useInsuranceCatalog } from '../model/useInsuranceCatalog';
import { useInsuranceOffers } from '../model/useInsuranceOffers';
import { useTransferOffers } from '../model/useTransferOffers';
import { InsuranceOptions, LiveInsuranceOptions } from './InsuranceOptions';
import { FlightCard, TransferCard } from './OfferCards';
import { PassengerDetails } from './PassengerDetails';
import { TripCalendar } from './TripCalendar';
import styles from './TripOffers.module.css';
import { TripPicker } from './TripPicker';

export type TripStep = 'flight' | 'hotel' | 'transfer' | 'insurance' | 'passengers';

function InsuranceLoadError({ onRetry }: { onRetry: () => void }): ReactElement {
    return (
        <EmptyOffers
            image={
                <div className={styles.insuranceErrorIllustration}>
                    <img src={insuranceLoadError} alt="" width={145} height={171} />
                </div>
            }
            title="Упс, возникла ошибка при загрузке страховки"
            description="Попробуйте ещё раз"
            onRetry={onRetry}
        />
    );
}

const serviceEditParam = 'editService';
const checkoutParam = 'checkout';
const insuranceActivityParam = 'insuranceActivity';
const insuranceOptionParam = 'insuranceOption';
const transferFlightParam = 'transferFlight';
const hotelNightsParam = 'hotelNights';
const hotelDateFromParam = 'hotelDateFrom';
const hotelDateToParam = 'hotelDateTo';
const excludedOfferParams = {
    flight: 'excludedFlight',
    hotel: 'excludedHotel',
    transfer: 'excludedTransfer',
    insurance: 'excludedInsurance',
};

const steps = [
    {
        id: 'flight',
        label: 'Перелёт',
        editTitle: 'Выберите перелёт',
        icon: flight,
        active: flightActive,
    },
    { id: 'hotel', label: 'Отель', editTitle: 'Выберите отель', icon: hotel, active: hotelActive },
    {
        id: 'transfer',
        label: 'Трансфер',
        editTitle: 'Выберите трансфер',
        icon: transfer,
        active: transferActive,
    },
    {
        id: 'insurance',
        label: 'Страховка',
        editTitle: 'Выберите страховку',
        icon: insurance,
        active: insuranceActive,
    },
] as const;

const back: Record<TripStep, string> = {
    flight: 'К параметрам поездки',
    hotel: 'К выбору перелёта',
    transfer: 'К выбору отеля',
    insurance: 'К выбору трансфера',
    passengers: 'Изменить состав поездки',
};

interface SelectedService {
    price: number;
    title: string;
    details?: ReactNode;
}

interface TripOffersProps {
    trip: PlannedTrip;
    userId?: string;
    query: URLSearchParams;
    onChange: (
        query: URLSearchParams,
        options?: { replace?: boolean; preventScrollReset?: boolean },
    ) => void;
}

function readHotelStay(query: URLSearchParams, flightDate: string): TripDates {
    const start = readDate(query.get(hotelDateFromParam));
    const end = readDate(query.get(hotelDateToParam));
    if (start && end > start) return { kind: 'round-trip', start, end };

    // Older links stored the number of nights for an already selected hotel.
    if (query.has('hotel') && !query.has(hotelDateFromParam) && !query.has(hotelDateToParam)) {
        const nights = Number(query.get(hotelNightsParam));
        const checkout = new Date(flightDate);
        checkout.setUTCDate(
            checkout.getUTCDate() + (Number.isSafeInteger(nights) && nights > 0 ? nights : 1),
        );
        if (checkout.getUTCFullYear() <= 9999)
            return { kind: 'round-trip', start: flightDate, end: isoDate(checkout) };
    }

    return { kind: 'round-trip', start: '', end: '' };
}

export function TripOffers({ trip, userId, query, onChange }: TripOffersProps): ReactElement {
    const origin = cityLabel(trip.origin);
    const destination = cityLabel(trip.destination);
    const passengers = passengerCount(trip);
    const tripKey = tripParametersQuery(trip).toString();
    const draftId = query.get(reviewDraftParam);
    const requested = query.get('step');
    const [savedDraft, setSavedDraft] = useState(() => {
        const saved = readReviewDraft(draftId, tripKey, userId, Math.min(passengers, 30));
        return {
            id: draftId,
            draft: saved?.draft,
            orderId: saved?.orderId,
        };
    });
    const passengerDraft = savedDraft.id === draftId ? savedDraft.draft : undefined;
    const passengerOrderId = savedDraft.id === draftId ? savedDraft.orderId : undefined;
    const passengerRequest = useRef<AbortController | null>(null);
    const [passengerSubmission, setPassengerSubmission] = useState<
        { status: 'sending' } | { status: 'error'; message?: string; field?: string }
    >();
    const roundTrip = trip.dates.kind === 'round-trip';
    const { state: flightSearch, retry: retryFlights } = useFlightOffers(trip, passengers);
    const allFlights = flightSearch.status === 'ready' ? flightSearch.offers : [];
    const [replacementTransferFlight, setReplacementTransferFlight] = useState<FlightOffer>();
    const storedRejections = readRejectedOffers(draftId);
    const rejected = {
        flight: [...(storedRejections.flight ?? []), ...query.getAll(excludedOfferParams.flight)],
        hotel: [...(storedRejections.hotel ?? []), ...query.getAll(excludedOfferParams.hotel)],
        transfer: [
            ...(storedRejections.transfer ?? []),
            ...query.getAll(excludedOfferParams.transfer),
        ],
        insurance: [
            ...(storedRejections.insurance ?? []),
            ...query.getAll(excludedOfferParams.insurance),
        ],
    };
    const flights =
        trip.dates.start < todayIso()
            ? []
            : allFlights.filter(({ id }) => !rejected.flight?.includes(id));
    const flightSearchFailed = flightSearch.status === 'error';
    const showFlightFeedback =
        flightSearchFailed || (flightSearch.status === 'ready' && flights.length === 0);
    const chosenFlight = allFlights.find(({ id }) => id === query.get('flight'));
    const transferFlight =
        allFlights.find(({ id }) => id === query.get(transferFlightParam)) ??
        (replacementTransferFlight?.id === query.get(transferFlightParam)
            ? replacementTransferFlight
            : undefined) ??
        chosenFlight;
    const selectedFlight = flights.find(({ id }) => id === query.get('flight'));
    const stay = roundTrip ? trip.dates : readHotelStay(query, trip.dates.start);
    const { state: hotelOffers, retry: retryHotels } = useHotelOffers(
        stay.end && (chosenFlight || query.has('hotel'))
            ? {
                  city: mockAuthEnabled ? trip.destination.code : String(trip.destination.id),
                  cityName: destination,
                  dateFrom: stay.start,
                  dateTo: stay.end,
                  passengers,
              }
            : null,
    );
    const offeredHotels = hotelOffers.status === 'ready' ? hotelOffers.offers : [];
    const showHotelFeedback =
        hotelOffers.status === 'error' ||
        (hotelOffers.status === 'ready' &&
            offeredHotels.every(({ id }) => rejected.hotel?.includes(id)));
    const hotelId = query.get('hotel');
    const hotelFromSearch = offeredHotels.find(({ id }) => id === hotelId);
    const hotelLookupKey =
        requested === 'review' &&
        passengerOrderId &&
        hotelId &&
        hotelOffers.status !== 'loading' &&
        !hotelFromSearch
            ? JSON.stringify([passengerOrderId, hotelId])
            : undefined;
    const [hotelLookup, setHotelLookup] = useState<{
        key: string;
        result?: ReturnType<typeof readReviewHotel>;
    }>();
    useEffect(() => {
        if (!hotelLookupKey || !passengerOrderId || !hotelId) return;
        const controller = new AbortController();
        void readCheckoutOrder(passengerOrderId, controller.signal).then(
            (order) => {
                if (!controller.signal.aborted)
                    setHotelLookup({
                        key: hotelLookupKey,
                        result: readReviewHotel(order, hotelId),
                    });
            },
            () => {
                if (!controller.signal.aborted) setHotelLookup({ key: hotelLookupKey });
            },
        );
        return (): void => controller.abort();
    }, [hotelId, hotelLookupKey, passengerOrderId]);
    const checkedHotel = hotelLookup?.key === hotelLookupKey ? hotelLookup : undefined;
    const chosenHotel = hotelFromSearch ?? checkedHotel?.result?.hotel;
    const selectedHotel =
        chosenHotel && !rejected.hotel?.includes(chosenHotel.id) ? chosenHotel : undefined;
    const wantsTransfer = query.get('step') === 'transfer' || query.has('transfer');
    const { state: transferSearch, retry: retryTransfers } = useTransferOffers(
        trip.destination.id,
        wantsTransfer && chosenHotel ? transferFlight : undefined,
        passengers,
    );
    const offeredTransfers =
        transferSearch.status === 'ready'
            ? transferSearch.offers.filter(({ id }) => !rejected.transfer?.includes(id))
            : [];
    const transferSearchFailed = transferSearch.status === 'error';
    const showTransferFeedback =
        transferSearchFailed ||
        (transferSearch.status === 'ready' && offeredTransfers.length === 0);
    const chosenTransfer = (transferSearch.status === 'ready' ? transferSearch.offers : []).find(
        ({ id, seats, shuttle }) =>
            id === query.get('transfer') && (shuttle || seats >= passengers),
    );
    const selectedTransfer =
        chosenTransfer && !rejected.transfer?.includes(chosenTransfer.id)
            ? chosenTransfer
            : undefined;
    const date = tripDateLabel(trip.dates);
    const stayNights = nightCount(stay);
    const nights = nightLabel(stayNights);
    const hotelPriceMultiplier = mockAuthEnabled && !roundTrip ? stayNights : 1;
    const hotelPrice = (chosenHotel?.price ?? 0) * hotelPriceMultiplier;
    const stayDetails = stay.end ? `${tripDateLabel(stay)} · ${nights}` : nights;
    const amount =
        insuranceAmounts.find((value) => value === query.get('coverage')) ?? insuranceAmounts[0];
    const activity =
        insuranceActivities.find((value) => value === query.get('activity')) ??
        insuranceActivities[0];
    const extras = query.getAll('extra');
    const insuranceAddOns = insuranceCatalog.options.filter(({ id }) => extras.includes(id));
    const insuranceBasePrice =
        Math.round((661 * passengers) / 2) +
        insuranceAmounts.indexOf(amount) * 220 +
        insuranceActivities.indexOf(activity) * 180;
    const insurancePrice =
        insuranceBasePrice + insuranceAddOns.reduce((sum, option) => sum + option.price, 0);
    const savedInsuranceId = query.get('insurance');
    const choosingInsurance = requested === 'insurance';
    const wantsInsurance =
        !mockAuthEnabled &&
        Boolean(chosenHotel) &&
        (choosingInsurance || Boolean(savedInsuranceId));
    const { state: catalogSearch, retry: retryCatalog } = useInsuranceCatalog(wantsInsurance);
    const catalog = catalogSearch.status === 'ready' ? catalogSearch.catalog : undefined;
    const activityCode =
        catalog?.activities.find(({ id }) => id === query.get('activity'))?.id ??
        catalog?.activities.find(({ id }) => id === 'CALM')?.id ??
        catalog?.activities[0]?.id ??
        '';
    const optionCodes =
        catalog?.options.filter(({ id }) => extras.includes(id)).map(({ id }) => id) ?? [];
    const {
        state: insuranceSearch,
        displayOffers: insuranceDisplayOffers,
        retry: retryInsurance,
    } = useInsuranceOffers(
        wantsInsurance ? trip.dates.start : '',
        roundTrip ? (chosenFlight?.legs.at(-1)?.arrival.date ?? trip.dates.end) : stay.end,
        passengers,
        choosingInsurance ? activityCode : (query.get(insuranceActivityParam) ?? 'CALM'),
        choosingInsurance ? optionCodes : query.getAll(insuranceOptionParam),
    );
    const availableInsurance = insuranceSearch.status === 'ready' ? insuranceSearch.offers : [];
    const savedInsurance = availableInsurance.find(({ id }) => id === savedInsuranceId);
    const insuranceChoices =
        query.has(excludedOfferParams.insurance) && insuranceSearch.status === 'loading'
            ? []
            : insuranceDisplayOffers;
    const offeredInsurance = insuranceChoices.filter(({ id }) => !rejected.insurance?.includes(id));
    const demoInsuranceId = JSON.stringify([amount, activity, insuranceAddOns.map(({ id }) => id)]);

    const canOpen: Record<TripStep, boolean> = {
        flight: true,
        hotel: Boolean(chosenFlight),
        transfer: Boolean(chosenFlight && chosenHotel),
        insurance: Boolean(chosenFlight && chosenHotel),
        passengers: Boolean(chosenFlight && chosenHotel),
    };
    useEffect(() => {
        if (!passengerOrderId || requested !== 'passengers' || passengerDraft) return;
        const controller = new AbortController();
        const { signal } = controller;

        void getOrderPassengers(passengerOrderId, signal).then(
            (draft) => {
                if (!signal.aborted) {
                    setSavedDraft((current) =>
                        current.id === draftId ? { ...current, draft } : current,
                    );
                }
            },
            () => {
                // Keep the local draft if the server copy is unavailable.
            },
        );
        return (): void => controller.abort();
    }, [passengerOrderId, requested, passengerDraft, draftId]);

    useEffect(() => {
        return (): void => {
            passengerRequest.current?.abort();
            passengerRequest.current = null;
            setPassengerSubmission(undefined);
        };
    }, [requested]);

    const passengerSending = passengerSubmission?.status === 'sending';
    const passengerError =
        passengerSubmission?.status === 'error' ? passengerSubmission.message : undefined;
    const editedStep = passengerDraft
        ? steps.find(({ id }) => id === requested && id === query.get(serviceEditParam))
        : undefined;
    const editingService = Boolean(editedStep);
    const step: TripStep =
        editedStep?.id ??
        ((requested === 'passengers' || requested === 'review') && canOpen.passengers
            ? 'passengers'
            : (steps.find(({ id }) => id === requested && canOpen[id])?.id ??
              (chosenFlight ? 'hotel' : 'flight')));
    const position = steps.findIndex(({ id }) => id === step);
    const coverageChoice = query.get('coverage');
    const displayedInsurance =
        offeredInsurance.find(
            ({ id, coverageKey }) =>
                coverageKey === coverageChoice || id === (coverageChoice ?? savedInsuranceId),
        ) ?? offeredInsurance[0];
    const selectedInsurance =
        step === 'insurance'
            ? insuranceSearch.status === 'ready'
                ? displayedInsurance
                : undefined
            : savedInsurance;
    const retryInsuranceLoad =
        catalogSearch.status === 'error' || (catalog && !activityCode)
            ? retryCatalog
            : activityCode &&
                (insuranceSearch.status === 'error' ||
                    (insuranceSearch.status === 'ready' && availableInsurance.length === 0))
              ? retryInsurance
              : undefined;
    const insuranceIncluded = mockAuthEnabled
        ? savedInsuranceId === 'yes'
        : Boolean(savedInsurance);
    const insuranceOfferId = mockAuthEnabled ? demoInsuranceId : selectedInsurance?.id;
    const waitingForInsurancePrice =
        !mockAuthEnabled &&
        step === 'insurance' &&
        !selectedInsurance &&
        insuranceSearch.status === 'loading';

    function stepQuery(destination?: TripStep | 'review'): URLSearchParams {
        const next = new URLSearchParams(query);
        next.delete(serviceEditParam);
        if (destination) {
            next.set('step', destination);
        } else {
            for (const key of [
                'step',
                'flight',
                'hotel',
                'transfer',
                'coverage',
                'activity',
                'extra',
                'insurance',
                insuranceActivityParam,
                insuranceOptionParam,
                transferFlightParam,
                hotelNightsParam,
                hotelDateFromParam,
                hotelDateToParam,
                reviewDraftParam,
                checkoutParam,
                ...Object.values(excludedOfferParams),
            ]) {
                next.delete(key);
            }
        }
        return next;
    }

    function editServiceQuery(service: BookingService): URLSearchParams {
        const next = stepQuery(service);
        next.set(serviceEditParam, service);
        if (service === 'flight' && chosenTransfer && transferFlight)
            next.set(transferFlightParam, transferFlight.id);
        if (service === 'insurance' && savedInsurance) {
            next.set('coverage', savedInsurance.coverageKey);
            next.set('activity', savedInsurance.activityCode);
            next.delete('extra');
            for (const code of savedInsurance.optionCodes) next.append('extra', code);
        }
        return next;
    }

    function replaceService(service: BookingService): void {
        const next = editServiceQuery(service);
        const offerId = query.get(service);
        const exclusion = excludedOfferParams[service];
        if (offerId && !next.getAll(exclusion).includes(offerId)) next.append(exclusion, offerId);
        if (service === 'flight' && chosenTransfer) setReplacementTransferFlight(transferFlight);
        const refresh = {
            flight: retryFlights,
            hotel: retryHotels,
            transfer: retryTransfers,
            insurance: retryInsurance,
        };
        refresh[service]();
        onChange(next);
    }

    function changeHotelStay({ start, end }: TripDates): void {
        if (start === stay.start && end === stay.end) return;
        const next = new URLSearchParams(query);
        next.delete('hotel');
        next.delete(hotelNightsParam);
        next.set(hotelDateFromParam, start);
        next.set(hotelDateToParam, end);
        onChange(next);
    }

    function toggleOffer(field: 'flight' | 'hotel' | 'transfer', id: string): void {
        const next = new URLSearchParams(query);
        if (next.get(field) === id) {
            if (editingService) return;
            next.delete(field);
        } else next.set(field, id);
        if (field === 'transfer') next.delete(transferFlightParam);
        onChange(next);
    }

    function changeInsuranceOption(field: 'coverage' | 'activity', value: string): void {
        const next = new URLSearchParams(query);
        next.set(field, value);
        onChange(next, { preventScrollReset: true });
    }

    function toggleExtra(id: string): void {
        const next = new URLSearchParams(query);
        if (extras.includes(id)) next.delete('extra', id);
        else next.append('extra', id);
        onChange(next, { preventScrollReset: true });
    }

    function continueWithout(service: 'transfer' | 'insurance'): void {
        const next = stepQuery(service === 'transfer' ? 'insurance' : 'passengers');
        next.delete(service);
        if (service === 'insurance' && !mockAuthEnabled) {
            next.delete('coverage');
            next.delete(insuranceActivityParam);
            next.delete(insuranceOptionParam);
        }
        onChange(next);
    }

    const selected: Partial<Record<(typeof steps)[number]['id'], SelectedService>> = {
        flight: selectedFlight && {
            price: selectedFlight.price,
            title: [...new Set(selectedFlight.carriers.map(({ name }) => name))].join(' | '),
            details: <RouteDirection from={origin} to={destination} roundTrip={roundTrip} />,
        },
        hotel: selectedHotel && {
            price: hotelPrice,
            title: selectedHotel.title,
            details: stayDetails,
        },
        transfer: selectedTransfer && {
            price: transferPrice(selectedTransfer, passengers, roundTrip),
            title: selectedTransfer.title,
            details: (
                <RouteDirection
                    from={selectedTransfer.legs?.[0]?.from ?? 'Аэропорт'}
                    to={selectedTransfer.legs?.[0]?.to ?? 'Отель'}
                    roundTrip={roundTrip}
                />
            ),
        },
        insurance: mockAuthEnabled
            ? (step === 'insurance' || insuranceIncluded) &&
              !rejected.insurance?.includes(demoInsuranceId)
                ? {
                      price: insurancePrice,
                      title: `${amount} · ${activity.toLowerCase()}`,
                      details: passengerLabel(passengers),
                  }
                : undefined
            : selectedInsurance && !rejected.insurance?.includes(selectedInsurance.id)
              ? {
                    price: selectedInsurance.price,
                    title: selectedInsurance.program,
                    details: selectedInsurance.coverage,
                }
              : undefined,
    };
    const total = Object.values(selected).reduce((sum, service) => sum + (service?.price ?? 0), 0);
    const nextStep = steps[position + 1]?.id ?? 'passengers';
    const previousStep = step === 'passengers' ? 'insurance' : steps[position - 1]?.id;
    const backLink = `?${stepQuery(previousStep)}`;
    const canContinue =
        step === 'flight'
            ? Boolean(selectedFlight)
            : step === 'hotel'
              ? Boolean(selectedHotel)
              : step === 'transfer' && editingService
                ? Boolean(selectedTransfer)
                : step !== 'insurance' || Boolean(selected.insurance);

    function continueTrip(): void {
        const next = stepQuery(editingService ? 'review' : nextStep);
        if (step === 'insurance') {
            if (!insuranceOfferId) return;
            next.set('insurance', mockAuthEnabled ? 'yes' : insuranceOfferId);
            if (!mockAuthEnabled && selectedInsurance) {
                next.set('coverage', selectedInsurance.coverageKey);
                next.set(insuranceActivityParam, selectedInsurance.activityCode);
                next.delete(insuranceOptionParam);
                for (const code of selectedInsurance.optionCodes)
                    next.append(insuranceOptionParam, code);
            }
        }
        onChange(next);
    }

    const checkoutMetadata = {
        title: `${origin} — ${destination}`,
        destination,
        dateFrom: trip.dates.start,
        dateTo: trip.dates.end,
    };

    async function reviewTrip(draft: PassengerDraft): Promise<void> {
        if (passengerRequest.current) return;

        let checkout = query.get(checkoutParam);
        let orderId: number | undefined = passengerOrderId;
        if (!mockAuthEnabled) {
            if (!userId) return;
            const controller = new AbortController();
            passengerRequest.current = controller;
            setPassengerSubmission({ status: 'sending' });

            if (!checkout || !/^\d{1,10}(?:-\d{1,10}){3}$/.test(checkout)) {
                checkout = crypto.getRandomValues(new Uint32Array(4)).join('-');
                const next = new URLSearchParams(query);
                next.set(checkoutParam, checkout);
                onChange(next, { replace: true });
            }

            try {
                orderId = await sendOrderPassengers(
                    userId,
                    checkout,
                    draft,
                    controller.signal,
                    checkoutMetadata,
                );
                if (controller.signal.aborted) return;
                setPassengerSubmission(undefined);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setPassengerSubmission({
                        status: 'error',
                        message:
                            error instanceof PassengerError
                                ? error.message
                                : error instanceof Error
                                  ? error.message
                                  : undefined,
                        field: error instanceof PassengerError ? error.field : undefined,
                    });
                }
                return;
            } finally {
                if (passengerRequest.current === controller) passengerRequest.current = null;
            }
        }

        const id =
            draftId && JSON.stringify(passengerDraft) === JSON.stringify(draft)
                ? draftId
                : crypto.getRandomValues(new Uint32Array(4)).join('-');
        saveReviewDraft(id, tripKey, userId, draft, orderId);
        setSavedDraft({ id, draft, orderId });
        const next = stepQuery('review');
        next.set(reviewDraftParam, id);
        if (checkout) next.set(checkoutParam, checkout);
        onChange(next);
    }

    if (requested === 'review' && passengerDraft && chosenFlight && stay.end && !chosenHotel) {
        const loading =
            hotelOffers.status === 'loading' || Boolean(hotelLookupKey && !checkedHotel);
        const loadFailed =
            hotelOffers.status === 'error' ||
            (checkedHotel && (!checkedHotel.result || checkedHotel.result.inOrder));
        return (
            <section className={styles.page}>
                <h1>Проверка заказа</h1>
                {loading ? (
                    <LoadingMessage>Загружаем детали заказа…</LoadingMessage>
                ) : loadFailed ? (
                    <div className={styles.offerList}>
                        <p role="alert">Не удалось загрузить данные отеля</p>
                        <Button
                            onClick={() => {
                                setHotelLookup(undefined);
                                retryHotels();
                            }}
                        >
                            Повторить
                        </Button>
                    </div>
                ) : (
                    <BookingIssueDialog
                        service="hotel"
                        hotelName={checkedHotel?.result?.name}
                        onReplace={() => replaceService('hotel')}
                    />
                )}
            </section>
        );
    }

    if (
        requested === 'review' &&
        passengerDraft &&
        chosenHotel &&
        !mockAuthEnabled &&
        query.has('transfer') &&
        !chosenTransfer
    ) {
        return (
            <section className={styles.page}>
                <h1>Проверка заказа</h1>
                {transferSearch.status === 'loading' ? (
                    <LoadingMessage>Загружаем данные трансфера…</LoadingMessage>
                ) : transferSearch.status === 'error' ? (
                    <div className={styles.offerList}>
                        <p role="alert">Не удалось загрузить данные трансфера.</p>
                        <Button onClick={retryTransfers}>Повторить</Button>
                    </div>
                ) : (
                    <BookingIssueDialog
                        service="transfer"
                        onReplace={() => replaceService('transfer')}
                    />
                )}
            </section>
        );
    }

    if (
        requested === 'review' &&
        passengerDraft &&
        chosenHotel &&
        !mockAuthEnabled &&
        savedInsuranceId &&
        !savedInsurance
    ) {
        return (
            <section className={styles.page}>
                <h1>Проверка заказа</h1>
                {insuranceSearch.status === 'loading' ? (
                    <LoadingMessage>Загружаем данные страховки…</LoadingMessage>
                ) : insuranceSearch.status === 'error' ? (
                    <InsuranceLoadError onRetry={retryInsurance} />
                ) : (
                    <BookingIssueDialog
                        service="insurance"
                        onReplace={() => replaceService('insurance')}
                    />
                )}
            </section>
        );
    }

    if (requested === 'review' && draftId && passengerDraft && chosenFlight && chosenHotel) {
        const previousKey = JSON.stringify([
            draftId,
            chosenFlight.id,
            chosenHotel.id,
            chosenTransfer?.id,
            insuranceIncluded ? insuranceOfferId : null,
        ]);
        const bookedTransferFlight = transferFlight ?? chosenFlight;

        const offers = {
            flight: chosenFlight.id,
            hotel:
                query.has(hotelDateFromParam) && !roundTrip
                    ? JSON.stringify([chosenHotel.id, stay.start, stay.end])
                    : !roundTrip && stayNights !== 1
                      ? JSON.stringify([chosenHotel.id, stayNights])
                      : chosenHotel.id,
            ...(chosenTransfer && { transfer: chosenTransfer.id }),
            ...(insuranceIncluded && { insurance: insuranceOfferId }),
        };
        const checkoutKey = query.get(checkoutParam) ?? '';
        const flightItems =
            roundTrip || passengers > 1
                ? chosenFlight.legs.map((leg, index) => ({
                      direction: index === 0 ? 'OUTBOUND' : 'RETURN',
                      offerId: leg.fare?.offerId ?? chosenFlight.id,
                      passengers,
                  }))
                : undefined;
        const transferItems =
            chosenTransfer?.legs && (roundTrip || passengers > 1)
                ? chosenTransfer.legs.map((leg, index) => ({
                      direction: index === 0 ? 'OUTBOUND' : 'RETURN',
                      offerId: leg.offerId ?? chosenTransfer.id,
                      passengers,
                  }))
                : undefined;
        const services: ReviewServices = {
            flight: {
                price: chosenFlight.price,
                carriers: chosenFlight.carriers,
                legs: chosenFlight.legs,
                cabin: cabins[trip.cabin],
                travelers: passengers,
            },
            hotel: {
                title: chosenHotel.title,
                city: chosenHotel.city,
                address: chosenHotel.address,
                amenities: chosenHotel.amenities,
                cancellation: chosenHotel.cancellation,
                price: hotelPrice,
                nights: roundTrip ? nights : stayDetails,
            },
            transfer: chosenTransfer && {
                title: chosenTransfer.title,
                legs: transferSchedule(chosenTransfer, passengers, bookedTransferFlight),
                seats: chosenTransfer.shuttle ? passengers : chosenTransfer.seats,
                shuttle: chosenTransfer.shuttle,
                demo: !chosenTransfer.legs,
            },
            insurance: savedInsurance
                ? {
                      price: savedInsurance.price,
                      title: savedInsurance.program,
                      coverage: savedInsurance.coverage,
                      activity: catalog?.activities.find(
                          ({ id }) => id === savedInsurance.activityCode,
                      )?.title,
                      options: catalog?.options.filter(({ id }) =>
                          savedInsurance.optionCodes.includes(id),
                      ),
                  }
                : insuranceIncluded
                  ? {
                        basePrice: insuranceBasePrice,
                        price: insurancePrice,
                        title: activity,
                        coverage: amount,
                        options: insuranceAddOns,
                    }
                  : undefined,
        };
        const checkoutOffers: CheckoutOffer[] = [
            {
                type: 'FLIGHT',
                offerId: chosenFlight.id,
                offer: { to: destination, departure: trip.dates.start, details: services.flight },
                items: flightItems,
            },
            {
                type: 'HOTEL',
                offerId: chosenHotel.id,
                offer: { name: chosenHotel.title, city: chosenHotel.city, details: services.hotel },
            },
        ];
        if (savedInsurance) {
            checkoutOffers.push({
                type: 'INSURANCE',
                offerId: savedInsurance.id,
                offer: {
                    programName: savedInsurance.program,
                    coverage: savedInsurance.coverage,
                    activityCode: savedInsurance.activityCode,
                    optionCodes: savedInsurance.optionCodes,
                    insuredPassengers: savedInsurance.insuredPassengers,
                    details: services.insurance,
                },
            });
        }
        if (chosenTransfer) {
            checkoutOffers.push({
                type: 'TRANSFER',
                offerId: chosenTransfer.id,
                offer: { details: services.transfer },
                items: transferItems,
            });
        }
        const blockedCheckout =
            !checkoutKey || !userId
                ? 'Вернитесь к заполнению данных пассажиров, чтобы создать черновик заказа.'
                : undefined;

        return (
            <OrderReview
                key={JSON.stringify([draftId, offers])}
                booking={{
                    id: draftId,
                    previousKey,
                    offers,
                    hotelOfferId: chosenHotel.id,
                    checkout: mockAuthEnabled
                        ? undefined
                        : {
                              key: checkoutKey,
                              userId: userId ?? '',
                              offers: checkoutOffers,
                              blocked: blockedCheckout,
                              ...checkoutMetadata,
                          },
                    editPaths: {
                        flight: `?${editServiceQuery('flight')}`,
                        hotel: `?${editServiceQuery('hotel')}`,
                        transfer: `?${editServiceQuery('transfer')}`,
                        insurance: `?${editServiceQuery('insurance')}`,
                    },
                }}
                description={reviewTripLabel(trip)}
                route={<RouteDirection from={origin} to={destination} roundTrip={roundTrip} />}
                services={services}
                passengers={passengerDraft.passengers}
                passengersPath={`?${stepQuery('passengers')}`}
                editOrderPath={`?${stepQuery('flight')}`}
                onReplaceService={replaceService}
            />
        );
    }

    return (
        <section className={styles.page}>
            <header>
                <h1>
                    {editedStep?.editTitle ??
                        (step === 'passengers' ? 'Введите данные пассажиров' : 'Выбор предложений')}
                </h1>
                {step !== 'passengers' && (
                    <p className={styles.intro}>
                        {editingService
                            ? 'Выберите другой вариант и вернитесь к проверке заказа'
                            : 'Соберите перелёт, отель и всё необходимое в одном заказе'}
                    </p>
                )}
            </header>
            {step !== 'passengers' && !editingService && (
                <nav aria-label="Услуги поездки" className={styles.tabs}>
                    {steps.map(({ id, label, icon, active }, index) => {
                        const isFuture = index > position;
                        const isCurrent = index === position;

                        return (
                            <button
                                key={id}
                                type="button"
                                disabled={isFuture}
                                aria-current={isCurrent ? 'step' : undefined}
                                onClick={() => {
                                    if (index < position) onChange(stepQuery(id));
                                }}
                            >
                                <img src={isFuture ? icon : active} width={17} height={17} alt="" />
                                {label}
                            </button>
                        );
                    })}
                </nav>
            )}
            <div className={styles.columns}>
                <div className={styles.offerList}>
                    {!editingService &&
                        !(step === 'hotel' && roundTrip && showHotelFeedback) &&
                        !(step === 'transfer' && showTransferFeedback) &&
                        !(step === 'insurance' && retryInsuranceLoad) &&
                        !(step === 'flight' && showFlightFeedback) && (
                            <Link className={styles.back} to={backLink}>
                                <span
                                    className={styles.arrow}
                                    data-direction="left"
                                    aria-hidden="true"
                                />
                                {back[step]}
                            </Link>
                        )}
                    {step === 'flight' &&
                        flights.map((offer) => (
                            <FlightCard
                                key={offer.id}
                                offer={offer}
                                selected={chosenFlight?.id === offer.id}
                                onSelect={() => toggleOffer('flight', offer.id)}
                            />
                        ))}
                    {step === 'flight' && flightSearch.status === 'loading' && (
                        <LoadingMessage>Ищем билеты…</LoadingMessage>
                    )}
                    {step === 'flight' && showFlightFeedback && (
                        <EmptyOffers
                            image={noFlights}
                            width={202}
                            title={
                                flightSearchFailed
                                    ? 'Упс, возникла ошибка при поиске билетов'
                                    : 'Кажется, в эти даты можно улететь только на Луну'
                            }
                            description={
                                flightSearchFailed
                                    ? 'Попробуйте ещё раз'
                                    : 'Билетов по заданным параметрам нет. Попробуйте изменить маршрут, даты или класс обслуживания'
                            }
                            to={`?${stepQuery()}`}
                            onRetry={flightSearchFailed ? retryFlights : undefined}
                        />
                    )}
                    {step === 'hotel' && !roundTrip && (
                        <section className={styles.stayDates}>
                            <h2>Даты проживания</h2>
                            <div className={styles.stayPicker}>
                                <TripPicker
                                    label="Даты проживания"
                                    hideLabel
                                    icon={calendarIcon}
                                    value={dateLabel(stay)}
                                    calendar
                                >
                                    {(close) => (
                                        <TripCalendar
                                            dates={stay}
                                            onChange={changeHotelStay}
                                            onClose={close}
                                            stay
                                        />
                                    )}
                                </TripPicker>
                            </div>
                        </section>
                    )}
                    {step === 'hotel' && stay.end && (
                        <HotelOffers
                            state={hotelOffers}
                            onRetry={retryHotels}
                            nights={nights}
                            priceMultiplier={hotelPriceMultiplier}
                            rejectedIds={rejected.hotel}
                            selectedId={selectedHotel?.id}
                            onSelect={(id) => toggleOffer('hotel', id)}
                            editTripPath={`?${stepQuery()}`}
                        />
                    )}
                    {step === 'transfer' && chosenFlight && (
                        <>
                            {transferSearch.status === 'loading' && (
                                <LoadingMessage>Загружаем предложения трансфера…</LoadingMessage>
                            )}
                            {showTransferFeedback && (
                                <EmptyOffers
                                    image={noTransfers}
                                    width={243}
                                    title={
                                        transferSearchFailed
                                            ? 'Упс, возникла ошибка при поиске трансферов'
                                            : 'Похоже, придётся пойти пешком'
                                    }
                                    description={
                                        transferSearchFailed
                                            ? 'Попробуйте ещё раз'
                                            : 'На выбранные даты нет доступных трансферов. Можно продолжить оформление поездки без трансфера или изменить даты поездки'
                                    }
                                    to={`?${stepQuery()}`}
                                    onRetry={transferSearchFailed ? retryTransfers : undefined}
                                />
                            )}
                            {offeredTransfers.map((offer) => (
                                <TransferCard
                                    key={offer.id}
                                    offer={offer}
                                    passengers={passengers}
                                    flight={
                                        offer.id === chosenTransfer?.id
                                            ? (transferFlight ?? chosenFlight)
                                            : chosenFlight
                                    }
                                    selected={chosenTransfer?.id === offer.id}
                                    onSelect={() => toggleOffer('transfer', offer.id)}
                                />
                            ))}
                        </>
                    )}
                    {step === 'insurance' && mockAuthEnabled && (
                        <InsuranceOptions
                            amount={amount}
                            activity={activity}
                            extras={extras}
                            onChange={changeInsuranceOption}
                            onToggle={toggleExtra}
                        />
                    )}
                    {step === 'insurance' &&
                        !mockAuthEnabled &&
                        (retryInsuranceLoad ? (
                            <InsuranceLoadError onRetry={retryInsuranceLoad} />
                        ) : catalogSearch.status === 'loading' ? (
                            <LoadingMessage>Загружаем каталог страховки…</LoadingMessage>
                        ) : (
                            catalog &&
                            activityCode && (
                                <LiveInsuranceOptions
                                    catalog={catalog}
                                    offers={offeredInsurance}
                                    selected={displayedInsurance}
                                    activityCode={activityCode}
                                    extras={optionCodes}
                                    onCoverage={(id) => changeInsuranceOption('coverage', id)}
                                    onActivity={(id) => changeInsuranceOption('activity', id)}
                                    onToggle={toggleExtra}
                                />
                            )
                        ))}
                    {step === 'passengers' && (
                        <PassengerDetails
                            count={passengers}
                            international={
                                trip.origin.countryCode !== 'RU' ||
                                trip.destination.countryCode !== 'RU'
                            }
                            initial={passengerDraft}
                            submitting={passengerSending}
                            serverError={
                                passengerSubmission?.status === 'error'
                                    ? {
                                          field: passengerSubmission.field,
                                          message: passengerSubmission.message,
                                      }
                                    : undefined
                            }
                            onComplete={(draft) => void reviewTrip(draft)}
                        />
                    )}
                </div>
                <aside className={styles.summary} aria-label="Ваша поездка">
                    <div className={styles.summaryHeading}>
                        <h2>Ваша поездка</h2>
                        <p>
                            {destination} · {date} · {passengerLabel(passengers)}
                        </p>
                    </div>
                    <ul className={styles.services}>
                        {steps.map(({ id, label, icon }) => {
                            const service = selected[id];
                            const pendingInsurance = id === 'insurance' && waitingForInsurancePrice;
                            const displayedQuote = pendingInsurance
                                ? displayedInsurance
                                : undefined;
                            const title = service?.title ?? displayedQuote?.program;
                            const details = service?.details ?? displayedQuote?.coverage;
                            return (
                                <li key={id}>
                                    <div className={styles.serviceHeader}>
                                        <span>
                                            <img src={icon} width={17} height={17} alt="" />
                                            {label}
                                        </span>
                                        <strong
                                            aria-live={id === 'insurance' ? 'polite' : undefined}
                                        >
                                            {pendingInsurance
                                                ? '—'
                                                : priceLabel(service?.price ?? 0)}
                                            {pendingInsurance && (
                                                <span className={styles.visuallyHidden}>
                                                    Рассчитываем стоимость страховки
                                                </span>
                                            )}
                                        </strong>
                                    </div>
                                    {title ? (
                                        <p>{title}</p>
                                    ) : pendingInsurance ? (
                                        <LoadingMessage className={styles.muted}>
                                            Рассчитываем стоимость…
                                        </LoadingMessage>
                                    ) : (
                                        <p className={styles.muted}>Не выбрано</p>
                                    )}
                                    {details && <p className={styles.muted}>{details}</p>}
                                </li>
                            );
                        })}
                    </ul>
                    <div className={styles.total}>
                        <span>Итого</span>
                        <strong>{waitingForInsurancePrice ? '—' : priceLabel(total)}</strong>
                    </div>
                    <div className={styles.actions}>
                        {step === 'passengers' ? (
                            <>
                                <Button
                                    type="submit"
                                    form="passenger-details"
                                    disabled={passengerSending}
                                >
                                    {passengerSending ? 'Отправляем…' : 'Продолжить'}
                                </Button>
                                {passengerError && (
                                    <p role="alert">
                                        {passengerError}
                                        {!passengerError.endsWith('.') && '.'}
                                        {' Попробуйте ещё раз.'}
                                    </p>
                                )}
                            </>
                        ) : (
                            <Button onClick={continueTrip} disabled={!canContinue}>
                                {editingService ? 'К проверке заказа' : 'Продолжить'}
                            </Button>
                        )}
                        {step === 'transfer' && !editingService && (
                            <button type="button" onClick={() => continueWithout('transfer')}>
                                Продолжить без трансфера
                            </button>
                        )}
                        {step === 'insurance' && !editingService && (
                            <button type="button" onClick={() => continueWithout('insurance')}>
                                Продолжить без страховки
                            </button>
                        )}
                    </div>
                </aside>
            </div>
        </section>
    );
}

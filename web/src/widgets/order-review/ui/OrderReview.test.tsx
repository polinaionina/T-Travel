import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeAll, expect, it, vi } from 'vitest';

import { readComponentEvents } from '../../../entities/order/api/order-events';
import { useServerBooking } from '../model/use-server-booking';
import { OrderReview } from './OrderReview';

vi.mock('../../../entities/order/api/order-events', () => ({ readComponentEvents: vi.fn() }));
vi.mock('../model/use-server-booking', () => ({ useServerBooking: vi.fn() }));

const view = (replace = vi.fn()): ReactElement => (
    <MemoryRouter>
        <OrderReview
            description="Поездка"
            route="Москва → Санкт-Петербург"
            services={{
                flight: { price: 1000, legs: [], carriers: [], travelers: 1, cabin: 'Эконом' },
                hotel: {
                    title: 'Нева',
                    city: 'Санкт-Петербург',
                    price: 1500,
                    nights: '1 ночь',
                },
                transfer: { title: 'Трансфер', seats: 1, legs: [] },
                insurance: { title: 'Страховка', coverage: '100 000 ₽', price: 750 },
            }}
            booking={{
                id: 'draft',
                previousKey: 'draft',
                offers: {
                    flight: 'flight',
                    hotel: 'hotel',
                    transfer: 'transfer',
                    insurance: 'insurance',
                },
                editPaths: {
                    flight: '?flight',
                    hotel: '?hotel',
                    transfer: '?transfer',
                    insurance: '?insurance',
                },
                checkout: {
                    key: 'checkout',
                    userId: '1',
                    offers: [
                        { type: 'FLIGHT', offerId: 'flight' },
                        { type: 'HOTEL', offerId: 'hotel' },
                        { type: 'TRANSFER', offerId: 'transfer' },
                        { type: 'INSURANCE', offerId: 'insurance' },
                    ],
                },
            }}
            passengers={[]}
            passengersPath="?passengers"
            editOrderPath="?flight"
            onReplaceService={replace}
        />
    </MemoryRouter>
);

beforeAll(() => {
    Object.assign(HTMLDialogElement.prototype, {
        showModal(this: HTMLDialogElement): void {
            this.open = true;
        },
        close(this: HTMLDialogElement): void {
            this.open = false;
        },
    });
});

it('reopens the dialog when a new booking attempt returns the same price', async () => {
    const replace = vi.fn();
    const accept = vi.fn();
    vi.mocked(readComponentEvents).mockResolvedValue([]);
    const state = {
        order: {
            id: 1,
            status: 'ACTION_REQUIRED',
            currency: 'RUB',
            totalPrice: 300000,
            actionRequiredFor: 'FLIGHT',
            actionRequiredComponentId: 2,
            failureReason: 'Цена изменилась: 100000 -> 110000',
            components: [
                {
                    id: 2,
                    type: 'FLIGHT',
                    offerId: 'flight',
                    offer: null,
                    status: 'CANCELLED',
                    price: 100000,
                },
                {
                    id: 3,
                    type: 'HOTEL',
                    offerId: 'hotel',
                    offer: null,
                    status: 'CONFIRMED',
                    price: 150000,
                },
                {
                    id: 4,
                    type: 'TRANSFER',
                    offerId: 'transfer',
                    offer: null,
                    status: 'RESERVED',
                    price: 75000,
                },
                {
                    id: 5,
                    type: 'INSURANCE',
                    offerId: 'insurance',
                    offer: null,
                    status: 'RESERVED',
                    price: 75000,
                },
            ],
        },
        loading: false,
        submitting: false,
        acceptPrice: accept,
        reload: vi.fn(),
    } satisfies ReturnType<typeof useServerBooking>;
    vi.mocked(useServerBooking).mockReturnValue(state);
    const { rerender } = render(view(replace));

    const first = await screen.findByRole('alertdialog');
    fireEvent.click(screen.getByRole('button', { name: 'Принять новую цену' }));
    expect(accept).toHaveBeenCalledOnce();
    expect(first).not.toHaveAttribute('open');

    vi.mocked(useServerBooking).mockReturnValue({ ...state, submitting: true });
    rerender(view(replace));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    const [flight, ...otherComponents] = state.order.components;
    vi.mocked(useServerBooking).mockReturnValue({
        ...state,
        order: {
            ...state.order,
            actionRequiredComponentId: 6,
            components: [{ ...flight, id: 6 }, ...otherComponents],
        },
    });
    rerender(view(replace));
    const next = await screen.findByRole('alertdialog');
    expect(next).toHaveAttribute('open');
    expect(screen.getByRole('button', { name: 'Принять новую цену' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /Удалить/ })).not.toBeInTheDocument();
    expect(screen.getByText('Не подтверждено')).toBeVisible();
    expect(screen.getByText('Забронировано')).toBeVisible();
    expect(screen.queryByText('Бронируется')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Выбрать другой перелёт' }));
    expect(replace).toHaveBeenCalledExactlyOnceWith('flight');
});

it('shows a supplier outage in a dialog without marking untouched services as failed', () => {
    const reload = vi.fn();
    vi.mocked(useServerBooking).mockReturnValue({
        order: {
            id: 1,
            status: 'DRAFT',
            currency: 'RUB',
            totalPrice: 100000,
            components: [
                { id: 2, type: 'FLIGHT', offerId: 'flight', offer: null, status: 'CONFIRMED' },
                { id: 3, type: 'HOTEL', offerId: 'hotel', offer: null, status: 'UNKNOWN' },
            ],
        },
        loading: false,
        submitting: false,
        supplierFailure: { componentType: 'HOTEL' },
        acceptPrice: vi.fn(),
        reload,
    });
    render(view());

    const dialog = screen.getByRole('alertdialog', {
        name: 'Поставщик отелей временно недоступен',
    });
    expect(screen.getByText('Забронировано')).toBeVisible();
    expect(screen.queryByText('Не подтверждено')).not.toBeInTheDocument();
    expect(screen.queryByText('Бронируется')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(reload).toHaveBeenCalledOnce();
    expect(dialog).not.toHaveAttribute('open');
});

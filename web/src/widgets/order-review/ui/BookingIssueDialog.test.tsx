import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { priceLabel } from '../../../shared/lib/price-label';
import { readBookingIssue } from '../model/booking-issue';
import { BookingIssueDialog } from './BookingIssueDialog';

beforeAll(() => {
    // jsdom does not implement the modal dialog methods.
    Object.assign(HTMLDialogElement.prototype, {
        showModal(this: HTMLDialogElement): void {
            this.open = true;
        },
        close(this: HTMLDialogElement): void {
            this.open = false;
        },
    });
});

describe('BookingIssueDialog', () => {
    it('shows both legs from the latest attempt and closes when the price is accepted', () => {
        const replace = vi.fn();
        const accept = vi.fn();
        const issue = readBookingIssue(
            {
                id: 1,
                status: 'ACTION_REQUIRED',
                currency: 'RUB',
                totalPrice: 3280000,
                actionRequiredFor: 'FLIGHT',
                actionRequiredComponentId: 2,
                failureReason: 'Цена изменилась для участка RETURN: 2450000 -> 2610000',
                components: [
                    { id: 2, type: 'FLIGHT', status: 'CANCELLED', price: 3450000 },
                    { id: 3, type: 'HOTEL', status: 'RESERVED', price: 3280000 },
                ],
            },
            undefined,
            [
                {
                    id: 1,
                    eventType: 'PRICE_CHANGED',
                    reason: 'Цена изменилась для участка OUTBOUND: 1000000 -> 1300000',
                },
                { id: 2, eventType: 'COMPONENT_CONFIRM_FAILED' },
                { id: 3, eventType: 'STATUS_CHANGED', reason: 'Начато подтверждение компонента' },
                {
                    id: 4,
                    eventType: 'PRICE_CHANGED',
                    reason: 'Цена изменилась для участка OUTBOUND: 1000000 -> 1100000',
                },
                {
                    id: 5,
                    eventType: 'PRICE_CHANGED',
                    reason: 'Цена изменилась для участка RETURN: 2450000 -> 2610000',
                },
                { id: 6, eventType: 'COMPONENT_CONFIRM_FAILED' },
            ],
        );
        const props = {
            service: 'flight',
            price: issue?.price,
            onAccept: accept,
            onReplace: replace,
        } as const;
        render(<BookingIssueDialog {...props} />);

        const dialog = screen.getByRole('alertdialog', { name: 'Изменились данные о перелёте' });
        const cancel = new Event('cancel', { bubbles: true, cancelable: true });
        fireEvent(dialog, cancel);
        expect(cancel.defaultPrevented).toBe(true);
        expect(dialog).toHaveAttribute('open');
        expect(within(dialog).getByText('Туда')).toBeVisible();
        expect(within(dialog).getByText('Обратно')).toBeVisible();
        expect(
            within(dialog).getByText(`Итого за поездку — ${priceLabel(69900)}`, {
                normalizer: (value) => value,
            }),
        ).toBeVisible();

        const approve = within(dialog).getByRole('button', { name: 'Принять новую цену' });
        fireEvent.click(approve);
        expect(accept).toHaveBeenCalledOnce();
        expect(dialog).not.toHaveAttribute('open');
    });

    it('names the unavailable hotel and only offers a replacement', () => {
        const replace = vi.fn();
        render(<BookingIssueDialog service="hotel" hotelName="Нева" onReplace={replace} />);

        const dialog = screen.getByRole('alertdialog');
        expect(within(dialog).getByText(/Отель «Нева» больше недоступен/)).toBeVisible();
        expect(within(dialog).getAllByRole('button')).toHaveLength(1);
        fireEvent.click(within(dialog).getByRole('button', { name: 'Выбрать другой отель' }));
        expect(replace).toHaveBeenCalledTimes(1);
        expect(dialog).not.toHaveAttribute('open');
    });
});

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { internationalPassport } from '../../../entities/passenger';
import type { PassengerDraft } from '../../../entities/passenger';
import { PassengerDetails } from './PassengerDetails';

function renderForm(
    count: number,
    onComplete: (draft: PassengerDraft) => void,
    initial?: PassengerDraft,
): void {
    render(
        <MemoryRouter>
            <PassengerDetails
                count={count}
                international={false}
                onComplete={onComplete}
                initial={initial}
            />
            <button type="submit" form="passenger-details">
                Продолжить
            </button>
        </MemoryRouter>,
    );
}

describe('PassengerDetails', () => {
    it('shows errors next to each passenger’s fields and clears only the edited field', async () => {
        const user = userEvent.setup();
        const onComplete = vi.fn();
        renderForm(2, onComplete);

        await act(() => user.click(screen.getByRole('button', { name: 'Продолжить' })));

        const [first, second] = screen.getAllByRole('textbox', { name: 'Фамилия' });
        expect(first).toHaveAccessibleDescription('Введите фамилию');
        expect(second).toHaveAccessibleDescription('Введите фамилию');
        expect(screen.getAllByText('Выберите пол')).toHaveLength(2);
        expect(
            screen.getAllByText('Введите серию и номер в формате, указанном в поле'),
        ).toHaveLength(2);
        expect(
            screen.getByRole('textbox', { name: 'Электронная почта' }),
        ).toHaveAccessibleDescription('Введите электронную почту');
        expect(onComplete).not.toHaveBeenCalled();

        await act(() => user.type(second, 'Иванов'));
        expect(second).not.toHaveAttribute('aria-invalid');
        expect(first).toHaveAccessibleDescription('Введите фамилию');
    });

    it('rejects an invalid optional document date and submits valid dates in ISO format', async () => {
        const user = userEvent.setup();
        const onComplete = vi.fn();
        const initial: PassengerDraft = {
            email: 'ivan@example.com',
            phone: '+7 (999) 123-45-67',
            passengers: [
                {
                    surname: 'Иванов',
                    givenName: 'Иван',
                    patronymic: '',
                    birthDate: '2000-02-29',
                    gender: 'male',
                    citizenship: 'Россия',
                    documentType: internationalPassport,
                    documentNumber: '12 3456789',
                    documentExpiry: '2030-02-31',
                },
            ],
        };
        renderForm(1, onComplete, initial);
        const submit = screen.getByRole('button', { name: 'Продолжить' });
        const expiry = screen.getByRole('textbox', { name: 'Срок действия' });

        await act(() => user.click(submit));
        expect(expiry).toHaveAccessibleDescription('Введите корректный срок действия документа');
        expect(onComplete).not.toHaveBeenCalled();

        await act(async () => {
            await user.clear(expiry);
            await user.type(expiry, '28022030');
        });
        await act(() => user.click(submit));

        expect(onComplete).toHaveBeenCalledExactlyOnceWith({
            ...initial,
            passengers: [{ ...initial.passengers[0], documentExpiry: '2030-02-28' }],
        });
    });
});

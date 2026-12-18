import { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { IMaskInput } from 'react-imask';

import { isoDate } from '../../lib/iso-date';

function displayDate(value: string): string {
    return value.split('-').reverse().join('.');
}

export function MaskedDateField({
    className,
    label,
    name,
    initial = '',
    required,
    max,
    disabled,
    submitDisplayValue,
    'aria-invalid': invalid,
    'aria-describedby': describedBy,
}: {
    className: string;
    label: string;
    name: string;
    initial?: string;
    required?: boolean;
    max?: string;
    disabled?: boolean;
    submitDisplayValue?: boolean;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
}): ReactElement {
    const input = useRef<HTMLInputElement>(null);
    const [value, setValue] = useState(displayDate(initial));
    const iso = value.split('.').reverse().join('-');
    const date = new Date(iso);
    const valid =
        /^\d{2}\.\d{2}\.\d{4}$/.test(value) &&
        Number.isFinite(date.getTime()) &&
        isoDate(date) === iso &&
        (!max || iso <= max) &&
        !iso.startsWith('0000');

    return (
        <label className={className} hidden={disabled}>
            <span>{label}</span>
            <IMaskInput
                inputRef={input}
                name={submitDisplayValue ? name : undefined}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                inputMode="numeric"
                mask="00.00.0000"
                placeholder="дд.мм.гггг"
                title="Введите дату в формате дд.мм.гггг"
                value={value}
                required={required}
                disabled={disabled}
                onAccept={(maskedValue) => {
                    input.current?.setCustomValidity('');
                    setValue(maskedValue);
                }}
                onInvalid={(event) => {
                    if (value)
                        event.currentTarget.setCustomValidity(
                            'Введите корректную дату в формате дд.мм.гггг',
                        );
                }}
                pattern={valid ? undefined : '(?!)'}
            />
            {!submitDisplayValue && (
                <input type="hidden" name={name} value={valid ? iso : ''} disabled={disabled} />
            )}
        </label>
    );
}

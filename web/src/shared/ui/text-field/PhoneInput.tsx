import { useState } from 'react';
import type { ComponentProps, ReactElement } from 'react';
import { IMaskInput } from 'react-imask';

function preparePhone(value: string): string {
    const digits = value.replace(/\D/g, '');
    if (digits.length === 11 && /^[78]/.test(digits)) return `+7${digits.slice(1)}`;
    if (digits.length === 10 && !value.trimStart().startsWith('+')) return `+7${digits}`;
    return value;
}

export function PhoneInput(
    props: Pick<
        ComponentProps<'input'>,
        | 'id'
        | 'name'
        | 'defaultValue'
        | 'required'
        | 'aria-label'
        | 'aria-invalid'
        | 'aria-describedby'
        | 'className'
        | 'autoFocus'
    >,
): ReactElement {
    const [focused, setFocused] = useState(false);

    return (
        <IMaskInput
            {...props}
            type="text"
            inputMode="tel"
            placeholder="Номер телефона"
            autoComplete="tel"
            mask="+{7} (000) 000-00-00"
            lazy={!focused}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            prepare={preparePhone}
            pattern={String.raw`\+7 \(\d{3}\) \d{3}\x2D\d{2}\x2D\d{2}`}
            title="Введите 10 цифр номера телефона после +7"
        />
    );
}

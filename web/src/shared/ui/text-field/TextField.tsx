import { useId } from 'react';
import type { ComponentProps, ReactElement } from 'react';

import styles from './TextField.module.css';

interface TextFieldProps extends ComponentProps<'input'> {
    label: string;
    error?: string;
}

export function TextField({
    id,
    label,
    error,
    'aria-describedby': describedBy,
    'aria-invalid': invalid,
    className,
    ...props
}: TextFieldProps): ReactElement {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;

    return (
        <div className={styles.field}>
            <label className={styles.label} htmlFor={inputId}>
                {label}
            </label>
            <input
                {...props}
                id={inputId}
                className={[styles.input, className].filter(Boolean).join(' ')}
                aria-invalid={error ? true : invalid}
                aria-describedby={
                    error ? [describedBy, errorId].filter(Boolean).join(' ') : describedBy
                }
            />
            {error && (
                <span id={errorId} className={styles.error} role="alert">
                    {error}
                </span>
            )}
        </div>
    );
}

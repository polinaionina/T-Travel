import { useId, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import Popover from '@mui/material/Popover';

import styles from './TripParametersPage.module.css';

interface TripPickerProps {
    label: string;
    hideLabel?: boolean;
    value: ReactNode;
    icon: string;
    indicator?: string;
    calendar?: boolean;
    invalid?: boolean;
    children: (close: () => void) => ReactNode;
}

export function TripPicker({
    label,
    hideLabel,
    value,
    icon,
    indicator,
    calendar,
    invalid,
    children,
}: TripPickerProps): ReactElement {
    const id = useId();
    const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
    const open = anchor !== null;
    const close = (): void => setAnchor(null);

    return (
        <div className={styles.field}>
            <label id={`${id}-label`} htmlFor={`${id}-trigger`} hidden={hideLabel}>
                {label}
            </label>
            <button
                id={`${id}-trigger`}
                type="button"
                className={
                    calendar ? `${styles.fieldControl} ${styles.dateControl}` : styles.fieldControl
                }
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={open ? id : undefined}
                aria-labelledby={`${id}-label ${id}-value`}
                aria-invalid={invalid || undefined}
                onClick={(event) => setAnchor(event.currentTarget)}
            >
                <img src={icon} width={20} height={20} alt="" />
                <span id={`${id}-value`} className={styles.fieldValue}>
                    {value}
                </span>
                {indicator && (
                    <img
                        className={styles.indicator}
                        src={indicator}
                        width={15}
                        height={15}
                        alt=""
                    />
                )}
            </button>
            <Popover
                open={open}
                anchorEl={anchor}
                onClose={close}
                anchorOrigin={{ vertical: 'bottom', horizontal: calendar ? 'left' : 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: calendar ? 'left' : 'right' }}
                slotProps={{
                    paper: {
                        id,
                        role: 'dialog',
                        'aria-modal': true,
                        'aria-labelledby': `${id}-label`,
                        sx: {
                            mt: '4px',
                            width: calendar ? 680 : 350,
                            p: '18px',
                            borderRadius: '12px',
                            fontFamily: 'var(--font-family)',
                            color: 'var(--color-text)',
                        },
                    },
                }}
            >
                {open && children(close)}
            </Popover>
        </div>
    );
}

import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useId, useState } from 'react';
import type { ReactElement } from 'react';

import chevron from './chevron.svg?no-inline';
import styles from './OptionSelect.module.css';

interface OptionSelectProps {
    label: string;
    value: string;
    options: readonly string[];
    disabledOptions?: readonly string[];
    onChange?: (value: string) => void;
    triggerId?: string;
    appearance?: 'field';
    invalid?: boolean;
    describedBy?: string;
}

export function OptionSelect({
    label,
    value,
    options,
    disabledOptions,
    onChange,
    triggerId,
    appearance,
    invalid,
    describedBy,
}: OptionSelectProps): ReactElement {
    const id = useId();
    const buttonId = triggerId ?? `${id}-trigger`;
    const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
    const open = anchor !== null;

    function close(): void {
        setAnchor(null);
    }

    return (
        <div className={styles.select}>
            <button
                type="button"
                id={buttonId}
                className={styles.trigger}
                data-appearance={appearance}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? `${id}-menu` : undefined}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                onClick={(event) => setAnchor(event.currentTarget)}
            >
                <span className={styles.caption}>
                    <span className={value ? styles.label : styles.placeholder}>{label}</span>
                    {value && <span className={styles.value}>{value}</span>}
                </span>
                <img className={styles.chevron} src={chevron} width={22} height={22} alt="" />
            </button>
            <Menu
                anchorEl={anchor}
                open={open}
                onClose={close}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                slotProps={{
                    paper: { className: styles.popup, style: { width: anchor?.offsetWidth } },
                    list: {
                        id: `${id}-menu`,
                        'aria-labelledby': buttonId,
                        className: styles.list,
                        disablePadding: true,
                    },
                }}
            >
                {options.map((option) => (
                    <MenuItem
                        key={option}
                        className={styles.option}
                        role="menuitemradio"
                        aria-checked={option === value}
                        selected={option === value}
                        disabled={disabledOptions?.includes(option)}
                        onClick={() => {
                            close();
                            if (option !== value) onChange?.(option);
                        }}
                    >
                        {option}
                    </MenuItem>
                ))}
            </Menu>
        </div>
    );
}

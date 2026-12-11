import type { ReactElement } from 'react';

import { Button } from '../button';
import styles from './RatedOfferCard.module.css';

interface OfferSelectButtonProps {
    selected: boolean;
    onSelect: () => void;
    disabled?: boolean;
}

export function OfferSelectButton({
    selected,
    onSelect,
    disabled,
}: OfferSelectButtonProps): ReactElement {
    return (
        <Button
            className={styles.select}
            size="compact"
            variant="secondary"
            aria-pressed={selected}
            onClick={onSelect}
            disabled={disabled}
        >
            {selected ? 'Выбрано' : 'Выбрать'}
        </Button>
    );
}

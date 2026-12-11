import type { ReactElement } from 'react';

import { cabins } from '../model/trip-parameters';
import type { Cabin, Passenger, Passengers } from '../model/trip-parameters';
import styles from './TripPickers.module.css';

const categories: { id: Passenger; label: string; caption: string }[] = [
    { id: 'adults', label: 'Взрослые', caption: 'От 12 лет' },
    { id: 'children', label: 'Дети', caption: 'От 2 до 11 лет' },
    { id: 'infants', label: 'Младенцы', caption: 'До 2 лет, без места' },
];

export function PassengerPicker({
    counts,
    cabin,
    onCountsChange,
    onCabinChange,
}: {
    counts: Passengers;
    cabin: Cabin;
    onCountsChange: (counts: Passengers) => void;
    onCabinChange: (cabin: Cabin) => void;
}): ReactElement {
    return (
        <div className={styles.passengerPicker}>
            {categories.map(({ id, label, caption }) => (
                <div className={styles.passengerRow} key={id}>
                    <div>
                        <strong>{label}</strong>
                        <small>{caption}</small>
                    </div>
                    <div className={styles.counter} role="group" aria-label={label}>
                        <button
                            type="button"
                            className={styles.circle}
                            aria-label={`Уменьшить количество: ${label.toLowerCase()}`}
                            disabled={
                                id === 'adults'
                                    ? counts.adults <= Math.max(1, counts.infants)
                                    : counts[id] === 0
                            }
                            onClick={() => onCountsChange({ ...counts, [id]: counts[id] - 1 })}
                        />
                        <output aria-live="polite">{counts[id]}</output>
                        <button
                            type="button"
                            className={`${styles.circle} ${styles.increase}`}
                            aria-label={`Увеличить количество: ${label.toLowerCase()}`}
                            disabled={id === 'infants' && counts.infants >= counts.adults}
                            onClick={() => onCountsChange({ ...counts, [id]: counts[id] + 1 })}
                        />
                    </div>
                </div>
            ))}
            <div className={styles.choices} role="group" aria-label="Класс перелёта">
                {(Object.keys(cabins) as Cabin[]).map((id) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={cabin === id}
                        onClick={() => onCabinChange(id)}
                    >
                        {cabins[id]}
                    </button>
                ))}
            </div>
        </div>
    );
}

import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import { Button } from '../../../shared/ui/button';
import calendarIcon from '../assets/calendar.svg?no-inline';
import chevron from '../assets/chevron.svg?no-inline';
import fromIcon from '../assets/from.svg?no-inline';
import passengersIcon from '../assets/passengers.svg?no-inline';
import toIcon from '../assets/to.svg?no-inline';
import type { TripCity } from '../model/cities';
import { cabins, dateLabel, todayIso } from '../model/trip-parameters';
import type { TripParameters } from '../model/trip-parameters';
import { CityField } from './CityField';
import { PassengerPicker } from './PassengerPicker';
import { TripCalendar } from './TripCalendar';
import styles from './TripParametersPage.module.css';
import { TripPicker } from './TripPicker';

const formErrors = {
    cities: 'Укажите города отправления и назначения.',
    route: 'Выберите разные города отправления и назначения.',
    airports: 'Для одного из выбранных городов нет аэропортов в справочнике.',
    dates: 'Укажите даты поездки.',
};

interface TripFormProps {
    value: TripParameters;
    cities: readonly TripCity[];
    onChange: (value: TripParameters) => void;
    onSearch: () => void;
}

export function TripForm({ value, cities, onChange, onSearch }: TripFormProps): ReactElement {
    const { from, to, dates, passengers, cabin } = value;
    const [error, setError] = useState<keyof typeof formErrors | null>(null);

    function update(changes: Partial<TripParameters>): void {
        setError(null);
        onChange({ ...value, ...changes });
    }

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        if (!from || !to) {
            setError('cities');
        } else if (from === to) {
            setError('route');
        } else if (
            [from, to].some((code) => !cities.find((city) => city.code === code)?.airports.length)
        ) {
            setError('airports');
        } else if (
            dates.start < todayIso() ||
            (dates.kind === 'round-trip' && dates.end < dates.start)
        ) {
            setError('dates');
        } else {
            onSearch();
        }
    }

    return (
        <form className={styles.form} onSubmit={submit}>
            <h2 className={styles.formTitle}>Основные параметры</h2>
            <div className={styles.fields}>
                <CityField
                    label="Откуда"
                    icon={fromIcon}
                    value={from}
                    cities={cities}
                    onChange={(from) => update({ from })}
                />
                <CityField
                    label="Куда"
                    icon={toIcon}
                    value={to}
                    cities={cities}
                    onChange={(to) => update({ to })}
                />
                <TripPicker
                    label="Когда"
                    icon={calendarIcon}
                    value={
                        dates.start ? dateLabel(dates) : <span className={styles.muted}>Когда</span>
                    }
                    calendar
                    invalid={error === 'dates'}
                >
                    {(close) => (
                        <TripCalendar
                            dates={dates}
                            onChange={(dates) => update({ dates })}
                            onClose={close}
                        />
                    )}
                </TripPicker>
                <TripPicker
                    label="Пассажиры"
                    icon={passengersIcon}
                    indicator={chevron}
                    value={
                        <>
                            {passengers.adults + passengers.children + passengers.infants} пасс,{' '}
                            <span className={styles.muted}>{cabins[cabin].toLowerCase()}</span>
                        </>
                    }
                >
                    {() => (
                        <PassengerPicker
                            counts={passengers}
                            cabin={cabin}
                            onCountsChange={(passengers) => update({ passengers })}
                            onCabinChange={(cabin) => update({ cabin })}
                        />
                    )}
                </TripPicker>
            </div>
            {error && (
                <p className={styles.error} role="alert">
                    {formErrors[error]}
                </p>
            )}
            <Button className={styles.searchButton} type="submit">
                Найти предложения
            </Button>
        </form>
    );
}

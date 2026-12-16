import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';
import { useId, useState } from 'react';
import type { ReactElement } from 'react';

import { cityLabel } from '../model/cities';
import type { TripCity } from '../model/cities';
import styles from './TripParametersPage.module.css';

const filterCities = createFilterOptions<TripCity>({
    stringify: (city) =>
        [
            cityLabel(city),
            city.name,
            city.code,
            ...city.airports.map(({ code, name }) => `${code} ${name}`),
        ].join(' '),
    trim: true,
});

interface CityFieldProps {
    label: string;
    icon: string;
    value: string;
    cities: readonly TripCity[];
    onChange: (value: string) => void;
}

export function CityField({ label, icon, value, cities, onChange }: CityFieldProps): ReactElement {
    const id = useId();
    const [open, setOpen] = useState(false);

    return (
        <div className={styles.field}>
            <label htmlFor={id}>{label}</label>
            <Autocomplete
                id={id}
                value={cities.find(({ code }) => code === value) ?? null}
                open={open}
                options={cities}
                autoHighlight
                getOptionLabel={cityLabel}
                getOptionKey={(city) => city.code}
                filterOptions={filterCities}
                onChange={(_, city) => onChange(city?.code ?? '')}
                onInputChange={(_, text, reason) => {
                    if (reason === 'input') setOpen(text.trim().length > 0);
                }}
                onOpen={(event) => {
                    if (event.target instanceof HTMLInputElement && event.target.value.trim()) {
                        setOpen(true);
                    }
                }}
                onClose={() => setOpen(false)}
                forcePopupIcon={false}
                noOptionsText="Город не найден"
                slotProps={{ paper: { className: styles.citySuggestions } }}
                renderOption={({ key, ...props }, city) => (
                    <li key={key} {...props}>
                        {cityLabel(city)}
                        <span className={styles.code}>{city.code}</span>
                    </li>
                )}
                renderInput={({ slotProps }) => (
                    <div
                        ref={slotProps.input.ref}
                        onMouseDown={slotProps.input.onMouseDown}
                        className={`${styles.fieldControl} ${styles.cityControl}`}
                    >
                        <img src={icon} width={20} height={20} alt="" />
                        <input
                            {...slotProps.htmlInput}
                            className={styles.cityInput}
                            placeholder={label}
                        />
                        {value && (
                            <span className={styles.code} aria-hidden="true">
                                {value}
                            </span>
                        )}
                    </div>
                )}
            />
        </div>
    );
}

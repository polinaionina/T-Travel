import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import { useId, useState } from 'react';
import type { ReactElement } from 'react';

import { cities } from '../model/trip-parameters';
import type { City } from '../model/trip-parameters';
import styles from './TripParametersPage.module.css';

const options = Object.keys(cities) as City[];
const filterCities = createFilterOptions<City>({
    stringify: (city) => `${cities[city]} ${city}`,
    trim: true,
});

interface CityFieldProps {
    label: string;
    icon: string;
    value: City | '';
    onChange: (value: City | '') => void;
}

export function CityField({ label, icon, value, onChange }: CityFieldProps): ReactElement {
    const id = useId();
    const [open, setOpen] = useState(false);

    return (
        <div className={styles.field}>
            <label htmlFor={id}>{label}</label>
            <Autocomplete
                id={id}
                value={value || null}
                open={open}
                options={options}
                getOptionLabel={(city) => cities[city]}
                filterOptions={filterCities}
                onChange={(_, city) => onChange(city ?? '')}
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
                clearText="Очистить"
                noOptionsText="Город не найден"
                className={styles.cityField}
                slotProps={{ paper: { className: styles.citySuggestions } }}
                renderOption={({ key, ...props }, city) => (
                    <li key={key} {...props}>
                        {cities[city]}
                        <span className={styles.code}>{city}</span>
                    </li>
                )}
                renderInput={(params) => (
                    <TextField
                        {...params}
                        placeholder={label}
                        slotProps={{
                            ...params.slotProps,
                            input: {
                                ...params.slotProps.input,
                                startAdornment: <img src={icon} width={20} height={20} alt="" />,
                                endAdornment: (
                                    <>
                                        {value && (
                                            <span className={styles.code} aria-hidden="true">
                                                {value}
                                            </span>
                                        )}
                                        {params.slotProps.input.endAdornment}
                                    </>
                                ),
                            },
                        }}
                    />
                )}
            />
        </div>
    );
}

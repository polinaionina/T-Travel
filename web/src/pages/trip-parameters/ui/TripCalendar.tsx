import { DayPicker } from '@daypicker/react';
import { ru } from '@daypicker/react/locale';
import '@daypicker/react/style.css';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useState } from 'react';
import type { ReactElement } from 'react';

import { isoDate, todayIso } from '../model/trip-parameters';
import type { TripDates } from '../model/trip-parameters';
import calendarStyles from './TripCalendar.module.css';
import styles from './TripPickers.module.css';

export function TripCalendar({
    dates: value,
    onChange,
    onClose,
    stay = false,
}: {
    dates: TripDates;
    onChange: (dates: TripDates) => void;
    onClose: () => void;
    stay?: boolean;
}): ReactElement {
    const narrow = useMediaQuery('(max-width: 680px)');
    const [hoveredDay, setHoveredDay] = useState<Date>();
    const [stayDraft, setStayDraft] = useState<TripDates>();
    const dates = stayDraft ?? value;
    const today = new Date(todayIso());
    const start = dates.start ? new Date(dates.start) : undefined;
    const end = dates.end ? new Date(dates.end) : undefined;
    const previewRange =
        start && start >= today && !end && hoveredDay
            ? {
                  from: hoveredDay < start ? hoveredDay : start,
                  to: hoveredDay < start ? start : hoveredDay,
              }
            : undefined;
    const calendarProps = {
        className: calendarStyles.calendar,
        locale: ru,
        timeZone: 'UTC',
        navLayout: 'around' as const,
        today,
        startMonth: today,
        defaultMonth: start && start >= today ? start : today,
        numberOfMonths: narrow ? 1 : 2,
        disabled: { before: today },
        fixedWeeks: true,
        labels: {
            labelPrevious: (): string => 'Предыдущий месяц',
            labelNext: (): string => 'Следующий месяц',
        },
    };

    return (
        <>
            {!stay && (
                <div
                    className={`${styles.choices} ${calendarStyles.tripTypes}`}
                    role="group"
                    aria-label="Тип поездки"
                >
                    <button
                        type="button"
                        aria-pressed={dates.kind === 'round-trip'}
                        onClick={() => onChange({ ...dates, kind: 'round-trip' })}
                    >
                        Туда-обратно
                    </button>
                    <button
                        type="button"
                        aria-pressed={dates.kind === 'one-way'}
                        onClick={() => onChange({ ...dates, kind: 'one-way', end: '' })}
                    >
                        В одну сторону
                    </button>
                </div>
            )}
            {dates.kind === 'one-way' ? (
                <DayPicker
                    {...calendarProps}
                    mode="single"
                    selected={start}
                    onSelect={(day) => {
                        onChange({ ...dates, start: day ? isoDate(day) : '', end: '' });
                        if (day) onClose();
                    }}
                />
            ) : (
                <DayPicker
                    {...calendarProps}
                    mode="range"
                    min={stay ? 1 : undefined}
                    resetOnSelect
                    excludeDisabled
                    selected={start ? { from: start, to: end } : undefined}
                    modifiers={previewRange ? { preview: previewRange } : undefined}
                    modifiersClassNames={{ preview: calendarStyles.preview }}
                    onDayMouseEnter={(day, modifiers) => {
                        if (start && !end && !modifiers.disabled) setHoveredDay(day);
                    }}
                    onDayMouseLeave={() => setHoveredDay(undefined)}
                    onSelect={(range) => {
                        setHoveredDay(undefined);
                        const nextDates = {
                            ...dates,
                            start: range?.from ? isoDate(range.from) : '',
                            end: range?.to ? isoDate(range.to) : '',
                        };
                        if (stay && !range?.to) setStayDraft(nextDates);
                        else onChange(nextDates);
                        if (range?.to) onClose();
                    }}
                />
            )}
        </>
    );
}

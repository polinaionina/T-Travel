const shortDate = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
});
const plural = new Intl.PluralRules('ru');
const fullWeekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', timeZone: 'UTC' });
const passengerForms = {
    adults: ['взрослый', 'взрослых', 'взрослых'],
    children: ['ребёнок', 'ребёнка', 'детей'],
    infants: ['младенец', 'младенца', 'младенцев'],
} as const;

export type TripPassengerCounts = Record<keyof typeof passengerForms, number>;

export function reviewTripLabel({
    dates,
    passengers,
}: {
    dates: { start: string; end?: string };
    passengers?: TripPassengerCounts;
}): string {
    const formatDate = (iso: string): string => {
        const date = new Date(iso);
        return `${shortDate.format(date)}, ${fullWeekday.format(date)}`;
    };
    const dateLabel = dates.end
        ? `${formatDate(dates.start)} — ${formatDate(dates.end)}`
        : formatDate(dates.start);
    const travelers = (Object.keys(passengerForms) as (keyof typeof passengerForms)[])
        .filter((type) => (passengers?.[type] ?? 0) > 0)
        .map((type) => {
            const count = passengers?.[type] ?? 0;
            const form = plural.select(count);
            const [one, few, many] = passengerForms[type];
            return `${count}\u00a0${form === 'one' ? one : form === 'few' ? few : many}`;
        });

    return [dateLabel, ...travelers].join(', ');
}

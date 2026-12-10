export function isoDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function todayIso(): string {
    const now = new Date();
    return isoDate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

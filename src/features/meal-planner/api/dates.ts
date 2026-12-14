export function localDate(value: string): Date {
    return new Date(value + 'T00:00:00');
}

export function dateKey(date: Date): string {
    return [
        String(date.getFullYear()).padStart(4, '0'),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
    ].join('-');
}

export function isDateKey(value: unknown): value is string {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        dateKey(localDate(value)) === value;
}

export function dateRange(start: string, end: string | null): string[] {
    if (!isDateKey(start) || !isDateKey(end) || start > end) return [];
    const dates: string[] = [];
    const last = localDate(end);
    for (const date = localDate(start); date <= last; date.setDate(date.getDate() + 1)) {
        dates.push(dateKey(date));
    }
    return dates;
}

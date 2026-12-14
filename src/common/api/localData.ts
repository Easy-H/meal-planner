function decode<T>(raw: string, validate: (value: unknown) => value is T): T | undefined {
    try {
        const value: unknown = JSON.parse(raw);
        return validate(value) ? value : undefined;
    } catch {
        return undefined;
    }
}

export function localData<T>(key: string, validate: (value: unknown) => value is T) {
    return {
        read(fallback: T): T {
            const raw = localStorage.getItem(key);
            return (raw === null ? undefined : decode(raw, validate)) ?? fallback;
        },
        write(value: T): void {
            if (!validate(value)) throw new Error('저장할 데이터 형식이 올바르지 않습니다. (' + key + ')');
            const raw = localStorage.getItem(key);
            if (raw !== null && decode(raw, validate) === undefined) {
                const backup = key + '_invalid_backup';
                if (localStorage.getItem(backup) === null) localStorage.setItem(backup, raw);
                if (localStorage.getItem(backup) !== raw) {
                    throw new Error('손상된 저장 데이터를 백업할 수 없습니다. (' + key + ')');
                }
            }
            localStorage.setItem(key, JSON.stringify(value));
        }
    };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function nonnegative(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

import { isRecord, nonnegative } from '../../../common/api/localData';

export interface Food {
    id?: string | number;
    name: string;
    category: string;
    ingredients: Record<string, number>;
    nutrition?: {
        carbs?: number;
        protein?: number;
        fat?: number;
    };
    style?: string[];
}

export function isFood(value: unknown): value is Food {
    return isRecord(value) && typeof value.name === 'string' &&
        typeof value.category === 'string' && isRecord(value.ingredients) &&
        Object.values(value.ingredients).every(nonnegative);
}

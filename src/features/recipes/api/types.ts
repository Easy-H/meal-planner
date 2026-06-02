export interface Food {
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
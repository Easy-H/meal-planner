import { Food } from '../../recipes/api/types';

export type { Food };

export interface AutoConfigs {
    budget: number;
    avoidRepetition: boolean;
    minIngredientInterval: number;
    mealsPerDay: number;
    schedule: Record<number, number>;
    categories: string[];
    startDate: string;
    endDate: string | null;
}

export interface Meal {
    items: Food[];
    name: string;
    allIngredients: Set<string>;
    nutrition: { carbs: number; protein: number; fat: number };
    totalCost?: number;
    error?: boolean;
    reason?: string;
}

export type Plan = Record<string, (Meal | null)[]>;

export interface MealPlannerConfig {
    startDate: string;
    endDate: string;
    foods: Food[];
    categories: string[];
    schedule?: Record<number, number>;
    mealsPerDay: number;
    ingredientPrices: Record<string, any>;
}
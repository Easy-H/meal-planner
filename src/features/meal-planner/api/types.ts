import type { Food } from '../../recipes/api/types';

export type { Food };

export type MenuSlot = { category: string; recipeId?: string };
export type Template = {
    name: string;
    mealsPerDay: number;
    schedule: Record<number, number>;
    menus: MenuSlot[][];
};
export type IngredientRule = { ingredient: string; category: string; interval: number };
export type Preference = 'protein' | 'repetition';
export type GenerationMode = 'fill' | 'regenerate';

export interface AutoConfigs {
    budget: number;
    avoidRepetition: boolean;
    proteinTarget: number;
    priorities: Preference[];
    rules: IngredientRule[];
    templates: Template[];
    templateIndex: number;
    lockedDates: string[];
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
}

export type Plan = Record<string, (Meal | null)[]>;

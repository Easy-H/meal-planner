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
export type ConditionPriority = 'required' | 'high' | 'normal' | 'low';
export type GenerationCondition = { id: string; priority: ConditionPriority } & (
    { type: 'budget'; amount: number } |
    { type: 'protein'; grams: number } |
    { type: 'repetition' } |
    ({ type: 'spacing' } & IngredientRule)
);
export type GenerationMode = 'fill' | 'regenerate';

export interface GeneratorSettings {
    conditions: GenerationCondition[];
    templates: Template[];
    templateIndex: number;
}

export interface AutoConfigs extends GeneratorSettings {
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

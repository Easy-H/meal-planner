import type { PlanSlots } from './planSlots';
import type { Food } from '../../../common/models/food';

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
export type Nutrition = { carbs: number; protein: number; fat: number };
export type Nutrient = keyof Nutrition;
export type NutritionRule = { type: 'nutritionGoal' | 'nutritionLimit'; nutrient: Nutrient; grams: number };
export type BudgetRule = { type: 'budget' | 'dailyBudget' | 'mealBudget'; amount: number };
export type GenerationCondition = { id: string; priority: ConditionPriority } & (
    BudgetRule |
    { type: 'protein'; grams: number } |
    NutritionRule |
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
    useDefaultPeriod?: boolean;
    startDate: string;
    endDate: string | null;
}

export interface Meal {
    items: Food[];
    name: string;
    allIngredients: Set<string>;
    nutrition: Nutrition;
    totalCost?: number;
    error?: boolean;
}

export type Plan = Record<string, PlanSlots>;

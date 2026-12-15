import type { IngredientPrices } from '../../../common/models/ingredient';
import { mealMetrics } from './mealMetrics';
import type { IngredientRule, Meal } from './types';

export type Position = { date: string; index: number; order: number };
export type CheckedMeal = Position & { meal: Meal; cost: number; uses: boolean[]; missing: Set<string> };

export function positionLabel({ date, index }: Position) {
    return `${date} ${index + 1}번째 끼니`;
}

export function checkMeal(position: Position, meal: Meal, prices: IngredientPrices, rules: IngredientRule[]) {
    const { cost, missing } = mealMetrics(meal.items, prices);
    const uses = rules.map(rule => meal.items.some(item =>
        (!rule.category || item.category === rule.category) &&
        Object.hasOwn(item.ingredients, rule.ingredient) && item.ingredients[rule.ingredient] > 0));
    return { ...position, meal, cost, uses, missing };
}

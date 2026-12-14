import type { IngredientPrices } from '../../inventory/api/types';
import { mealMetrics } from './mealMetrics';
import type { IngredientRule, Meal } from './types';

export type Position = { date: string; index: number; order: number };
export type CheckedMeal = Position & { meal: Meal; cost: number; uses: boolean[] };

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

export function findIntervalConflict(candidate: CheckedMeal, others: CheckedMeal[], rules: IngredientRule[]) {
    if (!candidate.uses.some(Boolean)) return;
    for (const other of others) {
        const distance = Math.abs(candidate.order - other.order);
        const rule = rules.find((rule, index) =>
            distance > 0 && distance <= rule.interval && candidate.uses[index] && other.uses[index]);
        if (rule) {
            return `${positionLabel(candidate)}와 ${positionLabel(other)}의 재료 간격 충돌 (${rule.ingredient})`;
        }
    }
}

export function exceedsBudget(cost: number, budget: number) {
    return !Number.isFinite(cost) || cost - budget > Number.EPSILON * Math.max(1, cost, budget) * 8;
}

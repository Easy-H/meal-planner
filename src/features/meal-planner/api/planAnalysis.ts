import type { IngredientPrices } from '../../inventory/api/types';
import { ingredientMetrics } from './mealMetrics';
import type { Plan } from './types';

export function analyzePlan(plan: Plan, prices: IngredientPrices, startDate: string, endDate: string | null) {
    const weights = new Map<string, number>();
    for (const [date, meals] of Object.entries(plan)) {
        if (!endDate || date < startDate || date > endDate) continue;
        for (const meal of meals) {
            for (const item of meal?.items ?? []) {
                for (const [name, weight] of Object.entries(item.ingredients)) {
                    weights.set(name, (weights.get(name) ?? 0) + weight);
                }
            }
        }
    }
    const details = Array.from(weights, ([name, weight]) => ({
        name, weight, ...ingredientMetrics(prices, name, weight)
    }));
    const totalCost = details.reduce((sum, item) => sum + (item.cost ?? 0), 0);
    const totalNutrition = details.reduce((sum, item) => ({
        carbs: sum.carbs + item.carbs, protein: sum.protein + item.protein, fat: sum.fat + item.fat
    }), { carbs: 0, protein: 0, fat: 0 });
    return { details, totalCost, totalNutrition };
}

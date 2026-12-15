import type { IngredientPrices } from '../../../common/models/ingredient';
import { ingredientMetrics } from './mealMetrics';
import type { Plan } from './types';

export function analyzePlan(plan: Plan, prices: IngredientPrices, startDate: string, endDate: string | null) {
    let mealDays = 0;
    const weights = new Map<string, number>();
    for (const [date, meals] of Object.entries(plan)) {
        if (!endDate || date < startDate || date > endDate) continue;
        const validMeals = meals.filter((meal): meal is NonNullable<typeof meal> => meal !== null && !meal.error && meal.items.length > 0);
        if (validMeals.length) mealDays++;
        for (const meal of validMeals) {
            for (const item of meal.items) {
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
    const missingNutrition = details.filter(({ name, weight }) => {
        if (weight <= 0) return false;
        const entry = Object.hasOwn(prices, name) ? prices[name] : undefined;
        return typeof entry !== 'object' || [entry.carbs, entry.protein, entry.fat].some(value => value === undefined);
    }).length;
    return { details, totalCost, totalNutrition, mealDays, missingNutrition };
}

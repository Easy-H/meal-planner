import type { IngredientPrices } from '../../../common/models/ingredient';
import { nonnegative } from '../../../common/validation';
import type { Food, Meal } from './types';

export function ingredientMetrics(prices: IngredientPrices, name: string, weight: number) {
    const raw = Object.hasOwn(prices, name) ? prices[name] : undefined;
    const entry = typeof raw === 'object' ? raw : undefined;
    const price = entry?.purchasePrice ?? (typeof raw === 'number' ? raw : undefined);
    const purchaseWeight = entry?.purchaseWeight ?? 100;
    const cost = nonnegative(price) && purchaseWeight > 0 ? weight / purchaseWeight * price : undefined;
    return {
        price,
        purchaseWeight,
        cost: nonnegative(cost) ? cost : undefined,
        carbs: weight / 100 * (entry?.carbs ?? 0),
        protein: weight / 100 * (entry?.protein ?? 0),
        fat: weight / 100 * (entry?.fat ?? 0)
    };
}

export function mealMetrics(items: Food[], prices: IngredientPrices) {
    let cost = 0;
    const nutrition = { carbs: 0, protein: 0, fat: 0 };
    const missing = new Set<string>();
    for (const item of items) {
        for (const [name, weight] of Object.entries(item.ingredients)) {
            const metrics = ingredientMetrics(prices, name, weight);
            if (weight > 0 && metrics.cost === undefined) missing.add(name);
            cost += metrics.cost ?? 0;
            nutrition.carbs += metrics.carbs;
            nutrition.protein += metrics.protein;
            nutrition.fat += metrics.fat;
        }
    }
    return { cost, nutrition, missing };
}

export function makeMeal(items: Food[], prices: IngredientPrices): Meal {
    const { cost, nutrition, missing } = mealMetrics(items, prices);
    return {
        items, name: items.map(item => item.name).join(', '),
        allIngredients: new Set(items.flatMap(item => Object.keys(item.ingredients))),
        totalCost: missing.size ? undefined : cost, nutrition
    };
}

export function dailyNutrition(meals: (Meal | null)[]) {
    return meals.reduce((sum, meal) => ({
        carbs: sum.carbs + (meal?.nutrition.carbs ?? 0),
        protein: sum.protein + (meal?.nutrition.protein ?? 0),
        fat: sum.fat + (meal?.nutrition.fat ?? 0)
    }), { carbs: 0, protein: 0, fat: 0 });
}

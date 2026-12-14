import type { CheckedMeal, Position } from './constraint';
import type { AutoConfigs, Food, Meal, Preference } from './types';

export const defaultPriorities: Preference[] = ['repetition', 'protein'];

export function compareScores(left: number[], right: number[]) {
    for (const [index, value] of left.entries()) {
        if (value !== right[index]) return value - right[index];
    }
    return 0;
}

export function dailyNutrition(meals: (Meal | null)[]) {
    return meals.reduce((sum, meal) => ({
        carbs: sum.carbs + (meal?.nutrition.carbs ?? 0),
        protein: sum.protein + (meal?.nutrition.protein ?? 0),
        fat: sum.fat + (meal?.nutrition.fat ?? 0)
    }), { carbs: 0, protein: 0, fat: 0 });
}

export function makeScorer(config: AutoConfigs, scheduled: Position[], preserved: CheckedMeal[], excluded: Food[]) {
    const priorities = config.priorities.filter(preference =>
        preference === 'protein' ? config.proteinTarget > 0 : config.avoidRepetition);
    const lastSlot = new Map(scheduled.map(({ date }, index) => [date, index]));
    const excludedNames = new Set(excluded.map(item => item.name));
    return {
        priorities,
        score(chosen: CheckedMeal[]) {
            const protein = new Map<string, number>();
            const seen = new Set<string>();
            let repeats = 0;
            let overlap = 0;
            for (const { date, meal } of [...preserved, ...chosen]) {
                protein.set(date, (protein.get(date) ?? 0) + meal.nutrition.protein);
                for (const item of meal.items) {
                    if (seen.has(item.name)) repeats++;
                    seen.add(item.name);
                }
            }
            for (const { meal } of chosen) {
                overlap += meal.items.filter(item => excludedNames.has(item.name)).length;
            }
            let deficit = 0;
            for (const [date, index] of lastSlot) {
                // Days with remaining slots can still meet their goal.
                if (index < chosen.length) {
                    deficit += Math.max(0, config.proteinTarget - (protein.get(date) ?? 0));
                }
            }
            return [...priorities.map(preference => preference === 'protein' ? deficit : repeats), overlap];
        }
    };
}

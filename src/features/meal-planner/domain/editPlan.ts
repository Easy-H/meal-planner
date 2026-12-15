import type { IngredientPrices } from '../../../common/models/ingredient';
import { makeMeal } from './mealMetrics';
import { mealCount } from './template';
import type { AutoConfigs, Food, Plan } from './types';

type Slot = { date: string; index: number };

export function prepareManualMeal(plan: Plan, config: AutoConfigs, { date, index }: Slot, items: Food[], prices: IngredientPrices) {
    if (!items.length || config.lockedDates.includes(date)) return;

    const template = config.templates[config.templateIndex];
    const length = Math.max(mealCount(template, date), plan[date]?.length ?? 0);
    const meals = Array.from({ length }, (_, slot) => plan[date]?.[slot] ?? null);
    meals[index] = makeMeal(items, prices);
    return { ...plan, [date]: meals };
}

export function prepareSlotClear(plan: Plan, lockedDates: string[], { date, index }: Slot) {
    if (lockedDates.includes(date) || !plan[date]) return;

    const meals = [...plan[date]];
    meals[index] = null;
    return { ...plan, [date]: meals };
}

export function prepareDateLock(plan: Plan, config: AutoConfigs, date: string): { plan?: Plan; config: AutoConfigs } {
    if (config.lockedDates.includes(date)) {
        return { config: { ...config, lockedDates: config.lockedDates.filter(value => value !== date) } };
    }

    const template = config.templates[config.templateIndex];
    const lastFilled = (plan[date]?.findLastIndex(Boolean) ?? -1) + 1;
    const length = Math.max(mealCount(template, date), lastFilled);
    const meals = Array.from({ length }, (_, index) => plan[date]?.[index] ?? null);
    return {
        plan: { ...plan, [date]: meals },
        config: { ...config, lockedDates: [...config.lockedDates, date] }
    };
}

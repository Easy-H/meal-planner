import type { IngredientPrices } from '../../../common/models/ingredient';
import { makeMeal } from './mealMetrics';
import { maxSlots, mealCount } from './template';
import { customSlotCount, editableSlotCount, preserveSlotCount, withCustomSlotCount } from './planSlots';
import type { AutoConfigs, Food, Plan, Template } from './types';

type Slot = { date: string; index: number };

export function prepareManualMeal(plan: Plan, config: AutoConfigs, { date, index }: Slot, items: Food[], prices: IngredientPrices) {
    if (!items.length || config.lockedDates.includes(date)) return;

    const template = config.templates[config.templateIndex];
    const old = plan[date];
    const length = old?.[customSlotCount] ? old.length : Math.max(mealCount(template, date), old?.length ?? 0);
    if (!Number.isInteger(index) || index < 0 || (old?.[customSlotCount] && index >= length)) return;
    const meals = Array.from({ length }, (_, slot) => plan[date]?.[slot] ?? null);
    meals[index] = makeMeal(items, prices);
    return { ...plan, [date]: preserveSlotCount(plan[date], meals) };
}

export function prepareSlotClear(plan: Plan, lockedDates: string[], { date, index }: Slot, template?: Template) {
    if (lockedDates.includes(date) || !plan[date]?.[index]) return;

    const old = plan[date];
    const meals = [...old];
    meals[index] = null;
    const next = preserveSlotCount(old, meals);
    const count = template ? editableSlotCount(old, template, date) : undefined;
    return {
        ...plan,
        [date]: template && count !== undefined && count > editableSlotCount(next, template, date)
            ? withCustomSlotCount(meals.slice(0, count))
            : next
    };
}

export function prepareDateLock(plan: Plan, config: AutoConfigs, date: string): { plan?: Plan; config: AutoConfigs } {
    if (config.lockedDates.includes(date)) {
        return { config: { ...config, lockedDates: config.lockedDates.filter(value => value !== date) } };
    }

    const template = config.templates[config.templateIndex];
    const length = editableSlotCount(plan[date], template, date);
    const meals = Array.from({ length }, (_, index) => plan[date]?.[index] ?? null);
    return {
        plan: { ...plan, [date]: preserveSlotCount(plan[date], meals) },
        config: { ...config, lockedDates: [...config.lockedDates, date] }
    };
}

export function prepareSlotResize(plan: Plan, config: AutoConfigs, date: string, deleteIndex?: number) {
    if (config.lockedDates.includes(date)) return;

    const template = config.templates[config.templateIndex];
    const length = editableSlotCount(plan[date], template, date);
    if (deleteIndex === undefined ? length >= maxSlots :
        !Number.isInteger(deleteIndex) || deleteIndex < 0 || deleteIndex >= length) return;

    const meals = Array.from({ length }, (_, index) => plan[date]?.[index] ?? null);
    if (deleteIndex === undefined) meals.push(null);
    else meals.splice(deleteIndex, 1);
    return { ...plan, [date]: withCustomSlotCount(meals) };
}

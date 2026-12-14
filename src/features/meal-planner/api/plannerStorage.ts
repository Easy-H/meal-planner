import { isRecord, localData, nonnegative } from '../../../common/api/localData';
import { isFood } from '../../recipes/api/types';
import type { IngredientPrices } from '../../inventory/api/types';
import { isDateKey } from './dates';
import { defaultPriorities } from './preferences';
import { makeMeal } from './mealMetrics';
import { categories, maxSlots } from './template';
import type { AutoConfigs, Food, Plan, Template } from './types';

const defaults: AutoConfigs = {
    budget: 100000,
    avoidRepetition: true,
    proteinTarget: 0,
    priorities: defaultPriorities,
    rules: [],
    templates: [{ name: '기본', mealsPerDay: 3, schedule: { 0: 0, 6: 2 }, menus: [] }],
    templateIndex: 0,
    lockedDates: [],
    startDate: '2026-03-24',
    endDate: '2026-03-30'
};

function slotCount(value: unknown): value is number {
    return nonnegative(value) && Number.isInteger(value) && value <= maxSlots;
}

function isSchedule(value: unknown): value is Record<number, number> {
    return isRecord(value) && Object.entries(value).every(([day, count]) => /^[0-6]$/.test(day) && slotCount(count));
}

function isTemplate(value: unknown): value is Template {
    return isRecord(value) && typeof value.name === 'string' && slotCount(value.mealsPerDay) &&
        isSchedule(value.schedule) && Array.isArray(value.menus) && value.menus.length <= maxSlots &&
        value.menus.every(menu => Array.isArray(menu) && menu.length <= maxSlots && menu.every(slot =>
            isRecord(slot) && typeof slot.category === 'string' &&
            (slot.recipeId === undefined || typeof slot.recipeId === 'string')));
}

function isConfig(value: unknown): value is Record<string, unknown> {
    if (!isRecord(value) || !nonnegative(value.budget) || typeof value.avoidRepetition !== 'boolean' ||
        !isDateKey(value.startDate) || !(value.endDate === null || isDateKey(value.endDate))) return false;

    if (value.proteinTarget !== undefined && !nonnegative(value.proteinTarget)) return false;
    if (value.priorities !== undefined && (!Array.isArray(value.priorities) ||
        value.priorities.length !== defaultPriorities.length ||
        !defaultPriorities.every(preference => (value.priorities as unknown[]).includes(preference)))) return false;

    if (value.templates === undefined) {
        return slotCount(value.mealsPerDay) && isSchedule(value.schedule) &&
            Array.isArray(value.categories) && value.categories.every(category => typeof category === 'string') &&
            nonnegative(value.minIngredientInterval);
    }

    return Array.isArray(value.templates) && value.templates.length > 0 && value.templates.every(isTemplate) &&
        nonnegative(value.templateIndex) && Number.isInteger(value.templateIndex) && value.templateIndex < value.templates.length &&
        Array.isArray(value.lockedDates) && value.lockedDates.every(isDateKey) &&
        Array.isArray(value.rules) && value.rules.every(rule =>
            isRecord(rule) && typeof rule.ingredient === 'string' && typeof rule.category === 'string' &&
            nonnegative(rule.interval) && Number.isInteger(rule.interval));
}

type StoredPlan = Record<string, ({ items: Food[]; error?: boolean } | null)[]>;

function isPlan(value: unknown): value is StoredPlan {
    return isRecord(value) && Object.entries(value).every(([date, meals]) =>
        isDateKey(date) && Array.isArray(meals) && meals.every(meal => meal === null ||
            (isRecord(meal) && Array.isArray(meal.items) && meal.items.every(isFood))));
}

const planData = localData('mp_current_plan', isPlan);
const configData = localData('mp_auto_configs', isConfig);

export function readConfig(): AutoConfigs {
    const saved = configData.read({ ...defaults });
    if (isTemplate((saved.templates as unknown[])?.[0])) return { ...defaults, ...saved } as AutoConfigs;

    const menu = ((saved.categories as string[]) ?? categories).map(category => ({ category }));
    const interval = Math.floor(saved.minIngredientInterval as number);
    return {
        ...defaults,
        budget: saved.budget as number,
        avoidRepetition: saved.avoidRepetition as boolean,
        startDate: saved.startDate as string,
        endDate: saved.endDate as string | null,
        templates: [{
            name: '기본', mealsPerDay: saved.mealsPerDay as number, schedule: saved.schedule as Record<number, number>,
            menus: Array.from({ length: maxSlots }, () => menu)
        }],
        rules: interval > 0 ? ['돼지고기', '소고기', '닭고기', '생선'].map(ingredient =>
            ({ ingredient, category: '', interval })) : []
    };
}

export function saveConfig(config: AutoConfigs) {
    configData.write({ ...config });
}

export function readPlan(prices: IngredientPrices): Plan {
    return Object.fromEntries(Object.entries(planData.read({})).map(([date, meals]) => [
        date, meals.map(meal => meal && !meal.error ? makeMeal(meal.items, prices) : null)
    ]));
}

export function savePlan(plan: Plan) {
    planData.write(Object.fromEntries(Object.entries(plan).map(([date, meals]) => [
        date, meals.map(meal => meal ? { items: meal.items } : null)
    ])));
}

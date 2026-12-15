import { isRecord, localData, nonnegative } from '../../../common/api/localData';
import { isFood } from '../../../common/models/food';
import type { IngredientPrices } from '../../../common/models/ingredient';
import { dateKey, isDateKey } from '../domain/dates';
import { isConditionList, newCondition } from '../domain/conditions';
import { customSlotCount, withCustomSlotCount } from '../domain/planSlots';
import { makeMeal } from '../domain/mealMetrics';
import { categories, maxSlots } from '../domain/template';
import type { AutoConfigs, Food, GenerationCondition, IngredientRule, Plan, Template } from '../domain/types';

const legacyPriorities = ['repetition', 'protein'] as const;

const defaults: Omit<AutoConfigs, 'startDate' | 'endDate'> = {
    conditions: [newCondition('budget', 'budget'), newCondition('repetition', 'repetition')],
    templates: [{ name: '기본', mealsPerDay: 3, schedule: { 0: 0, 6: 2 }, menus: [] }],
    templateIndex: 0,
    lockedDates: [],
    useDefaultPeriod: true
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
    if (!isRecord(value) || !isDateKey(value.startDate) ||
        !(value.endDate === null || isDateKey(value.endDate)) ||
        !(value.useDefaultPeriod === undefined || typeof value.useDefaultPeriod === 'boolean')) return false;

    const common = Array.isArray(value.templates) && value.templates.length > 0 && value.templates.every(isTemplate) &&
        slotCountIndex(value.templateIndex, value.templates.length) &&
        Array.isArray(value.lockedDates) && value.lockedDates.every(isDateKey);
    if (Object.hasOwn(value, 'conditions')) return common && isConditionList(value.conditions);
    if (!nonnegative(value.budget) || typeof value.avoidRepetition !== 'boolean') return false;
    if (value.proteinTarget !== undefined && !nonnegative(value.proteinTarget)) return false;
    if (value.priorities !== undefined && (!Array.isArray(value.priorities) ||
        value.priorities.length !== legacyPriorities.length ||
        !legacyPriorities.every(preference => (value.priorities as unknown[]).includes(preference)))) return false;

    if (value.templates === undefined) {
        return slotCount(value.mealsPerDay) && isSchedule(value.schedule) &&
            Array.isArray(value.categories) && value.categories.every(category => typeof category === 'string') &&
            nonnegative(value.minIngredientInterval);
    }

    return common && Array.isArray(value.rules) && value.rules.every(rule =>
        isRecord(rule) && typeof rule.ingredient === 'string' && typeof rule.category === 'string' &&
        nonnegative(rule.interval) && Number.isInteger(rule.interval));
}

function slotCountIndex(value: unknown, length: number) {
    return nonnegative(value) && Number.isInteger(value) && value < length;
}

function migrateConditions(saved: Record<string, unknown>): GenerationCondition[] {
    const interval = Math.floor(saved.minIngredientInterval as number);
    const rules = (saved.rules as IngredientRule[] | undefined) ??
        ['돼지고기', '소고기', '닭고기', '생선'].map(ingredient => ({ ingredient, category: '', interval }));
    const conditions: GenerationCondition[] = [{ id: 'budget', type: 'budget', priority: 'required', amount: saved.budget as number }];
    rules.forEach((rule, index) => {
        if (rule.interval > 0 && rule.ingredient.trim()) conditions.push({
            ...rule, interval: Math.min(rule.interval, Number.MAX_SAFE_INTEGER), ingredient: rule.ingredient.trim(),
            id: `spacing-${index}`, type: 'spacing', priority: 'required'
        });
    });
    for (const type of (saved.priorities as typeof legacyPriorities | undefined) ?? legacyPriorities) {
        if (type === 'repetition' && saved.avoidRepetition) conditions.push(newCondition(type, type));
        if (type === 'protein' && nonnegative(saved.proteinTarget) && saved.proteinTarget > 0) {
            conditions.push({ id: type, type, priority: 'normal', grams: saved.proteinTarget });
        }
    }
    return conditions;
}

type StoredSlots = ({ items: Food[]; error?: boolean } | null)[];
type StoredPlan = Record<string, StoredSlots | { slots: StoredSlots }>;

function isPlan(value: unknown): value is StoredPlan {
    return isRecord(value) && Object.entries(value).every(([date, entry]) => {
        const slots = isRecord(entry) ? entry.slots : entry;
        return isDateKey(date) && Array.isArray(slots) && slots.every(meal => meal === null ||
            (isRecord(meal) && Array.isArray(meal.items) && meal.items.every(isFood)));
    });
}

const planData = localData('mp_current_plan', isPlan);
const configData = localData('mp_auto_configs', isConfig);

export function readConfig(): AutoConfigs {
    const today = new Date();
    const lastDay = new Date(today.getTime());
    lastDay.setDate(lastDay.getDate() + 6);
    const period = { startDate: dateKey(today), endDate: dateKey(lastDay) };
    const saved = configData.read({ ...defaults, ...period });
    // Older settings stored the fixed default without recording whether it was selected.
    const useDefaultPeriod = (saved.useDefaultPeriod as boolean | undefined) ??
        (saved.startDate === '2026-03-24' && saved.endDate === '2026-03-30');
    const menu = ((saved.categories as string[]) ?? categories).map(category => ({ category }));
    const templates = (saved.templates as Template[] | undefined) ?? [{
        name: '기본', mealsPerDay: saved.mealsPerDay as number, schedule: saved.schedule as Record<number, number>,
        menus: Array.from({ length: maxSlots }, () => menu)
    }];
    return {
        conditions: (saved.conditions as GenerationCondition[] | undefined) ?? migrateConditions(saved),
        useDefaultPeriod,
        startDate: useDefaultPeriod ? period.startDate : saved.startDate as string,
        endDate: useDefaultPeriod ? period.endDate : saved.endDate as string | null,
        templates,
        templateIndex: (saved.templateIndex as number | undefined) ?? 0,
        lockedDates: (saved.lockedDates as string[] | undefined) ?? []
    };
}

export function saveConfig(config: AutoConfigs) {
    configData.write({ ...config });
}

export function readPlan(prices: IngredientPrices): Plan {
    return Object.fromEntries(Object.entries(planData.read({})).map(([date, entry]) => {
        const slots = Array.isArray(entry) ? entry : entry.slots;
        const meals = slots.map(meal => meal && !meal.error ? makeMeal(meal.items, prices) : null);
        return [date, Array.isArray(entry) ? meals : withCustomSlotCount(meals)];
    }));
}

export function savePlan(plan: Plan) {
    planData.write(Object.fromEntries(Object.entries(plan).map(([date, meals]) => {
        const slots = meals.map(meal => meal ? { items: meal.items } : null);
        return [date, meals[customSlotCount] ? { slots } : slots];
    })));
}

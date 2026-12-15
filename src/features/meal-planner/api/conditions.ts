import { isRecord, nonnegative } from '../../../common/api/localData';
import type { ConditionPriority, GenerationCondition, Nutrient, NutritionRule } from './types';

export const priorityLabels = {
    required: '필수',
    high: '높음',
    normal: '보통',
    low: '낮음'
} satisfies Record<ConditionPriority, string>;

export const nutrientLabels = {
    protein: '단백질',
    carbs: '탄수화물',
    fat: '지방'
} satisfies Record<Nutrient, string>;

export function nutritionRule(condition: GenerationCondition): (NutritionRule & Pick<GenerationCondition, 'priority'>) | undefined {
    if (condition.type === 'protein') return { ...condition, type: 'nutritionGoal', nutrient: 'protein' };
    if (condition.type === 'nutritionGoal' || condition.type === 'nutritionLimit') return condition;
}

export const conditionLabels = {
    budget: '기간 총예산 상한 (원)',
    dailyBudget: '하루 예산 상한 (원)',
    mealBudget: '끼니당 예산 상한 (원)',
    protein: '하루 영양 목표 (g)',
    nutritionGoal: '하루 영양 목표 (g)',
    nutritionLimit: '하루 영양 상한 (g)',
    repetition: '메뉴 중복 줄이기',
    spacing: '재료 간격 (끼니)'
} satisfies Record<GenerationCondition['type'], string>;

export const conditionTypes = (Object.keys(conditionLabels) as GenerationCondition['type'][])
    .filter(type => type !== 'protein');
export const conditionPriorities = Object.keys(priorityLabels) as ConditionPriority[];

export function newCondition(type: GenerationCondition['type'], id: string): GenerationCondition {
    switch (type) {
        case 'budget': return { id, type, priority: 'required', amount: 100000 };
        case 'dailyBudget': return { id, type, priority: 'required', amount: 30000 };
        case 'mealBudget': return { id, type, priority: 'required', amount: 10000 };
        case 'protein': return { id, type, priority: 'normal', grams: 30 };
        case 'nutritionGoal': return { id, type, nutrient: 'protein', priority: 'normal', grams: 30 };
        case 'nutritionLimit': return { id, type, nutrient: 'protein', priority: 'required', grams: 30 };
        case 'repetition': return { id, type, priority: 'normal' };
        case 'spacing': return { id, type, priority: 'required', ingredient: '', category: '메인반찬', interval: 1 };
    }
}

export function conditionError(condition: GenerationCondition) {
    switch (condition.type) {
        case 'budget':
        case 'dailyBudget':
        case 'mealBudget':
            return nonnegative(condition.amount) ? '' : '0원 이상의 상한액을 입력해 주세요.';
        case 'nutritionLimit':
            if (!Object.hasOwn(nutrientLabels, condition.nutrient)) return '영양소를 선택해 주세요.';
            return nonnegative(condition.grams) ? '' : '0g 이상의 상한을 입력해 주세요.';
        case 'nutritionGoal':
            if (!Object.hasOwn(nutrientLabels, condition.nutrient)) return '영양소를 선택해 주세요.';
            return nonnegative(condition.grams) && condition.grams > 0 ? '' : '0g보다 큰 목표를 입력해 주세요.';
        case 'protein':
            return nonnegative(condition.grams) && condition.grams > 0 ? '' : '0g보다 큰 목표를 입력해 주세요.';
        case 'spacing':
            if (!condition.ingredient.trim()) return '재료명을 입력해 주세요.';
            return Number.isSafeInteger(condition.interval) && condition.interval >= 1
                ? '' : '1 이상의 정수로 금지 간격을 입력해 주세요.';
        case 'repetition': return '';
    }
}

function isCondition(value: unknown): value is GenerationCondition {
    if (!isRecord(value) || typeof value.id !== 'string' || !value.id.trim() ||
        typeof value.priority !== 'string' || !Object.hasOwn(priorityLabels, value.priority) ||
        typeof value.type !== 'string' || !Object.hasOwn(conditionLabels, value.type)) return false;
    if (value.type === 'spacing' && (typeof value.ingredient !== 'string' || typeof value.category !== 'string')) return false;
    return !conditionError(value as GenerationCondition);
}

export function isConditionList(value: unknown): value is GenerationCondition[] {
    if (!Array.isArray(value) || !value.every(isCondition)) return false;
    return new Set(value.map(condition => condition.id)).size === value.length;
}

export function redundantConditionIds(conditions: GenerationCondition[]) {
    const ordered = conditions.filter(condition => !conditionError(condition)).toSorted(comparePriority);
    const redundant = ordered.filter((condition, index) => ordered.some((other, otherIndex) => {
        if (otherIndex === index || !coversCondition(other, condition)) return false;
        if (otherIndex < index) return true;
        return other.priority === 'required' && condition.priority === 'required' && !coversCondition(condition, other);
    }));
    return new Set(redundant.map(condition => condition.id));
}

function comparePriority(a: GenerationCondition, b: GenerationCondition) {
    return conditionPriorities.indexOf(a.priority) - conditionPriorities.indexOf(b.priority);
}

function coversCondition(other: GenerationCondition, condition: GenerationCondition) {
    switch (condition.type) {
        case 'budget':
        case 'dailyBudget':
        case 'mealBudget': return other.type === condition.type && other.amount <= condition.amount;
        case 'protein':
        case 'nutritionGoal':
        case 'nutritionLimit': {
            const rule = nutritionRule(condition)!;
            const candidate = nutritionRule(other);
            return candidate?.type === rule.type && candidate.nutrient === rule.nutrient &&
                (rule.type === 'nutritionGoal' ? candidate.grams >= rule.grams : candidate.grams <= rule.grams);
        }
        case 'repetition': return other.type === 'repetition';
        case 'spacing':
            if (other.type !== 'spacing' || other.ingredient.trim() !== condition.ingredient.trim()) return false;
            if (other.priority === 'required') {
                return (!other.category || other.category === condition.category) && other.interval >= condition.interval;
            }
            return other.category === condition.category && other.interval === condition.interval;
    }
}

export function getNutritionTargets(conditions: GenerationCondition[]) {
    const targets = new Map<string, NutritionRule & Pick<GenerationCondition, 'priority'>>();
    for (const condition of conditions.toSorted(comparePriority)) {
        const rule = nutritionRule(condition);
        if (!rule) continue;
        const key = `${rule.nutrient}:${rule.type}`;
        const previous = targets.get(key);
        if (!previous || (rule.priority === 'required' && (
            rule.type === 'nutritionGoal' ? rule.grams > previous.grams : rule.grams < previous.grams
        ))) targets.set(key, rule);
    }
    return [...targets.values()];
}

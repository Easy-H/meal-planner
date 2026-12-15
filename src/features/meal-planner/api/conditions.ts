import { isRecord, nonnegative } from '../../../common/api/localData';
import type { ConditionPriority, GenerationCondition } from './types';

export const priorityLabels = {
    required: '매우 높음(필수)',
    high: '높음',
    normal: '보통',
    low: '낮음'
} satisfies Record<ConditionPriority, string>;

export const conditionLabels = {
    budget: '기간 총예산',
    protein: '하루 단백질 목표',
    repetition: '메뉴 중복 줄이기',
    spacing: '재료 간격'
} satisfies Record<GenerationCondition['type'], string>;

export const conditionTypes = Object.keys(conditionLabels) as GenerationCondition['type'][];
export const conditionPriorities = Object.keys(priorityLabels) as ConditionPriority[];

export function newCondition(type: GenerationCondition['type'], id: string): GenerationCondition {
    switch (type) {
        case 'budget': return { id, type, priority: 'required', amount: 100000 };
        case 'protein': return { id, type, priority: 'normal', grams: 30 };
        case 'repetition': return { id, type, priority: 'normal' };
        case 'spacing': return { id, type, priority: 'required', ingredient: '', category: '메인반찬', interval: 1 };
    }
}

export function conditionError(condition: GenerationCondition) {
    switch (condition.type) {
        case 'budget':
            return nonnegative(condition.amount) ? '' : '0원 이상의 상한액을 입력해 주세요.';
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
    const singletons = value.filter(condition => condition.type !== 'spacing');
    return new Set(value.map(condition => condition.id)).size === value.length &&
        new Set(singletons.map(condition => condition.type)).size === singletons.length;
}

export function getProteinTarget(conditions: GenerationCondition[]) {
    return conditions.find(condition => condition.type === 'protein')?.grams ?? 0;
}

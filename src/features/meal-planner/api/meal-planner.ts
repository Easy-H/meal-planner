import type { IngredientPrices } from '../../inventory/api/types';
import { checkMeal, positionLabel } from './constraint';
import { isConditionList, nutritionRule } from './conditions';
import { makeConditionEvaluator } from './conditionEvaluation';
import type { CheckedMeal, Position } from './constraint';
import { dateRange } from './dates';
import { candidatePools, compareScores, mealCandidates } from './mealCandidates';
import { makeMeal, mealMetrics } from './mealMetrics';
import { matchesFixedMenus, matchesRecipe, mealCount, menuSlots } from './template';
import type { AutoConfigs, Food, GenerationMode, NutritionRule, Plan } from './types';

const searchLimit = 25000;
type Target = { date: string; index: number; excluded?: Food[] };
type Result = { plan: Plan; limited?: boolean; warning?: string; error?: never } | { error: string; plan?: never };

export function generatePlan(
    config: AutoConfigs, existing: Plan, foods: Food[], prices: IngredientPrices,
    mode: GenerationMode = 'fill', target?: Target
): Result {
    const dates = dateRange(config.startDate, config.endDate);
    if (!dates.length) return { error: '유효한 시작일과 종료일을 선택해주세요.' };
    if (!isConditionList(config.conditions)) return { error: '생성 조건의 입력값을 확인해 주세요.' };
    const template = config.templates[config.templateIndex];
    const locked = new Set(config.lockedDates);
    if (target && (!dates.includes(target.date) || locked.has(target.date) || !Number.isInteger(target.index) ||
        target.index < 0 || target.index >= mealCount(template, target.date))) {
        return { error: `${target.date}의 선택한 끼니는 추천할 수 없습니다.` };
    }

    const rules = config.conditions.filter(condition => condition.type === 'spacing');
    const scheduled: Position[] = [];
    const preserved: CheckedMeal[] = [];
    const neighbors: CheckedMeal[] = [];
    const result: Plan = { ...existing };
    const allDates = [...dates, ...Object.keys(existing)].sort();
    let order = 0;

    for (const date of dateRange(allDates[0], allDates[allDates.length - 1])) {
        const inRange = date >= config.startDate && date <= dates[dates.length - 1];
        const old = existing[date] ?? [];
        const count = mealCount(template, date);
        const isLocked = locked.has(date);
        const keep = target !== undefined || mode === 'fill' || isLocked;
        if (inRange) {
            if (isLocked && old.length !== count) return { error: `${date}의 날짜 잠금과 템플릿 끼니 수가 충돌합니다.` };
            if (keep && old.slice(count).some(Boolean)) return { error: `${date}에 템플릿 범위를 벗어난 기존 끼니가 있습니다.` };
            result[date] = Array.from({ length: count }, (_, index) => keep ? old[index] ?? null : null);
        }

        const length = inRange || count === 0 ? count : Math.max(count, old.length);
        for (let index = 0; index < length; index++, order++) {
            const position = { date, index, order };
            const replacing = target?.date === date && target.index === index;
            const meal = inRange ? result[date][index] : old[index];
            if (inRange && keep && !replacing && (meal || isLocked) && !matchesFixedMenus(meal, template, index)) {
                return { error: `${positionLabel(position)}의 기존 식단과 템플릿 고정 메뉴가 충돌합니다.` };
            }
            if (inRange && (replacing || (!meal && !isLocked && !target))) {
                scheduled.push(position);
            } else if (meal && !meal.error && (inRange || rules.length > 0)) {
                const checked = checkMeal(position, meal, prices, rules);
                if (inRange) preserved.push(checked);
                else if (checked.uses.some(Boolean)) neighbors.push(checked);
            }
        }
    }

    const fixed = new Map<number, CheckedMeal>();
    for (const position of scheduled) {
        const items: Food[] = [];
        for (const slot of menuSlots(template, position.index)) {
            const { recipeId } = slot;
            if (recipeId === undefined) continue;
            const recipe = foods.find(food => matchesRecipe(food, recipeId));
            if (!recipe) return { error: `${positionLabel(position)}의 고정 레시피가 삭제되었습니다.` };
            items.push(recipe);
        }
        if (!items.length) continue;
        fixed.set(position.order, checkMeal(position, makeMeal(items, prices), prices, rules));
    }
    const nutritionDates = target ? [target.date] : dates.filter(date => mealCount(template, date) > 0);
    const evaluator = makeConditionEvaluator(config.conditions, scheduled, nutritionDates, preserved, fixed, neighbors, target?.excluded ?? [], target);
    const baseline = evaluator.evaluate([]);
    if (baseline.violations.length) return { error: baseline.violations.join(' ') };
    if (!scheduled.length) return { plan: result, warning: baseline.warning };

    const chosen: CheckedMeal[] = [];
    const heuristics = evaluator.ordered.flatMap<NutritionRule | { type: 'repetition' }>(condition =>
        condition.type === 'repetition' ? condition : nutritionRule(condition) ?? []);
    const usesRepetition = heuristics.some(condition => condition.type === 'repetition');
    const nutritionByFood = heuristics.some(condition => condition.type !== 'repetition')
        ? new Map(foods.map(food => [food, mealMetrics([food], prices).nutrition])) : undefined;
    let best: CheckedMeal[] | undefined;
    let bestScore: number[] | undefined;
    let bestWarning = '';
    const iterators: Generator<Food[]>[] = [];
    let attempts = 0;
    let depth = 0;
    const failures = new Set<string>();
    const retainFailures = (reasons: string[]) => {
        for (const reason of reasons) if (failures.size < 8) failures.add(reason);
    };
    while (depth >= 0 && attempts < searchLimit) {
        const position = scheduled[depth];
        if (!iterators[depth]) {
            const slots = menuSlots(template, position.index);
            const usage = new Map<string, number>();
            if (usesRepetition) {
                for (const entry of [...preserved, ...chosen]) {
                    for (const item of entry.meal.items) usage.set(item.name, (usage.get(item.name) ?? 0) + 1);
                }
            }
            const pools = candidatePools(slots, foods, food => [
                ...heuristics.map(condition => {
                    if (condition.type === 'repetition') return usage.get(food.name) ?? 0;
                    const grams = nutritionByFood?.get(food)?.[condition.nutrient] ?? 0;
                    return condition.type === 'nutritionGoal' ? -grams : grams;
                }),
                target?.excluded?.some(item => item.name === food.name) ? 1 : 0
            ]);
            const empty = pools.findIndex(pool => !pool.length);
            if (empty >= 0 || slots.length === 0) {
                const slot = slots[empty];
                return { error: `${positionLabel(position)}에 사용할 레시피가 없습니다. (${slot?.recipeId ?? slot?.category ?? '메뉴 슬롯 없음'})` };
            }
            iterators[depth] = mealCandidates(pools);
        }

        const next = iterators[depth].next();
        if (next.done) {
            iterators.pop();
            depth--;
            chosen.pop();
            continue;
        }

        attempts++;
        chosen.push(checkMeal(position, makeMeal(next.value, prices), prices, rules));
        const { score, violations, warning } = evaluator.evaluate(chosen);
        if (violations.length) {
            retainFailures(violations);
            chosen.pop();
            continue;
        }
        if (chosen.length === scheduled.length) {
            if (!bestScore || compareScores(score, bestScore) < 0) {
                best = [...chosen];
                bestScore = score;
                bestWarning = warning;
            }
            chosen.pop();
            if (score.every(value => value === 0)) break;
            continue;
        }
        depth++;
    }

    if (!best) {
        const reasons = [
            attempts >= searchLimit ? '탐색 한도 내에서 필수 조건을 충족하는 조합을 찾지 못했습니다.' : '필수 조건을 충족하는 조합이 없습니다.',
            ...failures
        ];
        return { error: reasons.filter(Boolean).join(' ') };
    }
    for (const entry of best) result[entry.date][entry.index] = entry.meal;
    return { plan: result, warning: bestWarning, limited: attempts >= searchLimit && !bestScore?.every(value => value === 0) };
}

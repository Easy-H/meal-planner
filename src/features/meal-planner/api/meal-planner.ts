import type { IngredientPrices } from '../../inventory/api/types';
import { checkMeal, exceedsBudget, findIntervalConflict, positionLabel } from './constraint';
import type { CheckedMeal, Position } from './constraint';
import { dateRange } from './dates';
import { candidatePools, mealCandidates } from './mealCandidates';
import { compareScores, makeScorer } from './preferences';
import { makeMeal, mealMetrics } from './mealMetrics';
import { matchesFixedMenus, matchesRecipe, mealCount, menuSlots } from './template';
import type { AutoConfigs, Food, GenerationMode, Plan } from './types';

const searchLimit = 25000;
type Target = { date: string; index: number; excluded?: Food[] };
type Result = { plan: Plan; limited?: boolean; error?: never } | { error: string; plan?: never };

export function generatePlan(
    config: AutoConfigs, existing: Plan, foods: Food[], prices: IngredientPrices,
    mode: GenerationMode = 'fill', target?: Target
): Result {
    const dates = dateRange(config.startDate, config.endDate);
    if (!dates.length) return { error: '유효한 시작일과 종료일을 선택해주세요.' };
    if (!Number.isFinite(config.budget) || config.budget < 0) return { error: '예산 상한을 확인해주세요.' };
    const template = config.templates[config.templateIndex];
    const locked = new Set(config.lockedDates);
    if (target && (!dates.includes(target.date) || locked.has(target.date) ||
        target.index < 0 || target.index >= mealCount(template, target.date))) {
        return { error: `${target.date}의 선택한 끼니는 추천할 수 없습니다.` };
    }

    const rules = config.rules.filter(rule => rule.ingredient && rule.interval > 0);
    const scheduled: Position[] = [];
    const preserved: CheckedMeal[] = [];
    const neighbors: CheckedMeal[] = [];
    const result: Plan = { ...existing };
    const allDates = [...dates, ...Object.keys(existing)].sort();
    let order = 0;
    let committedCost = 0;
    const missing = new Set<string>();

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

        const length = inRange ? count : Math.max(count, old.length);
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
                if (inRange) {
                    committedCost += checked.cost;
                    checked.missing.forEach(name => missing.add(`${name} (${positionLabel(position)})`));
                    preserved.push(checked);
                } else if (checked.uses.some(Boolean)) {
                    neighbors.push(checked);
                }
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
        const checked = checkMeal(position, makeMeal(items, prices), prices, rules);
        committedCost += checked.cost;
        checked.missing.forEach(name => missing.add(`${name} (${positionLabel(position)})`));
        fixed.set(position.order, checked);
    }
    if (missing.size) return { error: `가격을 확인할 수 없는 재료: ${[...missing].join(', ')}` };
    const commitments = [...preserved, ...fixed.values()].sort((a, b) => a.order - b.order);
    if (exceedsBudget(committedCost, config.budget)) {
        let subtotal = 0;
        const crossing = commitments.find(meal => {
            subtotal += meal.cost;
            return exceedsBudget(subtotal, config.budget);
        });
        const location = crossing ? ` (${positionLabel(crossing)})` : '';
        return { error: `보존된 끼니와 고정 메뉴 비용이 기간 예산을 초과합니다.${location}` };
    }
    for (const [index, meal] of commitments.entries()) {
        const conflict = findIntervalConflict(meal, commitments.slice(0, index).concat(neighbors), rules);
        if (conflict) return { error: conflict };
    }

    if (!scheduled.length) return { plan: result };

    const chosen: CheckedMeal[] = [];
    const scorer = makeScorer(config, scheduled, preserved, target?.excluded ?? []);
    const proteinByFood = new Map(foods.map(food => [food, mealMetrics([food], prices).nutrition.protein]));
    let best: CheckedMeal[] | undefined;
    let bestScore: number[] | undefined;
    const incrementalCost = (meal: CheckedMeal) => Math.max(0, meal.cost - (fixed.get(meal.order)?.cost ?? 0));
    const iterators: Generator<Food[]>[] = [];
    let attempts = 0;
    let depth = 0;
    let lastError = '';
    while (depth >= 0 && attempts < searchLimit) {
        const position = scheduled[depth];
        if (!iterators[depth]) {
            const slots = menuSlots(template, position.index);
            const usage = new Map<string, number>();
            if (scorer.priorities.includes('repetition')) {
                for (const entry of [...preserved, ...chosen]) {
                    for (const item of entry.meal.items) usage.set(item.name, (usage.get(item.name) ?? 0) + 1);
                }
            }
            const pools = candidatePools(slots, foods, food => [
                ...scorer.priorities.map(preference => preference === 'protein'
                    ? -(proteinByFood.get(food) ?? 0) : (usage.get(food.name) ?? 0)),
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
            const previous = chosen.pop();
            if (previous) committedCost -= incrementalCost(previous);
            continue;
        }

        attempts++;
        const meal = makeMeal(next.value, prices);
        const checked = checkMeal(position, meal, prices, rules);
        if (checked.missing.size) {
            checked.missing.forEach(name => missing.add(name));
            continue;
        }
        const conflict = checked.uses.some(Boolean) && findIntervalConflict(checked, commitments.concat(neighbors, chosen), rules);
        if (conflict || exceedsBudget(committedCost + incrementalCost(checked), config.budget)) {
            lastError = conflict || `${positionLabel(position)}에서 기간 예산을 초과합니다.`;
            continue;
        }
        chosen.push(checked);
        const score = scorer.score(chosen);
        if (bestScore && compareScores(score, bestScore) >= 0) {
            chosen.pop();
            continue;
        }
        if (chosen.length === scheduled.length) {
            best = [...chosen];
            bestScore = score;
            chosen.pop();
            if (score.every(value => value === 0)) break;
            continue;
        }

        committedCost += incrementalCost(checked);
        depth++;
    }

    if (!best) {
        const reasons = [
            attempts >= searchLimit ? '탐색 한도 내에서 필수 조건을 충족하는 조합을 찾지 못했습니다.' : '필수 조건을 충족하는 조합이 없습니다.',
            lastError,
            missing.size ? `가격을 확인할 수 없는 재료: ${[...missing].join(', ')}` : ''
        ];
        return { error: reasons.filter(Boolean).join(' ') };
    }
    for (const entry of best) result[entry.date][entry.index] = entry.meal;
    return { plan: result, limited: attempts >= searchLimit && !bestScore?.every(value => value === 0) };
}

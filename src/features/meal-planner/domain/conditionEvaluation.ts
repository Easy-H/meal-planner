import { conditionLabels, conditionPriorities, nutrientLabels, nutritionRule } from './conditions';
import { positionLabel } from './constraint';
import type { CheckedMeal, Position } from './constraint';
import type { BudgetRule, Food, GenerationCondition } from './types';

type SpacingCondition = Extract<GenerationCondition, { type: 'spacing' }>;

function spacingViolations(meals: CheckedMeal[], neighbors: CheckedMeal[], rule: SpacingCondition, index: number) {
    const using = meals.filter(meal => meal.uses[index]).sort((a, b) => a.order - b.order);
    const outside = neighbors.filter(meal => meal.uses[index]);
    let count = 0;
    let reason = '';
    function record(meal: CheckedMeal, other: CheckedMeal) {
        count++;
        reason ||= `${positionLabel(meal)}와 ${positionLabel(other)}의 재료 간격 충돌 (${rule.ingredient})`;
    }
    for (const [i, meal] of using.entries()) {
        for (let j = i - 1; j >= 0 && meal.order - using[j].order <= rule.interval; j--) {
            record(meal, using[j]);
        }
        for (const other of outside) {
            if (Math.abs(meal.order - other.order) <= rule.interval) record(meal, other);
        }
    }
    return { count, reason };
}

function budgetWarning(meals: CheckedMeal[]) {
    const missing = meals.flatMap(meal => [...meal.missing].map(name => `${name} (${positionLabel(meal)})`));
    return missing.length ? `가격을 확인할 수 없는 재료: ${missing.join(', ')}` : '';
}

function evaluateBudget(condition: BudgetRule, meals: CheckedMeal[], target?: Pick<Position, 'date' | 'index'>) {
    const scopedMeals = !target || condition.type === 'budget' ? meals : meals.filter(meal =>
        meal.date === target.date && (condition.type === 'dailyBudget' || meal.index === target.index));
    const warning = budgetWarning(scopedMeals);
    if (warning) return { amount: Infinity, reason: warning, warning };

    const totals = new Map<string, number>();
    for (const meal of scopedMeals) {
        const scope = condition.type === 'budget' ? '' :
            condition.type === 'dailyBudget' ? meal.date : positionLabel(meal);
        totals.set(scope, (totals.get(scope) ?? 0) + meal.cost);
    }
    let amount = 0;
    let reason = '';
    for (const [scope, cost] of totals) {
        const excess = cost - condition.amount;
        if (Number.isFinite(cost) && excess <= Number.EPSILON * Math.max(1, cost, condition.amount) * 8) continue;
        amount += Number.isFinite(cost) ? excess : Infinity;
        reason ||= scope ? `${scope}${condition.type === 'dailyBudget' ? '의 하루' : '의'} 예산을 초과합니다.`
            : '기간 예산을 초과합니다.';
    }
    return { amount, reason, warning };
}

export function makeConditionEvaluator(
    conditions: GenerationCondition[], scheduled: Position[], nutritionDates: string[],
    preserved: CheckedMeal[], fixed: Map<number, CheckedMeal>, neighbors: CheckedMeal[], excluded: Food[],
    target?: Pick<Position, 'date' | 'index'>
) {
    const ordered = conditions.toSorted((a, b) =>
        conditionPriorities.indexOf(a.priority) - conditionPriorities.indexOf(b.priority));
    const spacing = conditions.filter(condition => condition.type === 'spacing');
    const lastSlot = new Map(scheduled.map(({ date }, index) => [date, index]));
    const excludedNames = new Set(excluded.map(item => item.name));

    return {
        ordered,
        evaluate(chosen: readonly CheckedMeal[]) {
            const complete = chosen.length === scheduled.length;
            const meals = [...preserved, ...chosen, ...scheduled.slice(chosen.length).flatMap(({ order }) => {
                const meal = fixed.get(order);
                return meal ? [meal] : [];
            })].sort((a, b) => a.order - b.order);
            const score: number[] = [];
            let warning = '';
            const violations: string[] = [];
            for (const condition of ordered) {
                if (!complete && condition.priority !== 'required') continue;
                let amount = 0;
                let reason: string = conditionLabels[condition.type] + ' 조건을 충족하지 못했습니다.';
                switch (condition.type) {
                    case 'budget':
                    case 'dailyBudget':
                    case 'mealBudget': {
                        const result = evaluateBudget(condition, meals, target);
                        amount = result.amount;
                        reason = result.reason;
                        warning ||= result.warning;
                        break;
                    }
                    case 'protein':
                    case 'nutritionGoal':
                    case 'nutritionLimit': {
                        const rule = nutritionRule(condition)!;
                        const isLimit = rule.type === 'nutritionLimit';
                        const dailyTotals = new Map<string, number>();
                        for (const { date, meal } of meals) {
                            dailyTotals.set(date, (dailyTotals.get(date) ?? 0) + meal.nutrition[rule.nutrient]);
                        }
                        for (const date of nutritionDates) {
                            if (!isLimit && (lastSlot.get(date) ?? -1) >= chosen.length) continue;
                            const total = dailyTotals.get(date) ?? 0;
                            const difference = isLimit ? total - rule.grams : rule.grams - total;
                            if (difference > Number.EPSILON * Math.max(1, rule.grams, total) * 8) {
                                if (amount === 0) {
                                    const nutrient = nutrientLabels[rule.nutrient];
                                    reason = isLimit ? `${date}의 하루 ${nutrient} 상한을 초과합니다.`
                                        : `${date}의 하루 ${nutrient} 목표를 충족하지 못했습니다.`;
                                }
                                amount += difference;
                            }
                        }
                        break;
                    }
                    case 'repetition': {
                        const names = meals.flatMap(({ meal }) => meal.items.map(item => item.name));
                        amount = names.length - new Set(names).size;
                        break;
                    }
                    case 'spacing': {
                        const result = spacingViolations(meals, neighbors, condition, spacing.indexOf(condition));
                        amount = result.count;
                        reason = result.reason;
                    }
                }
                if (condition.priority !== 'required') score.push(amount);
                else if (amount > 0) violations.push(reason);
            }
            const overlap = chosen.reduce((sum, { meal }) =>
                sum + meal.items.filter(item => excludedNames.has(item.name)).length, 0);
            return { score: [...score, overlap], violations, warning };
        }
    };
}

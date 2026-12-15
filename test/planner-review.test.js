import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparePlanClear } from '../src/features/meal-planner/domain/clearPlan.ts';
import { analyzePlan } from '../src/features/meal-planner/domain/planAnalysis.ts';
import { makeMeal } from '../src/features/meal-planner/domain/mealMetrics.ts';

const friday = '2026-03-06', saturday = '2026-03-07', sunday = '2026-03-08', monday = '2026-03-09';
const beef = { name: '불고기', category: '메인반찬', ingredients: { 소고기: 100 } };
const bean = { name: '두부', category: '메인반찬', ingredients: { 콩: 100 } };
const unknown = { name: '미등록', category: '메인반찬', ingredients: { 미등록: 50 } };
const prices = { 소고기: { purchasePrice: 200, purchaseWeight: 200, protein: 10, carbs: 0, fat: 2 }, 콩: 0 };
const beefMeal = makeMeal([beef], prices);
const beanMeal = makeMeal([bean], prices);

test('counts and clears only occupied, unlocked dates in the requested scope', () => {
    const plan = { [friday]: [beefMeal], [saturday]: [null, beefMeal, beanMeal], [sunday]: [null], [monday]: [beanMeal] };
    const period = preparePlanClear(plan, [monday], { start: saturday, end: monday });
    assert.deepEqual(period, {
        next: { [friday]: [beefMeal], [sunday]: [null], [monday]: [beanMeal] }, days: 1, meals: 2
    });
    const all = preparePlanClear(plan, [monday]);
    assert.deepEqual(all, { next: { [sunday]: [null], [monday]: [beanMeal] }, days: 2, meals: 3 });
    assert.equal(plan[saturday].length, 3);
});

test('counts valid meal days and distinguishes free ingredients from missing prices and nutrition', () => {
    const plan = {
        [friday]: [beefMeal], [saturday]: [beanMeal, null, makeMeal([unknown], prices)], [sunday]: [null],
        [monday]: [{ ...beefMeal, error: true }]
    };
    const report = analyzePlan(plan, prices, saturday, monday);
    assert.equal(report.mealDays, 1);
    assert.equal(report.totalCost, 0);
    assert.equal(report.missingNutrition, 2);
    assert.equal(report.details.find(detail => detail.name === '콩').cost, 0);
    assert.equal(report.details.find(detail => detail.name === '미등록').cost, undefined);
    assert.equal(analyzePlan(plan, prices, sunday, monday).mealDays, 0);
});

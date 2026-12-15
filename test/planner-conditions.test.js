import { test } from 'node:test';
import assert from 'node:assert/strict';

import { generatePlan } from '../src/features/meal-planner/domain/meal-planner.ts';
import { getNutritionTargets, isConditionList, redundantConditionIds } from '../src/features/meal-planner/domain/conditions.ts';
import { makeMeal } from '../src/features/meal-planner/domain/mealMetrics.ts';
import { dailyNutrition } from '../src/features/meal-planner/domain/mealMetrics.ts';

const saturday = '2026-03-07', monday = '2026-03-09';

const beef = { id: 1, name: '불고기', category: '메인반찬', ingredients: { 소고기: 100 }, style: ['한식'] };
const bean = { id: 2, name: '두부', category: '메인반찬', ingredients: { 콩: 100 }, style: ['중식'] };
const unknown = { id: 5, name: '미등록', category: '메인반찬', ingredients: { 미등록: 50 }, style: ['한식'] };
const prices = { 소고기: { purchasePrice: 200, purchaseWeight: 200, protein: 10, carbs: 0, fat: 2 }, 콩: 0, 고가: 300 };
const beefMeal = makeMeal([beef], prices);
const beanMeal = makeMeal([bean], prices);
const menu = [{ category: '메인반찬' }];
const fixed = [{ category: '메인반찬', recipeId: '1' }];
const template = { name: '테스트', mealsPerDay: 2, schedule: { 0: 0 }, menus: [menu, menu] };
const rule = { ingredient: '소고기', category: '메인반찬', interval: 1 };
const budget = (amount, priority = 'required') => ({ id: 'budget', type: 'budget', priority, amount });
const protein = (grams, priority = 'normal') => ({ id: 'protein', type: 'protein', priority, grams });
const repetition = (priority = 'normal') => ({ id: 'repetition', type: 'repetition', priority });
const spacing = (priority = 'required') => ({ ...rule, id: 'spacing', type: 'spacing', priority });
const config = { startDate: saturday, endDate: monday, conditions: [budget(100), spacing()],
    templates: [template], templateIndex: 0, lockedDates: [] };
const generate = (patch = {}, plan = {}, foods = [beef, bean], mode, target) =>
    generatePlan({ ...config, ...patch }, plan, foods, prices, mode, target);

test('orders unknown costs after known costs within a preferred budget', () => {
    const settings = { endDate: saturday, templates: [{ ...template, mealsPerDay: 1 }] };
    const known = generate({ ...settings, conditions: [budget(0, 'normal')] }, {}, [unknown, beef]);
    assert.equal(known.plan[saturday][0].items[0].id, beef.id);
    assert.equal(known.warning, '');
    const preferred = generate({ ...settings, conditions: [budget(0, 'normal')] }, {}, [unknown]);
    assert.match(preferred.warning, /가격.*미등록/);
    const removed = generate({ ...settings, conditions: [] }, {}, [unknown]);
    assert.equal(removed.plan[saturday][0].items[0].id, unknown.id);
    assert.equal(removed.warning, '');
});

test('counts blank slots and applies spacing as a preference across the period boundary', () => {
    const conditions = [protein(20, 'high'), spacing('normal')];
    const settings = { startDate: monday, endDate: monday, conditions };
    const previous = { [saturday]: [null, beefMeal] };
    const soft = generate(settings, previous);
    assert.deepEqual(soft.plan[monday].map(meal => meal.items[0].id), [1, 1]);
    const strict = generate({ ...settings, conditions: [protein(20), spacing()] }, previous);
    assert.deepEqual(strict.plan[monday].map(meal => meal.items[0].id), [2, 1]);
    const blank = generate({ ...settings, conditions: [protein(20), spacing()] }, { [saturday]: [beefMeal, null] });
    assert.equal(blank.plan[monday][0].items[0].id, 1);
});

test('checks required protein when each day is complete and keeps the existing plan on failure', () => {
    const previous = { [saturday]: [beefMeal, null] };
    const settings = { endDate: saturday, conditions: [protein(20, 'required')] };
    assert.equal(dailyNutrition(generate(settings, previous).plan[saturday]).protein, 20);
    const target = { date: saturday, index: 1 };
    assert.equal(dailyNutrition(generate(settings, previous, [beef, bean], 'fill', target).plan[saturday]).protein, 20);
    const failed = generate({ ...settings, conditions: [...settings.conditions, repetition('required')] }, previous);
    assert.match(failed.error, /단백질|중복/);
    assert.equal(failed.plan, undefined);
    assert.deepEqual(previous[saturday], [beefMeal, null]);
});

test('applies the period budget, fixed recipes and locks to single-slot recommendations', () => {
    const settings = { conditions: [budget(100)], templates: [{ ...template, menus: [fixed, menu] }] };
    const previous = { [saturday]: [beefMeal, beanMeal], [monday]: [null, beanMeal] };
    const target = { date: monday, index: 0 };
    assert.match(generate(settings, previous, [beef, bean], 'fill', target).error, /예산/);
    assert.match(generate(settings, previous, [beef, bean]).error, /예산/);
    const allowed = { ...settings, conditions: [budget(200)], lockedDates: [saturday] };
    const result = generate(allowed, previous, [beef, bean], 'fill', target);
    assert.deepEqual(result.plan[monday], [beefMeal, beanMeal]);
    assert.deepEqual(result.plan[saturday], previous[saturday]);
    assert.match(generate(allowed, previous, [beef, bean], 'fill', { date: saturday, index: 0 }).error, /추천/);
    assert.deepEqual(previous[monday], [null, beanMeal]);
});

test('distinguishes the search limit from exhausted candidates', () => {
    const foods = Array.from({ length: 160 }, (_, index) => ({ ...bean, id: index, name: String(index) }));
    const settings = { endDate: saturday, conditions: [protein(1, 'required')] };
    assert.match(generate(settings, {}, foods).error, /탐색 한도/);
    assert.match(generate(settings, {}, [bean]).error, /^필수 조건을 충족하는 조합이 없습니다/);
    const best = generate({ ...settings, conditions: [protein(1)] }, {}, foods);
    assert.ok(best.plan);
    assert.equal(best.limited, true);
});

test('combines a required budget cap with a tighter preferred budget', () => {
    const conditions = [budget(100), { ...budget(0, 'normal'), id: 'preferred-budget' }];
    const settings = { endDate: saturday, templates: [{ ...template, mealsPerDay: 1 }], conditions };
    const result = generate(settings);
    assert.equal(result.plan[saturday][0].items[0].id, bean.id);
    assert.equal(generate(settings, {}, [beef]).plan[saturday][0].items[0].id, beef.id);
});

test('warns on overlapping conditions only when another condition already covers them', () => {
    const conditions = [
        budget(100),
        { ...budget(90), id: 'tighter-budget' },
        { ...budget(80, 'high'), id: 'preferred-budget' },
        { ...protein(20, 'required'), id: 'minimum' },
        { ...protein(30, 'required'), id: 'stronger-minimum' },
        { ...protein(40, 'high'), id: 'preferred-protein' },
        repetition('high'),
        { ...repetition(), id: 'repeated-repetition' },
        spacing(),
        { ...spacing(), id: 'all-categories', category: '', interval: 2 },
        { ...spacing(), id: 'other-ingredient', ingredient: '콩' }
    ];
    assert.equal(isConditionList(conditions), true);
    assert.equal(isConditionList([...conditions, budget(120)]), false);
    assert.deepEqual(redundantConditionIds(conditions), new Set(['budget', 'minimum', 'repeated-repetition', 'spacing']));
    assert.equal(getNutritionTargets(conditions)[0].grams, 30);
});


test('applies daily carb goals and fat limits to generation and single-slot recommendations', () => {
    const rice = { ...bean, name: '밥', ingredients: { 쌀: 100 } };
    const knownPrices = { ...prices, 쌀: { purchasePrice: 100, purchaseWeight: 100, carbs: 30, protein: 0, fat: 0 } };
    const conditions = [
        { id: 'carbs', type: 'nutritionGoal', nutrient: 'carbs', grams: 30, priority: 'required' },
        { id: 'fat', type: 'nutritionLimit', nutrient: 'fat', grams: 2, priority: 'required' }
    ];
    const settings = { ...config, conditions };
    const previous = { [saturday]: [beefMeal, null] };
    const result = generatePlan(settings, previous, [beef, rice], knownPrices);
    for (const date of [saturday, monday]) {
        const nutrition = dailyNutrition(result.plan[date]);
        assert.ok(nutrition.carbs >= 30);
        assert.ok(nutrition.fat <= 2);
    }
    const recommended = generatePlan(settings, previous, [beef, rice], knownPrices, 'fill', { date: saturday, index: 1 });
    assert.equal(recommended.plan[saturday][1].items[0].name, '밥');
    const limit = { ...conditions[1], grams: 0 };
    assert.match(generatePlan({ ...settings, conditions: [limit] }, previous, [beef, rice], knownPrices).error, /지방 상한/);
    const preferred = generatePlan({ ...settings, conditions: [{ ...limit, priority: 'high' }] }, previous, [beef, rice], knownPrices);
    assert.equal(preferred.plan[saturday][1].items[0].name, '밥');
    assert.equal(isConditionList([limit]), true);
    assert.equal(isConditionList([{ ...limit, nutrient: 'invalid' }]), false);
});

test('applies meal and daily budget limits at their respective scopes', () => {
    const dayCap = { ...budget(100), id: 'daily', type: 'dailyBudget' };
    const mealCap = { ...budget(100), id: 'meal', type: 'mealBudget' };
    const previous = { [saturday]: [beefMeal, null] };
    const result = generate({ conditions: [mealCap, dayCap] }, previous, [beef, unknown, bean]);
    assert.equal(result.plan[saturday][1].items[0].id, bean.id);
    for (const date of [saturday, monday]) {
        assert.ok(result.plan[date].reduce((sum, meal) => sum + meal.totalCost, 0) <= 100);
    }
    assert.match(generate({ conditions: [{ ...mealCap, amount: 99 }] }, previous).error, /1번째 끼니의 예산/);
    assert.match(generate({ conditions: [dayCap] }, { [saturday]: [beefMeal, beefMeal] }).error, /하루 예산/);
    assert.match(generate({ endDate: saturday, conditions: [mealCap] }, {}, [unknown]).error, /가격/);
    const preferred = generate({ endDate: saturday, conditions: [{ ...dayCap, amount: 0, priority: 'high' }] }, previous);
    assert.equal(preferred.plan[saturday][1].items[0].id, bean.id);
    assert.equal(isConditionList([dayCap, mealCap]), true);
    assert.deepEqual(redundantConditionIds([dayCap, mealCap]), new Set());
});

test('checks the recommended meal and its date against the new budget limits', () => {
    const previous = { [saturday]: [beefMeal, beefMeal], [monday]: [beefMeal, null] };
    const target = { date: monday, index: 1 };
    const mealCap = { ...budget(100), id: 'meal', type: 'mealBudget' };
    const dayCap = { ...budget(100), id: 'daily', type: 'dailyBudget' };
    const result = generate({ conditions: [mealCap, dayCap] }, previous, [beef, bean], 'fill', target);
    assert.equal(result.plan[monday][1].items[0].id, bean.id);
    assert.deepEqual(result.plan[saturday], previous[saturday]);
    assert.match(generate({ conditions: [dayCap] }, previous, [beef], 'fill', target).error, /하루 예산/);
    assert.match(generate({ conditions: [{ ...mealCap, amount: 99 }] }, previous, [beef], 'fill', target).error,
        /2번째 끼니의 예산/);
    assert.match(generate({ conditions: [dayCap, budget(200)] }, previous, [bean], 'fill', target).error, /기간 예산/);
});

test('keeps the first meal when preferred scores tie', () => {
    const other = { ...bean, id: 42, name: '콩조림' };
    const settings = { endDate: saturday, conditions: [protein(1)],
        templates: [{ ...template, mealsPerDay: 1 }] };
    for (const foods of [[bean, other], [other, bean]]) {
        assert.equal(generate(settings, {}, foods).plan[saturday][0].items[0].id, foods[0].id);
    }
});

test('returns an unlimited result when the meal at attempt 25,000 is optimal', () => {
    const pool = (category, size) => Array.from({ length: size }, (_, index) => ({
        ...bean, id: index, category, name: category + index,
        ingredients: index === size - 1 ? { 콩: 100 } : { 고가: 100 }
    }));
    const main = pool('메인반찬', 100);
    const side = pool('밑반찬', 250);
    const settings = { endDate: saturday, conditions: [budget(0, 'normal')],
        templates: [{ ...template, mealsPerDay: 1, menus: [[...menu, { category: '밑반찬' }]] }] };
    const result = generate(settings, {}, [...main, ...side]);
    assert.equal(result.limited, false);
    assert.deepEqual(result.plan[saturday][0].items, [main.at(-1), side.at(-1)]);
});

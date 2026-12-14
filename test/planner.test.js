import { test } from 'node:test';
import assert from 'node:assert/strict';

import { generatePlan } from '../src/features/meal-planner/api/meal-planner.ts';
import { readPlan, savePlan, readConfig, saveConfig } from '../src/features/meal-planner/api/plannerStorage.ts';
import { dateRange } from '../src/features/meal-planner/api/dates.ts';
import { makeMeal } from '../src/features/meal-planner/api/mealMetrics.ts';
import { LocalRecipe } from '../src/features/recipes/api/LocalRecipe.ts';
import { priceService } from '../src/features/inventory/api/priceService.ts';
import { analyzePlan } from '../src/features/meal-planner/api/planAnalysis.ts';
import { dailyNutrition } from '../src/features/meal-planner/api/preferences.ts';
import { prepareExcel, exportExcel } from '../src/features/meal-planner/api/excelExport.ts';
import { read, utils, write } from 'xlsx';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const friday = '2026-03-06', saturday = '2026-03-07', sunday = '2026-03-08', monday = '2026-03-09';

const beef = { id: 1, name: '불고기', category: '메인반찬', ingredients: { 소고기: 100 }, style: ['한식'] };
const bean = { id: 2, name: '두부', category: '메인반찬', ingredients: { 콩: 100 }, style: ['중식'] };
const soup = { id: 3, name: '소고기 국', category: '국', ingredients: { 소고기: 100 }, style: ['한식'] };
const costly = { id: 4, name: '고가 메뉴', category: '메인반찬', ingredients: { 고가: 100 }, style: ['한식'] };
const unknown = { id: 5, name: '미등록', category: '메인반찬', ingredients: { 미등록: 50 }, style: ['한식'] };
const prices = { 소고기: { purchasePrice: 200, purchaseWeight: 200, protein: 10, carbs: 0, fat: 2 }, 콩: 0, 고가: 300 };
const beefMeal = makeMeal([beef], prices);
const beanMeal = makeMeal([bean], prices);
const menu = [{ category: '메인반찬' }];
const fixed = [{ category: '메인반찬', recipeId: '1' }];
const template = { name: '테스트', mealsPerDay: 2, schedule: { 0: 0 }, menus: [menu, menu] };
const rule = { ingredient: '소고기', category: '메인반찬', interval: 1 };
const config = { startDate: saturday, endDate: monday, budget: 100, avoidRepetition: false, proteinTarget: 0, priorities: ['repetition', 'protein'],
    templates: [template], templateIndex: 0, rules: [rule], lockedDates: [] };
const generate = (patch = {}, plan = {}, foods = [beef, bean], mode, target) =>
    generatePlan({ ...config, ...patch }, plan, foods, prices, mode, target);

test('restores legacy data and preserves malformed originals', () => {
    const storage = new Map();
    Object.defineProperty(globalThis, 'localStorage', { value: {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value)
    }});
    storage.set('mp_prices', JSON.stringify(prices));
    storage.set('mp_recipes_data', JSON.stringify([beef, bean]));
    assert.deepEqual(priceService.getPrices(), prices);
    assert.deepEqual(LocalRecipe.getRecipes(), [beef, bean]);
    LocalRecipe.saveRecipes([{ ...beef, name: '수정한 불고기' }, bean]);
    priceService.savePrices({ ...prices, 콩: 25 });
    assert.equal(LocalRecipe.getRecipes()[0].name, '수정한 불고기');
    assert.equal(priceService.getPrices().콩, 25);
    storage.set('mp_current_plan', JSON.stringify({ [saturday]: [null, { ...beefMeal, allIngredients: {} }] }));
    const restored = readPlan(prices);
    assert.deepEqual(restored[saturday][1].allIngredients, new Set(['소고기']));
    assert.equal(restored[saturday][1].nutrition.protein, 10);
    assert.equal(restored[saturday][1].totalCost, 100);
    assert.equal(makeMeal([bean], prices).totalCost, 0);
    assert.equal(makeMeal([unknown], prices).totalCost, undefined);
    savePlan(restored);
    assert.deepEqual(readPlan(prices), restored);
    storage.set('mp_current_plan', '{invalid');
    assert.deepEqual(readPlan(prices), {});
    assert.equal(storage.get('mp_current_plan'), '{invalid');
    savePlan(restored);
    assert.equal(storage.get('mp_current_plan_invalid_backup'), '{invalid');
    storage.set('mp_auto_configs', JSON.stringify({ startDate: saturday, endDate: monday, budget: 100,
        avoidRepetition: true, minIngredientInterval: 2, mealsPerDay: 2, schedule: { 0: 0 }, categories: ['메인반찬'] }));
    const migrated = readConfig();
    assert.equal(migrated.templates[0].schedule[0], 0);
    assert.equal(migrated.rules[0].interval, 2);
    assert.deepEqual(migrated.lockedDates, []);
    const next = generatePlan(migrated, readPlan(prices), LocalRecipe.getRecipes(), prices);
    assert.ok(next.plan, next.error);
    assert.equal(next.plan[saturday][0].items[0].id, 2);
    assert.equal(next.plan[saturday][1].items[0].name, beef.name);
    assert.deepEqual(migrated.priorities, ['repetition', 'protein']);
    assert.equal(migrated.proteinTarget, 0);
    const saved = { ...config, lockedDates: [saturday], proteinTarget: 30, priorities: ['protein', 'repetition'] };
    saveConfig(saved);
    assert.deepEqual(readConfig(), saved);

    const { proteinTarget, priorities, ...previous } = saved;
    storage.set('mp_auto_configs', JSON.stringify(previous));
    assert.deepEqual(readConfig(), { ...previous, proteinTarget: 0, priorities: ['repetition', 'protein'] });
    assert.equal(proteinTarget, 30);
    assert.equal(priorities[0], 'protein');
});

test('uses default counts, skips Sunday and walks across DST', () => {
    assert.deepEqual(dateRange(friday, monday), [friday, saturday, sunday, monday]);
    const generated = generate();
    assert.ok(generated.plan, generated.error);
    assert.equal(generated.plan[saturday].length, 2);
    assert.deepEqual(generated.plan[sunday], []);
    assert.equal(generated.plan[monday].length, 2);
});

const restored = { [saturday]: [null, beefMeal] };

test('preserves locked slots and reports budget and interval conflicts', () => {
    const locked = generate({ lockedDates: [saturday] }, restored, [beef, bean], 'regenerate');
    assert.ok(locked.plan, locked.error);
    assert.deepEqual(locked.plan[saturday], [null, beefMeal]);
    assert.equal(locked.plan[monday][0].items[0].id, 2);
    assert.deepEqual(restored[saturday], [null, beefMeal]);
    const clash = generate({ lockedDates: [saturday], templates: [{ ...template, mealsPerDay: 1 }] }, restored);
    assert.match(clash.error, /2026-03-07.*잠금/);
    const mealConflict = generate({ budget: 300 }, { [saturday]: [null, beefMeal], [monday]: [beefMeal] });
    assert.match(mealConflict.error, /2026-03-09.*2026-03-07.*소고기/);
    assert.match(generate({ budget: 99 }, restored).error, /예산/);
});

test('checks mixed styles, template recipes and missing prices', () => {
    const mixed = generate({ endDate: saturday, templates: [{ ...template, mealsPerDay: 1, menus: [[...menu, { category: '국' }]] }] },
        {}, [costly, bean, soup]);
    assert.deepEqual(mixed.plan[saturday][0].items.map(item => item.id), [2, 3]);
    const fixedMenu = generate({ endDate: saturday, templates: [{ ...template, menus: [menu, fixed] }] }, {}, [beef, bean], 'regenerate');
    assert.deepEqual(fixedMenu.plan[saturday].map(meal => meal.items[0].id), [2, 1]);
    assert.match(generate({ endDate: saturday, templates: [{ ...template, menus: [fixed, fixed] }] }).error, /예산/);
    assert.match(generate({ endDate: saturday, budget: 200, templates: [{ ...template, menus: [fixed, fixed] }] }).error, /간격/);
    assert.match(generate({}, {}, [unknown]).error, /가격.*미등록/);
    assert.match(generate({}, { [saturday]: [makeMeal([unknown], prices)] }).error, /미등록.*2026-03-07/);
});

test('recommends a single slot with the shared hard constraints', () => {
    const recommended = generate({}, restored, [beef, bean], 'fill', { date: saturday, index: 1, excluded: [bean] });
    assert.equal(recommended.plan[saturday][1].items[0].id, 1);
    assert.deepEqual(recommended.plan[monday], [null, null]);
    assert.equal(recommended.plan[saturday][0], null);
    assert.match(generate({ lockedDates: [saturday] }, restored, [beef, bean], 'fill', { date: saturday, index: 1 }).error, /추천/);
});

test('checks period boundaries and backtracks for a feasible plan', () => {
    const boundary = generate({ startDate: monday, endDate: monday, budget: 500 },
        { [saturday]: [beanMeal, beefMeal] }, [beef, bean]);
    assert.equal(boundary.plan[monday][0].items[0].id, 2);
    const backtrack = generate({ endDate: saturday, rules: [], templates: [{ ...template, menus: [menu, [{ category: '국' }]] }] },
        {}, [beef, bean, soup]);
    assert.deepEqual(backtrack.plan[saturday].map(meal => meal.items[0].id), [2, 3]);
});

test('reversing priorities changes the chosen plan without relaxing hard constraints', () => {
    const settings = { endDate: saturday, budget: 200, proteinTarget: 20, avoidRepetition: true, rules: [] };
    const proteinFirst = generate({ ...settings, priorities: ['protein', 'repetition'] }).plan[saturday];
    const repetitionFirst = generate({ ...settings, priorities: ['repetition', 'protein'] }).plan[saturday];
    assert.deepEqual(proteinFirst.map(meal => meal.items[0].id), [1, 1]);
    assert.ok(repetitionFirst.some(meal => meal.items[0].id === 2));
    assert.equal(dailyNutrition(proteinFirst).protein, 20);
    assert.equal(dailyNutrition(repetitionFirst).protein, 10);
    const constrained = generate({ ...settings, priorities: ['protein', 'repetition'], rules: [rule] });
    assert.equal(dailyNutrition(constrained.plan[saturday]).protein, 10);
});

test('scores the full day including locked or preserved recipes and stops awarding protein at the target', () => {
    const settings = { endDate: saturday, proteinTarget: 10, priorities: ['protein', 'repetition'],
        avoidRepetition: true, budget: 200, rules: [] };
    const stored = { [saturday]: [beefMeal, null] };
    const result = generate(settings, stored);
    assert.equal(result.plan[saturday][1].items[0].id, 2);
    assert.equal(dailyNutrition(result.plan[saturday]).protein, 10);
    assert.deepEqual(stored, { [saturday]: [beefMeal, null] });
});

test('matches analysis protein and cost to the calendar using the stored period', () => {
    const settings = { endDate: monday, proteinTarget: 10, priorities: ['protein', 'repetition'] };
    saveConfig({ ...config, ...settings });
    const period = readConfig();
    const result = generate(settings, { [friday]: [beefMeal] });
    assert.ok(result.plan, result.error);
    savePlan(result.plan);
    const plan = readPlan(prices);
    const calendarProtein = [saturday, sunday, monday].reduce((sum, date) => sum + dailyNutrition(plan[date]).protein, 0);
    const analysis = analyzePlan(plan, prices, period.startDate, period.endDate);
    assert.equal(analysis.totalNutrition.protein, calendarProtein);
    assert.equal(analysis.totalCost, 100);
});

test('exports a readable Excel file with sorted dates and aligned slots', async () => {
    const plan = { [monday]: [beanMeal], [saturday]: [null, beefMeal] };
    const { workbook } = await prepareExcel(plan);
    const decoded = read(write(workbook, { type: 'buffer', bookType: 'xlsx' }));
    assert.deepEqual(utils.sheet_to_json(decoded.Sheets['식단표'], { header: 1 }), [
        ['날짜', '식단 1', '식단 2'], [saturday, '-', beef.name], [monday, bean.name]
    ]);

    const parent = await mkdtemp(join(tmpdir(), 'meal-planner-excel-'));
    const previousDirectory = process.cwd();
    try {
        process.chdir(parent);
        await exportExcel(plan, saturday, sunday);
        const file = await readFile(join(parent, `MealPlan_${saturday}_${sunday}.xlsx`));
        const exported = read(file);
        assert.deepEqual(exported.SheetNames, ['식단표']);
        assert.deepEqual(utils.sheet_to_json(exported.Sheets['식단표'], { header: 1 }), [
            ['날짜', '식단 1', '식단 2'], [saturday, '-', beef.name]
        ]);
    } finally {
        process.chdir(previousDirectory);
        await rm(parent, { recursive: true, force: true });
    }
});

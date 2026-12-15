import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareDateLock, prepareManualMeal, prepareSlotClear, prepareSlotResize } from '../src/features/meal-planner/domain/editPlan.ts';
import { makeMeal } from '../src/features/meal-planner/domain/mealMetrics.ts';

const date = '2026-03-09';
const config = {
    lockedDates: [],
    templates: [{ mealsPerDay: 2, schedule: { 1: 3 } }],
    templateIndex: 0
};
const foods = [{ name: '두부', category: '메인반찬', ingredients: { 콩: 100 } }];
const prices = { 콩: 200 };
const meal = makeMeal(foods, prices);
const slot = { date, index: 1 };

test('locked dates reject manual saves and slot clearing', () => {
    const plan = { [date]: [meal, null] };
    const locked = { ...config, lockedDates: [date] };
    assert.equal(prepareManualMeal(plan, locked, slot, foods, prices), undefined);
    assert.equal(prepareSlotClear(plan, locked.lockedDates, slot), undefined);
});

test('manual saves fill empty slots, use the weekday count and preserve longer arrays', () => {
    assert.deepEqual(prepareManualMeal({}, config, slot, foods, prices), { [date]: [null, meal, null] });

    const plan = { [date]: [meal, null, null, meal, null] };
    assert.deepEqual(prepareManualMeal(plan, config, slot, [], prices), undefined);
    const saved = prepareManualMeal(plan, config, slot, foods, prices);
    assert.deepEqual(saved[date], [meal, meal, null, meal, null]);
    assert.deepEqual(prepareSlotClear(saved, [], { date, index: 3 })[date], [meal, meal, null, null, null]);
    assert.equal(prepareSlotClear({}, [], slot), undefined);
    assert.deepEqual(plan[date], [meal, null, null, meal, null]);
    assert.equal(saved[date][3], meal);
});

test('locking preserves occupied extra slots and unlocking changes only configuration', () => {
    const plan = { [date]: [meal, null, null, meal, null] };
    const locked = prepareDateLock(plan, config, date);
    assert.deepEqual(locked.plan[date], [meal, null, null, meal]);
    assert.deepEqual(locked.config.lockedDates, [date]);
    assert.deepEqual(prepareDateLock(locked.plan, locked.config, date), { config });
    assert.deepEqual(prepareDateLock({}, config, date).plan[date], [null, null, null]);
    assert.deepEqual(plan[date], [meal, null, null, meal, null]);
    assert.deepEqual(config.lockedDates, []);
});

test('clearing keeps a customized slot while deleting removes it below the template count', () => {
    const added = prepareSlotResize({}, config, date);
    assert.deepEqual(added[date], [null, null, null, null]);

    const filled = prepareManualMeal(added, config, { date, index: 3 }, foods, prices);
    const emptied = prepareSlotClear(filled, [], { date, index: 3 }, config.templates[0]);
    assert.deepEqual(emptied[date], [null, null, null, null]);

    const deleted = prepareSlotResize(prepareSlotResize(emptied, config, date, 1), config, date, 1);
    const locked = prepareDateLock(deleted, config, date);
    assert.deepEqual(locked.plan[date], [null, null]);
    assert.equal(prepareSlotResize(locked.plan, locked.config, date), undefined);
});

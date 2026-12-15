import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeMeal } from '../src/features/meal-planner/domain/mealMetrics.ts';
import { prepareExcel, exportExcel } from '../src/features/meal-planner/adapters/excelExport.ts';
import { read, utils, write } from 'xlsx';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const saturday = '2026-03-07', sunday = '2026-03-08', monday = '2026-03-09';
const beef = { id: 1, name: '불고기', category: '메인반찬', ingredients: { 소고기: 100 } };
const bean = { id: 2, name: '두부', category: '메인반찬', ingredients: { 콩: 100 } };
const beefMeal = makeMeal([beef], {});
const beanMeal = makeMeal([bean], {});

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

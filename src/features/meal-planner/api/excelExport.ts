import type { Plan } from './types';

export async function prepareExcel(plan: Plan) {
    const { utils, writeFile } = await import('xlsx');
    const rows = Object.keys(plan).sort().map(date => ({
        날짜: date,
        ...Object.fromEntries(plan[date].map((meal, index) => [`식단 ${index + 1}`, meal?.name ?? '-']))
    }));
    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, utils.json_to_sheet(rows), '식단표');
    return { workbook, writeFile };
}

export async function exportExcel(plan: Plan, startDate: string, endDate: string | null) {
    const { workbook, writeFile } = await prepareExcel(plan);
    writeFile(workbook, `MealPlan_${startDate}_${endDate}.xlsx`);
}

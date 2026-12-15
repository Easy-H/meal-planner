import type { Plan } from '../domain/types';

export type ExportFormat = 'xlsx' | 'csv';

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

export async function exportExcel(plan: Plan, startDate: string, endDate: string | null, format: ExportFormat = 'xlsx') {
    const scopedPlan = Object.fromEntries(Object.entries(plan).filter(([date]) =>
        endDate && date >= startDate && date <= endDate));
    const { workbook, writeFile } = await prepareExcel(scopedPlan);
    writeFile(workbook, `MealPlan_${startDate}_${endDate}.${format}`, { bookType: format });
}

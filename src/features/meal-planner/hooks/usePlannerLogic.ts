import { useState } from 'react';
import { exportExcel } from '../api/excelExport';
import { priceService } from '../../inventory/api/priceService';
import { LocalRecipe } from '../../recipes/api/LocalRecipe';
import { generatePlan } from '../api/meal-planner';
import { readConfig, readPlan, saveConfig, savePlan } from '../api/plannerStorage';
import { mealCount } from '../api/template';
import { makeMeal } from '../api/mealMetrics';
import type { AutoConfigs, Food, GenerationMode, Plan } from '../api/types';

type Selector = { date: string; index: number };

export function usePlannerLogic() {
    const [foods] = useState(LocalRecipe.getRecipes);
    const [prices] = useState(priceService.getPrices);
    const [autoConfigs, setAutoConfigs] = useState(readConfig);
    const [plan, setPlan] = useState(() => readPlan(prices));
    const [isConfigOpen, setIsConfigOpen] = useState(false);
    const [selectorConfig, setSelectorConfig] = useState<Selector | null>(null);
    const [viewMode, setViewMode] = useState('grid');
    const [error, setError] = useState('');
    const [generationNotice, setGenerationNotice] = useState('');
    const [exporting, setExporting] = useState(false);
    const { startDate, endDate, lockedDates } = autoConfigs;
    const template = autoConfigs.templates[autoConfigs.templateIndex];

    function persist(nextPlan?: Plan, nextConfig?: AutoConfigs) {
        try {
            if (nextPlan) {
                savePlan(nextPlan);
                setPlan(nextPlan);
            }
            if (nextConfig) {
                saveConfig(nextConfig);
                setAutoConfigs(nextConfig);
            }
            setError('');
            setGenerationNotice('');
            return true;
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : '식단 데이터를 저장할 수 없습니다.');
            return false;
        }
    }

    function handleSaveManualMeal(items: Food[]) {
        if (!selectorConfig || !items.length) return;
        const { date, index } = selectorConfig;
        if (lockedDates.includes(date)) return;
        const meals = Array.from({ length: Math.max(mealCount(template, date), plan[date]?.length ?? 0) },
            (_, slot) => plan[date]?.[slot] ?? null);
        meals[index] = makeMeal(items, prices);
        if (persist({ ...plan, [date]: meals })) setSelectorConfig(null);
    }

    function handleAutoFill(config = autoConfigs, mode: GenerationMode = 'fill') {
        setGenerationNotice('');
        const generated = generatePlan(config, plan, foods, prices, mode);
        if (generated.error !== undefined) {
            setError(generated.error);
            return;
        }
        if (persist(generated.plan, config)) {
            setIsConfigOpen(false);
            if (generated.limited) setGenerationNotice('탐색 한도까지 확인한 조합 중 우선순위에 가장 잘 맞는 식단을 저장했습니다.');
        }
    }

    function handleGetSingleAutoMeal(excluded: Food[]) {
        if (!selectorConfig) return null;
        const generated = generatePlan(autoConfigs, plan, foods, prices, 'fill', { ...selectorConfig, excluded });
        if (generated.error !== undefined) return generated.error;
        return generated.plan[selectorConfig.date][selectorConfig.index]?.items ?? null;
    }

    function handleClearSlot(date: string, index: number) {
        if (lockedDates.includes(date) || !plan[date]) return;
        const meals = [...plan[date]];
        meals[index] = null;
        persist({ ...plan, [date]: meals });
    }

    function toggleLock(date: string) {
        if (lockedDates.includes(date)) {
            persist(undefined, { ...autoConfigs, lockedDates: lockedDates.filter(value => value !== date) });
            return;
        }
        const lastFilled = (plan[date]?.findLastIndex(Boolean) ?? -1) + 1;
        const length = Math.max(mealCount(template, date), lastFilled);
        const meals = Array.from({ length }, (_, index) => plan[date]?.[index] ?? null);
        persist({ ...plan, [date]: meals }, { ...autoConfigs, lockedDates: [...lockedDates, date] });
    }

    function handleReset() {
        if (confirm('잠금이 없는 날짜의 끼니를 모두 초기화하시겠습니까?')) {
            persist(Object.fromEntries(Object.entries(plan).filter(([date]) => lockedDates.includes(date))));
        }
    }

    async function handleExportExcel() {
        setExporting(true);
        try {
            await exportExcel(plan, startDate, endDate);
        } catch {
            setError('엑셀 파일을 내보낼 수 없습니다. 다시 시도해 주세요.');
        } finally {
            setExporting(false);
        }
    }

    return {
        foods, prices, plan, startDate, endDate, template, lockedDates, error, exporting, generationNotice,
        setDates: (start: string, end: string | null) => persist(undefined, { ...autoConfigs, startDate: start, endDate: end }),
        saveSettings: (config: AutoConfigs) => { if (persist(undefined, config)) setIsConfigOpen(false); },
        toggleLock, handleReset, isConfigOpen, setIsConfigOpen, selectorConfig, setSelectorConfig,
        viewMode, setViewMode, autoConfigs, handleSaveManualMeal, handleAutoFill, handleGetSingleAutoMeal,
        handleExportExcel, handleClearSlot,
        currentMeal: selectorConfig ? plan[selectorConfig.date]?.[selectorConfig.index] : null
    };
}

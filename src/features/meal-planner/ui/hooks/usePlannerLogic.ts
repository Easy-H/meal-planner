import { useState } from 'react';
import { exportExcel } from '../../adapters/excelExport';
import { priceService } from '../../../inventory/api/priceService';
import { LocalRecipe } from '../../../recipes/api/LocalRecipe';
import { generatePlan } from '../../domain/meal-planner';
import { readConfig, readPlan, saveConfig, savePlan } from '../../adapters/plannerStorage';
import { mealCount } from '../../domain/template';
import { preparePlanClear } from '../../domain/clearPlan';
import { makeMeal } from '../../domain/mealMetrics';
import type { AutoConfigs, Food, GenerationMode, GeneratorSettings, Plan } from '../../domain/types';

type Selector = { date: string; index: number };

export function usePlannerLogic() {
    const [foods] = useState(LocalRecipe.getRecipes);
    const [prices] = useState(priceService.getPrices);
    const [autoConfigs, setAutoConfigs] = useState(readConfig);
    const [plan, setPlan] = useState(() => readPlan(prices));
    const [isConfigOpen, setIsConfigOpen] = useState(false);
    const [selectorConfig, setSelectorConfig] = useState<Selector | null>(null);
    const [viewMode, setViewMode] = useState(() => window.matchMedia('(min-width: 768px)').matches ? 'grid' : 'list');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [exporting, setExporting] = useState(false);
    const { startDate, endDate, lockedDates } = autoConfigs;
    const template = autoConfigs.templates[autoConfigs.templateIndex];

    function clearFeedback() {
        setError('');
        setNotice('');
    }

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
            clearFeedback();
            return true;
        } catch {
            setNotice('');
            setError('식단 데이터를 저장하지 못했습니다. 다시 시도해 주세요.');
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
        if (persist({ ...plan, [date]: meals })) {
            setSelectorConfig(null);
            setNotice('끼니를 저장했습니다.');
        }
    }

    function handleGenerate(settings: GeneratorSettings, mode: GenerationMode) {
        if (!endDate) return;
        const config = { ...autoConfigs, ...settings };
        setNotice('');
        const generated = generatePlan(config, plan, foods, prices, mode);
        if (generated.error !== undefined) {
            setError(generated.error);
            return;
        }
        if (persist(generated.plan, config)) {
            setIsConfigOpen(false);
            const message = generated.limited
                ? '탐색 한도까지 확인한 조합 중 우선순위에 가장 잘 맞는 식단을 저장했습니다.'
                : '식단 생성을 완료했습니다.';
            setNotice([message, generated.warning].filter(Boolean).join(' '));
        }
    }

    function handleGetSingleAutoMeal(excluded: Food[]) {
        if (!selectorConfig) return null;
        const generated = generatePlan(autoConfigs, plan, foods, prices, 'fill', { ...selectorConfig, excluded });
        if (generated.error !== undefined) return generated.error;
        const items = generated.plan[selectorConfig.date][selectorConfig.index]?.items;
        const limitNotice = generated.limited ? '탐색 한도까지 확인한 조합 중 우선순위에 가장 잘 맞는 끼니입니다.' : '';
        return items ? { items, notice: [limitNotice, generated.warning].filter(Boolean).join(' ') } : null;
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

    function handleClearPeriod() {
        if (!endDate) return;
        const { next, days, meals } = preparePlanClear(plan, lockedDates, { start: startDate, end: endDate });
        const label = `${startDate} ~ ${endDate}`;
        if (confirm(`${label}의 잠금 해제 식단을 삭제하시겠습니까?\n삭제 대상은 ${days}일, 끼니 ${meals}개입니다.`) && meals && persist(next)) {
            setNotice(`${days}일의 끼니 ${meals}개를 삭제했습니다.`);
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
        foods, prices, plan, startDate, endDate, template, lockedDates, error, exporting, notice, clearFeedback,
        setDates: (start: string, end: string) => persist(undefined, { ...autoConfigs, startDate: start, endDate: end }),
        saveSettings: (settings: GeneratorSettings) => {
            if (persist(undefined, { ...autoConfigs, ...settings })) {
                setIsConfigOpen(false);
                setNotice('생성 설정을 저장했습니다.');
            }
        },
        toggleLock, handleClearPeriod, isConfigOpen, setIsConfigOpen, selectorConfig, setSelectorConfig,
        viewMode, setViewMode, autoConfigs, handleSaveManualMeal, handleGenerate, handleGetSingleAutoMeal,
        handleExportExcel, handleClearSlot,
        currentMeal: selectorConfig ? plan[selectorConfig.date]?.[selectorConfig.index] : null
    };
}

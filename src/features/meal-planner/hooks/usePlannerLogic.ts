import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { priceService } from '../../inventory/api/priceService';
import { Recipe, LocalRecipe as recipeService } from '../../recipes/api/LocalRecipe';
import { DynamicBudgetConstraint, IngredientIntervalConstraint, RepetitionPenaltyStrategy } from '../api/constraint';
import { MealPlanner } from '../api/meal-planner';
import { AutoConfigs, Food, Meal, MealPlannerConfig, Plan } from '../api/types';
import { IngredientPrices } from '../../inventory/api/types';

type SelectorConfig = {
    date: string;
    index: number;
}

type ExcelRow = {
    "날짜": string;
    [key: string]: string | number;
}

export function usePlannerLogic() {
    const [foods, setFoods] = useState<Recipe[]>([]);
    const [prices, setPrices] = useState<IngredientPrices>({});
    const [autoConfigs, setAutoConfigs] = useState<AutoConfigs>(() => {
        const saved = localStorage.getItem('mp_auto_configs');
        if (saved) return JSON.parse(saved);
        return {
            budget: 100000,
            avoidRepetition: true,
            minIngredientInterval: 3,
            mealsPerDay: 3,
            schedule: { 0: 0, 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2 },
            categories: ["주식", "국", "메인반찬", "밑반찬"],
            startDate: '2026-03-24',
            endDate: '2026-03-30'
        };
    });

    const [plan, setPlan] = useState<Plan>(() => {
        const saved = localStorage.getItem('mp_current_plan');
        return saved ? JSON.parse(saved) : {};
    });

    const [startDate, setStartDate] = useState<string>(autoConfigs.startDate);
    const [endDate, setEndDate] = useState<string | null>(autoConfigs.endDate);
    const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);
    const [selectorConfig, setSelectorConfig] = useState<SelectorConfig | null>(null);
    const [viewMode, setViewMode] = useState<string>('grid');

    useEffect(() => {
        setFoods(recipeService.getRecipes());
        setPrices(priceService.getPrices());
    }, []);

    useEffect(() => {
        localStorage.setItem('mp_current_plan', JSON.stringify(plan));
    }, [plan]);

    useEffect(() => {
        localStorage.setItem('mp_auto_configs', JSON.stringify({ ...autoConfigs, startDate, endDate }));
    }, [autoConfigs, startDate, endDate]);

    const handleSaveManualMeal = (selectedItems: Food[]) => {
        if (!selectorConfig) return;
        const { date, index } = selectorConfig;
        const totalCost = selectedItems.reduce((sum, item) => {
            return sum + Object.entries(item.ingredients || {}).reduce((s, [n, w]) => {
                const data = prices[n];
                const cost = (typeof data === 'object') ? (w / (data.purchaseWeight || 100)) * data.purchasePrice : (data * w / 100);
                return s + (cost || 0);
            }, 0);
        }, 0);

        const newPlan = { ...plan };
        if (!newPlan[date]) newPlan[date] = Array(autoConfigs.mealsPerDay).fill(null);
        newPlan[date][index] = {
            name: selectedItems.map(it => it.name).join(' + '),
            items: selectedItems,
            totalCost,
            allIngredients: new Set(selectedItems.flatMap(it => Object.keys(it.ingredients || {}))),
            nutrition: { carbs: 0, protein: 0, fat: 0 },
            isFixed: true
        } as Meal;
        setPlan(newPlan);
        setSelectorConfig(null);
    };

    const handleAutoFill = (configsFromModal?: AutoConfigs) => {
        const currentConfigs = configsFromModal || autoConfigs;
        const finalStart = currentConfigs.startDate || startDate;
        const finalEnd = currentConfigs.endDate || endDate;
        if (!finalStart || !finalEnd) return alert("시작일과 종료일을 모두 선택해주세요.");

        const config: MealPlannerConfig = {
            startDate: finalStart, endDate: finalEnd as string, foods,
            ingredientPrices: prices, categories: currentConfigs.categories,
            schedule: currentConfigs.schedule, mealsPerDay: currentConfigs.mealsPerDay,
        };
        const planner = new MealPlanner(config);
        planner.addConstraints(new DynamicBudgetConstraint(Number(currentConfigs.budget)));
        if (currentConfigs.avoidRepetition) planner.addConstraints(new RepetitionPenaltyStrategy(-5000));
        if (currentConfigs.minIngredientInterval > 0) {
            ["돼지고기", "소고기", "닭고기", "생선"].forEach(ing => {
                planner.addConstraints(new IngredientIntervalConstraint(ing, currentConfigs.minIngredientInterval));
            });
        }
        setPlan(planner.generate(plan));
        setIsConfigOpen(false);
    };

    const handleGetSingleAutoMeal = (currentSelection: Food[] = []): Food[] | null => {
        if (!selectorConfig) return null;
        const config: MealPlannerConfig = {
            startDate, endDate: endDate as string, foods, ingredientPrices: prices,
            categories: autoConfigs.categories, schedule: autoConfigs.schedule, mealsPerDay: autoConfigs.mealsPerDay,
        };
        const planner = new MealPlanner(config);
        planner.addConstraints(new DynamicBudgetConstraint(Number(autoConfigs.budget)));
        planner.generate(plan);
        const bestMeal = planner.findBestMeal(selectorConfig.date, selectorConfig.index, currentSelection.map(it => it.name));
        if (bestMeal.error) { alert(bestMeal.reason); return null; }
        return bestMeal.items;
    };

    const handleExportExcel = () => {
        const sortedDates = Object.keys(plan).sort();
        const excelData: ExcelRow[] = sortedDates.map(date => {
            const row: any = { "날짜": date };
            plan[date].forEach((meal, idx) => { row[`식단 ${idx + 1}`] = meal ? meal.name : "-"; });
            return row;
        });
        const worksheet = XLSX.utils.json_to_sheet(excelData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "식단표");
        XLSX.writeFile(workbook, `MealPlan_${startDate}_${endDate}.xlsx`);
    };

    const handleClearSlot = (date: string, index: number) => {
        const newPlan = { ...plan };
        if (newPlan[date]) {
            newPlan[date] = newPlan[date].filter((_, i) => i !== index);
            if (newPlan[date].length === 0) delete newPlan[date];
            setPlan(newPlan);
        }
    };

    return {
        foods, plan, setPlan, startDate, setStartDate, endDate, setEndDate,
        isConfigOpen, setIsConfigOpen, selectorConfig, setSelectorConfig,
        viewMode, setViewMode, autoConfigs, setAutoConfigs,
        handleSaveManualMeal, handleAutoFill, handleGetSingleAutoMeal,
        handleExportExcel, handleClearSlot,
        currentMeal: selectorConfig ? plan[selectorConfig.date]?.[selectorConfig.index] : null
    };
}
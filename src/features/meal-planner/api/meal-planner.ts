import { ConstraintStrategy, StrategyContext } from './constraint';
import { Food, Meal, Plan, MealPlannerConfig } from './types';

export class MealPlanner {
    private config: MealPlannerConfig;
    private strategies: ConstraintStrategy[];
    private history: any[];

    constructor(config: MealPlannerConfig) {
        this.config = config;
        this.strategies = [];
        this.history = [];
    }

    addConstraints(strategy: ConstraintStrategy): void {
        if (strategy.init) strategy.init(this);
        this.strategies.push(strategy);
    }

    getMealsPerDay(date: string | Date): number {
        const d = new Date(date);
        const dayOfWeek = d.getDay();
        if (this.config.schedule && typeof this.config.schedule[dayOfWeek] !== 'undefined') {
            return this.config.schedule[dayOfWeek];
        }
        return this.config.mealsPerDay;
    }

    getTotalMealSlots(): number {
        let count = 0;
        let curr = new Date(this.config.startDate);
        const end = new Date(this.config.endDate);
        while (curr <= end) {
            count += this.getMealsPerDay(curr);
            curr.setDate(curr.getDate() + 1);
        }
        return count;
    }

    generate(existingPlan: Plan = {}): Plan {
        const { startDate, endDate } = this.config;
        const result: Plan = { ...existingPlan };
        this.history = [];

        // 1. 기존 식단을 히스토리에 먼저 등록 (중복 방지 및 제약 조건 계산용)
        Object.entries(existingPlan).forEach(([date, meals]: [string, (Meal | null)[]]) => {
            meals.forEach((meal, idx) => {
                if (meal && !meal.error) {
                    this.history.push({
                        date, mealIndex: idx,
                        foodNames: meal.items.map(it => it.name),
                        ingredients: meal.allIngredients,
                        isFixed: true
                    });
                }
            });
        });

        let curr = new Date(startDate);
        while (curr <= new Date(endDate)) {
            const dateStr = curr.toISOString().split('T')[0];
            const mealsNeeded = this.getMealsPerDay(curr);

            if (!result[dateStr]) result[dateStr] = Array(mealsNeeded).fill(null);

            for (let i = 0; i < mealsNeeded; i++) {
                const existingMeal = result[dateStr][i];
                // 이미 식단이 채워져 있다면 스킵 (수동 지정 및 이전 생성 결과 보존)
                if (existingMeal && !existingMeal.error) continue;

                // 비어있는 슬롯만 생성
                const finalMeal = this.findBestMeal(dateStr, i);

                this.strategies.forEach(s => s.updateState?.(finalMeal.totalCost || 0));

                if (!finalMeal.error) {
                    this.history.push({
                        date: dateStr, mealIndex: i,
                        foodNames: finalMeal.items.map((it: Food) => it.name),
                        ingredients: finalMeal.allIngredients
                    });
                }
                result[dateStr][i] = finalMeal;
            }
            curr.setDate(curr.getDate() + 1);
        }
        return result;
    }

    findBestMeal(dateStr: string, mealIndex: number, excludedFoodNames: string[] = []): Meal {
        const historyNames = this.history.flatMap(h => h.foodNames || []);

        // 1. 금지 재료 계산
        const bannedIngredients = new Set<string>();
        this.strategies.filter(s => s.ingredientName).forEach(constraint => {
            const currentAbsIdx = constraint.getAbsoluteIndex!(dateStr, mealIndex, this.config.mealsPerDay);
            for (const record of this.history) {
                const recordAbsIdx = constraint.getAbsoluteIndex!(record.date, record.mealIndex, this.config.mealsPerDay);
                if (Math.abs(currentAbsIdx - recordAbsIdx) <= (constraint.minMealInterval ?? 0)) {
                    if (constraint.ingredientName && record.ingredients?.has(constraint.ingredientName)) {
                        bannedIngredients.add(constraint.ingredientName);
                    }
                }
            }
        });

        // 2. 예산 상한선
        const budgetConstraint = this.strategies.find(s => !!s.getCurrentMaxLimit);
        const maxLimit = budgetConstraint?.getCurrentMaxLimit?.() ?? Infinity;

        // 3. 스타일 추출 (없으면 "기타" 부여)
        const allStyles = [...new Set(this.config.foods.flatMap(f =>
            (f.style && f.style.length > 0) ? f.style : ["기타"]
        ))];

        let bestOverallSet = null;
        let highestScore = -Infinity;
        let lastFailureReason = "";

        allStyles.forEach(targetStyle => {
            // 해당 스타일에 맞는 안전한 음식 풀 생성
            const safePool = this.config.foods.filter(f => {
                const fStyles = (f.style && f.style.length > 0) ? f.style : ["기타"];
                const isStyleMatch = fStyles.includes(targetStyle);
                const isPriceOk = this.calculateCost(f) <= maxLimit;
                const isBanned = Object.keys(f.ingredients || {}).some(ing => bannedIngredients.has(ing));
                return isStyleMatch && isPriceOk && !isBanned;
            });

            if (safePool.length === 0) {
                lastFailureReason = `${targetStyle} 스타일: 조건(예산/재료)에 맞는 음식이 없음`;
                return;
            }

            for (let attempt = 0; attempt < 20; attempt++) {
                const candidate = this.createMealSet(safePool);
                const context: StrategyContext = {
                    history: this.history, historyNames, currentDate: dateStr,
                    currentMealIndex: mealIndex, mealsPerDay: this.config.mealsPerDay,
                    calculateCost: (t) => this.calculateCost(t)
                };

                let totalScore = 0;
                let isValid = true;
                for (const strategy of this.strategies) {
                    const res = strategy.evaluate(candidate, context);
                    if (!res.isValid) { isValid = false; break; }
                    totalScore += res.score;
                }

                // 현재 화면에 제안된 항목들과 중복될 경우 높은 벌점을 부여하여 새로운 조합을 유도합니다.
                if (excludedFoodNames.length > 0) {
                    const currentNames = candidate.items.map(it => it.name);
                    const overlap = currentNames.filter(name => excludedFoodNames.includes(name)).length;
                    totalScore -= (overlap * 10000); 
                }

                if (isValid && totalScore > highestScore) {
                    highestScore = totalScore;
                    bestOverallSet = { ...candidate, totalCost: this.calculateCost(candidate) };
                }
            }
        });

        return bestOverallSet || {
            name: "생성 실패",
            items: [] as Food[],
            allIngredients: new Set<string>(),
            nutrition: { carbs: 0, protein: 0, fat: 0 },
            totalCost: 0,
            error: true,
            reason: lastFailureReason || "모든 스타일에서 적합한 조합을 찾지 못함"
        };
    }

    createMealSet(pool: Food[]): Meal {
        const { categories } = this.config;
        const items: Food[] = categories.map(cat => {
            // 1. 우선 safePool(스타일/예산 충족)에서 찾기
            let catPool = pool.filter(f => f.category === cat);
            // 2. 없으면 전체 음식 중 해당 카테고리에서 찾기 (완전 실패 방지)
            if (catPool.length === 0) {
                catPool = this.config.foods.filter(f => f.category === cat);
            }
            // 3. 그것도 없으면 더미 데이터 반환
            if (catPool.length === 0) {
                return { name: `미등록(${cat})`, ingredients: {}, category: cat } as Food;
            }
            return catPool[Math.floor(Math.random() * catPool.length)];
        });

        const totalNutrition = items.reduce((acc, item) => {
            const nut = item.nutrition || {};
            acc.carbs += (nut.carbs || 0);
            acc.protein += (nut.protein || 0);
            acc.fat += (nut.fat || 0);
            return acc;
        }, { carbs: 0, protein: 0, fat: 0 });

        return {
            items,
            name: items.map(i => i.name).join(", "),
            allIngredients: new Set(items.flatMap((i: Food) => Object.keys(i.ingredients || {}))),
            nutrition: totalNutrition
        };
    }

    calculateCost(target: any): number {
        const items: Food[] = Array.isArray(target) ? target : (target.items || [target]);
        return items.reduce((sum: number, item: Food) => {
            if (!item.ingredients) return sum;
            const itemCost = Object.entries(item.ingredients).reduce((s: number, [n, w]: [string, number]) => {
                const data = this.config.ingredientPrices[n];
                if (data && typeof data === 'object') {
                    // 새로운 객체 구조 기반 계산: (사용량 / 구매중량) * 구매가격
                    return s + (w / (data.purchaseWeight || 100)) * (data.purchasePrice || 0);
                }
                // 하위 호환성 유지
                const price = typeof data === 'number' ? data : 0;
                return s + (price * w / 100);
            }, 0);
            return sum + itemCost;
        }, 0);
    }
}
import { nutrientLabels } from '../../domain/conditions';
import type { Nutrition, NutritionRule } from '../../domain/types';

const grams = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });

export function NutritionTargets({ targets, nutrition, days }: {
    targets: NutritionRule[];
    nutrition: Nutrition;
    days?: number;
}) {
    return targets.map(({ type, nutrient, grams: threshold }) => (
        <p key={`${nutrient}:${type}`} className="planner-nutrition-result">
            {days !== undefined ? '일평균 ' : ''}{nutrientLabels[nutrient]} {grams.format(nutrition[nutrient] / (days ?? 1))}g
            {' / '}{type === 'nutritionGoal' ? '하루 목표' : '하루 상한'} {threshold.toLocaleString('ko-KR')}g
        </p>
    ));
}

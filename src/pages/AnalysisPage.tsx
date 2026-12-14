import { useState, useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import PeriodPicker from '../features/meal-planner/components/PeriodPicker';
import IngredientFormModal from '../features/inventory/components/IngredientFormModal';
import type { Ingredient } from '../features/inventory/api/types';
import { DataTable, type Column } from '../common/components/DataTable';
import { priceSaveError, priceService, withIngredient } from '../features/inventory/api/priceService';
import NutrientChart from '../features/meal-planner/components/NutrientChart';
import { readConfig, readPlan } from '../features/meal-planner/api/plannerStorage';
import { analyzePlan } from '../features/meal-planner/api/planAnalysis';

type IngredientDetail = ReturnType<typeof analyzePlan>['details'][number];
const won = (value: number) => `₩${Math.floor(value).toLocaleString('ko-KR')}`;

const columns: Column<IngredientDetail>[] = [
    { header: '재료명', sticky: true, render: item => item.name },
    { header: '필요량 (g)', numeric: true, render: item => Math.round(item.weight).toLocaleString('ko-KR') },
    { header: '구매 가격 (₩)', numeric: true, render: item => item.cost === undefined ? '가격 미등록' : item.price?.toLocaleString('ko-KR') },
    { header: '구매 중량 (g)', numeric: true, render: item => item.price === undefined ? '—' : item.purchaseWeight.toLocaleString('ko-KR') },
    { header: '소계 (₩)', numeric: true, render: item => item.cost === undefined ? '—' : Math.floor(item.cost).toLocaleString('ko-KR') }
];

function AnalysisPage() {
    const [prices, setPrices] = useState(priceService.getPrices);
    const [plan] = useState(() => readPlan(prices));
    const [initialPeriod] = useState(readConfig);
    const [startDate, setStartDate] = useState(initialPeriod.startDate);
    const [endDate, setEndDate] = useState(initialPeriod.endDate);
    const [priceName, setPriceName] = useState<string>();
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const { details, totalCost, totalNutrition, mealDays, missingNutrition } = useMemo(
        () => analyzePlan(plan, prices, startDate, endDate), [plan, prices, startDate, endDate]
    );
    const missing = details.filter(item => item.cost === undefined).length;
    const registered = details.length - missing;
    const averageProtein = mealDays ? totalNutrition.protein / mealDays : null;
    const analysisColumns = [...columns, {
        header: '가격 등록',
        render: (item: IngredientDetail) => item.cost === undefined && (
            <button className="secondary-btn" aria-label={`${item.name} 가격 등록`} onClick={() => {
                setError('');
                setNotice('');
                setPriceName(item.name);
            }}>가격 등록</button>
        )
    }];

    function savePrice(originalName: string | undefined, ingredient: Ingredient) {
        try {
            const updated = withIngredient(priceService.getPrices(), originalName, ingredient);
            priceService.savePrices(updated);
            setPrices(updated);
            setPriceName(undefined);
            setNotice(`${ingredient.name} 가격을 저장했습니다.`);
        } catch {
            setError(priceSaveError);
        }
    }

    return (
        <div className="page-container">
            <div className="card list-toolbar">
                <div className="page-heading"><BarChart3 aria-hidden="true" /><h1>식단 분석 리포트</h1></div>
                <PeriodPicker id="analysis-period" label="분석 기간" startDate={startDate} endDate={endDate}
                    onCommit={(start, end) => { setStartDate(start); setEndDate(end); }} />
                {notice && <p className="toolbar-feedback" role="status">{notice}</p>}
            </div>

            <section className="card analysis-card">
                <h2>분석 요약</h2>
                <div className="analysis-summary">
                    <div className="stat-item">
                        {registered > 0 && (
                            <>
                                <span>{missing ? '등록 단가 기준 예상 지출' : '총 예상 지출'}</span>
                                <strong className="stat-value">{won(totalCost)}</strong>
                            </>
                        )}
                        {missing > 0 && <p className="partial-cost">가격 미등록 {missing}개{registered === 0 && ' · 예상 지출 산정 불가'}</p>}
                        {!mealDays && <p>{endDate ? '선택한 기간에 등록된 끼니가 없습니다.' : '분석할 종료 날짜를 선택해 주세요.'}</p>}
                        {mealDays > 0 && !details.length && <p>집계할 식재료가 없습니다.</p>}
                    </div>
                    {mealDays > 0 && (
                        <div>
                            <NutrientChart nutrition={totalNutrition} showWeights />
                            <p>끼니가 등록된 날짜 {mealDays}일을 집계했습니다.</p>
                            {missingNutrition > 0 && <p>영양 정보가 누락된 식재료 {missingNutrition}개의 미등록 수치는 합계에서 제외했습니다.</p>}
                            {initialPeriod.proteinTarget > 0 && averageProtein !== null && (
                                <p>일평균 단백질 {averageProtein.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}g / 일일 목표 {initialPeriod.proteinTarget.toLocaleString('ko-KR')}g</p>
                            )}
                        </div>
                    )}
                </div>
            </section>

            <section className="card analysis-card">
                <h2 data-dialog-return tabIndex={-1}>상세 식재료 소요량 ({details.length})</h2>
                {details.length > 0 && <DataTable label="상세 식재료 소요량" data={details} columns={analysisColumns} rowKey={item => item.name} />}
            </section>
            {priceName !== undefined && <IngredientFormModal priceName={priceName} saveError={error}
                onSave={savePrice} onClose={() => setPriceName(undefined)} />}
        </div>
    );
}
export default AnalysisPage;

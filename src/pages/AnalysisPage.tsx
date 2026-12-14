import { useState, useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import DatePicker from 'react-datepicker';
import { DataTable, type Column } from '../common/components/DataTable';
import { priceService } from '../features/inventory/api/priceService';
import NutrientChart from '../features/meal-planner/components/NutrientChart';
import { readConfig, readPlan } from '../features/meal-planner/api/plannerStorage';
import { analyzePlan } from '../features/meal-planner/api/planAnalysis';
import { dateKey, localDate } from '../features/meal-planner/api/dates';

type IngredientDetail = ReturnType<typeof analyzePlan>['details'][number];
const won = (value: number) => `₩${Math.floor(value).toLocaleString('ko-KR')}`;

const columns: Column<IngredientDetail>[] = [
    { header: '재료명', sticky: true, render: item => item.name },
    { header: '필요량 (g)', numeric: true, render: item => Math.round(item.weight).toLocaleString('ko-KR') },
    { header: '구매 가격 (₩)', numeric: true, render: item => item.price === undefined ? '가격 미등록' : item.price.toLocaleString('ko-KR') },
    { header: '구매 중량 (g)', numeric: true, render: item => item.price === undefined ? '—' : item.purchaseWeight.toLocaleString('ko-KR') },
    { header: '소계 (₩)', numeric: true, render: item => item.cost === undefined ? '—' : Math.floor(item.cost).toLocaleString('ko-KR') }
];

function AnalysisPage() {
    const [prices] = useState(priceService.getPrices);
    const [plan] = useState(() => readPlan(prices));
    const [initialPeriod] = useState(readConfig);
    const [startDate, setStartDate] = useState(initialPeriod.startDate);
    const [endDate, setEndDate] = useState(initialPeriod.endDate);
    const { details, totalCost, totalNutrition } = useMemo(
        () => analyzePlan(plan, prices, startDate, endDate), [plan, prices, startDate, endDate]
    );
    const missing = details.filter(item => item.cost === undefined).length;
    const hasRegisteredPrices = details.length > missing;

    return (
        <div className="page-container">
            <div className="card list-toolbar">
                <div className="page-heading"><BarChart3 aria-hidden="true" /><h1>식단 분석 리포트</h1></div>
                <div className="form-group">
                    <label htmlFor="analysis-period">분석 기간</label>
                    <DatePicker id="analysis-period" selectsRange startDate={localDate(startDate)}
                        endDate={endDate ? localDate(endDate) : null}
                        onChange={([start, end]) => {
                            if (start) setStartDate(dateKey(start));
                            setEndDate(end ? dateKey(end) : null);
                        }}
                        dateFormat="yyyy-MM-dd" className="range-picker" />
                </div>
            </div>

            <section className="card analysis-card">
                <h2>분석 요약</h2>
                <div className="analysis-summary">
                    <div className="stat-item">
                        <span>총 예상 지출</span>
                        {hasRegisteredPrices && <strong className="stat-value">{won(totalCost)}</strong>}
                        {missing > 0 && <p className="partial-cost">
                            가격 미등록 항목 포함 ({missing}개) · {hasRegisteredPrices ? '등록 단가 기준 부분 합계' : '예상 지출 산정 불가'}
                        </p>}
                        {!details.length && <p>{endDate ? '집계할 식재료가 없습니다.' : '분석할 종료 날짜를 선택해 주세요.'}</p>}
                    </div>
                    <NutrientChart nutrition={totalNutrition} />
                </div>
            </section>

            <section className="card analysis-card">
                <h2>상세 식재료 소요량 ({details.length})</h2>
                {details.length > 0 && <DataTable label="상세 식재료 소요량" data={details} columns={columns} rowKey={item => item.name} />}
            </section>
        </div>
    );
}
export default AnalysisPage;

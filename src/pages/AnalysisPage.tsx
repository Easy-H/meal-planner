import { useState, useMemo } from 'react';
import { CalendarDays, BarChart3 } from 'lucide-react';
import { priceService } from '../features/inventory/api/priceService';
import NutrientChart from '../features/meal-planner/components/NutrientChart';
import DatePicker from 'react-datepicker';
import { readConfig, readPlan } from '../features/meal-planner/api/plannerStorage';
import { analyzePlan } from '../features/meal-planner/api/planAnalysis';
import { dateKey, localDate } from '../features/meal-planner/api/dates';

function AnalysisPage() {
    const [prices] = useState(priceService.getPrices);
    const [plan] = useState(() => readPlan(prices));
    const [initialPeriod] = useState(readConfig);
    const [startDate, setStartDate] = useState(initialPeriod.startDate);
    const [endDate, setEndDate] = useState(initialPeriod.endDate);

    const mealAnalysis = useMemo(
        () => analyzePlan(plan, prices, startDate, endDate),
        [plan, prices, startDate, endDate]
    );

    return (
        <div className="page-container">
            <div className="card toolbar-card" style={{ marginBottom: '20px' }}>
                <div className="toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <BarChart3 size={20} color="var(--primary-color)" />
                        <h3 style={{ whiteSpace: 'nowrap' }}>식단 분석 리포트</h3>
                        <CalendarDays size={18} color="var(--primary-color)" />
                        <DatePicker
                            selectsRange={true}
                            startDate={localDate(startDate)}
                            endDate={endDate ? localDate(endDate) : null}
                            onChange={([start, end]) => {
                                if (start) setStartDate(dateKey(start));
                                setEndDate(end ? dateKey(end) : null);
                            }}
                            dateFormat="yyyy-MM-dd"
                            className="modern-datepicker range-picker"
                        />
                    </div>
                </div>
            </div>

            <div className="card" style={{ marginBottom: '20px' }}>
                <div className="content-toolbar" style={{ border: 'none', paddingBottom: '10px' }}>
                    <h3 style={{ fontSize: '1rem' }}>📊 분석 요약</h3>
                </div>
                <div style={{ display: 'flex', gap: '40px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-around' }}>
                    <div className="stat-item" style={{ textAlign: 'center', flex: '1 1 150px' }}>
                        <span className="label" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px', display: 'block' }}>총 예상 지출</span>
                        <span className="value" style={{ fontSize: '1.6rem', color: 'var(--primary-color)', fontWeight: '800' }}>
                            ₩{Math.floor(mealAnalysis.totalCost).toLocaleString()}
                            {mealAnalysis.details.some(item => item.cost === undefined) && <small> (등록 단가 기준)</small>}
                        </span>
                    </div>
                    <div className="stat-item nutrition-summary-box" style={{ width: '200px', flex: '1 1 200px' }}>
                        <span className="label" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', textAlign: 'center', display: 'block' }}>영양 균형 요약</span>
                        <NutrientChart nutrition={mealAnalysis.totalNutrition} />
                    </div>
                </div>
            </div>

            <div className="card table-card" style={{ overflow: 'hidden' }}>
                <div className="content-toolbar">
                    <h3 style={{ fontSize: '1rem' }}>📦 상세 식재료 소요량 ({mealAnalysis.details.length})</h3>
                </div>
                <div className="table-container" style={{maxHeight: 'none'}}>
                    <table className="cost-table">
                        <thead>
                            <tr>
                                <th className="sticky-col" style={{ width: '180px', minWidth: '180px' }}>재료명</th>
                                <th>필요량</th>
                                <th>구매 정보 (단가/중량)</th>
                                <th className="sticky-col-right" style={{ width: '120px', minWidth: '120px' }}>소계</th>
                            </tr>
                        </thead>
                        <tbody>
                            {mealAnalysis.details.map(info => (
                                <tr key={info.name}>
                                    <td className="sticky-col font-semibold">{info.name}</td>
                                    <td>{info.weight >= 1000 ? `${(info.weight/1000).toFixed(1)}kg` : `${Math.round(info.weight)}g`}</td>
                                    <td>
                                        <span style={{ fontSize: '0.85rem' }}>
                                            {info.cost === undefined ? '가격 미등록' : `₩${info.price?.toLocaleString()} / ${info.purchaseWeight}g`}
                                        </span>
                                    </td>
                                    <td className="sticky-col-right text-right font-bold">
                                        {info.cost === undefined ? '–' : `₩${Math.floor(info.cost).toLocaleString()}`}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
export default AnalysisPage;
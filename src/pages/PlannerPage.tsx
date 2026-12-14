import { CalendarDays, Download } from 'lucide-react';
import DatePicker from 'react-datepicker';
import CalendarView from '../features/meal-planner/components/CalendarView';
import GeneratorConfigModal from '../features/meal-planner/components/GeneratorConfigModal';
import RecipeSelectorModal from '../features/meal-planner/components/RecipeSelectorModal';
import { usePlannerLogic } from '../features/meal-planner/hooks/usePlannerLogic';
import { dateKey, localDate } from '../features/meal-planner/api/dates';
import 'react-datepicker/dist/react-datepicker.css';
import '../features/meal-planner/components/plannerSettings.css';

function PlannerPage() {
    const planner = usePlannerLogic();
    const { startDate, endDate, foods, prices, error, isConfigOpen, selectorConfig } = planner;

    return (
        <>
            <div className="card planner-toolbar">
                <div className="planner-settings-row">
                    <div className="page-heading"><CalendarDays size={20} aria-hidden="true" /><h1>식단 플래너</h1></div>
                    <div className="date-picker-group">
                        <label htmlFor="planner-period">식단 기간</label>
                        <DatePicker selectsRange startDate={localDate(startDate)} endDate={endDate ? localDate(endDate) : null}
                            onChange={([start, end]) => {
                                if (start) planner.setDates(dateKey(start), end ? dateKey(end) : null);
                            }}
                            dateFormat="yyyy-MM-dd" className="modern-datepicker range-picker"
                            id="planner-period" placeholderText="날짜 범위를 선택하세요" />
                    </div>
                </div>
                <div className="planner-settings-row">
                    <select data-dialog-return className="view-dropdown" aria-label="캘린더 보기" value={planner.viewMode}
                        onChange={event => planner.setViewMode(event.target.value)}>
                        <option value="list">리스트형</option>
                        <option value="grid">그리드형</option>
                        <option value="calendar">달력형 (7일)</option>
                    </select>
                    <button className="danger-btn" onClick={planner.handleReset}>초기화</button>
                    <button className="primary-btn" onClick={() => planner.handleAutoFill()}>빈 슬롯 채우기</button>
                    <button className="secondary-btn" onClick={planner.handleExportExcel} disabled={planner.exporting} aria-busy={planner.exporting}>
                        <Download size={16} /> {planner.exporting ? 'Excel 내보내는 중…' : 'Excel 내보내기'}
                    </button>
                    <button className="secondary-btn" onClick={() => { planner.clearFeedback(); planner.setIsConfigOpen(true); }}>생성 설정</button>
                </div>
                {error && !isConfigOpen && !selectorConfig && <p role="alert">{error}</p>}
                {planner.notice && <p role="status">{planner.notice}</p>}
            </div>

            <div className="card calendar-card">
                <CalendarView startDate={startDate} endDate={endDate} viewMode={planner.viewMode} plan={planner.plan}
                    template={planner.template} lockedDates={planner.lockedDates} proteinTarget={planner.autoConfigs.proteinTarget} onToggleLock={planner.toggleLock}
                    onClearSlot={planner.handleClearSlot}
                    onOpenSelector={(date, index) => { planner.clearFeedback(); planner.setSelectorConfig({ date, index }); }} />
            </div>

            {isConfigOpen && (
                <GeneratorConfigModal initialConfig={planner.autoConfigs} foods={foods} error={error}
                    ingredients={[...new Set([...Object.keys(prices), ...foods.flatMap(food => Object.keys(food.ingredients))])]}
                    onClose={() => planner.setIsConfigOpen(false)}
                    onSave={planner.saveSettings} onGenerate={planner.handleAutoFill} />
            )}

            {selectorConfig && (
                <RecipeSelectorModal foods={foods} currentMeal={planner.currentMeal} saveError={error}
                    onSave={planner.handleSaveManualMeal} onAutoGenerate={planner.handleGetSingleAutoMeal}
                    onClose={() => planner.setSelectorConfig(null)} />
            )}
        </>
    );
}

export default PlannerPage;

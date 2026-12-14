import { CalendarDays, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PeriodPicker from '../features/meal-planner/components/PeriodPicker';
import CalendarView from '../features/meal-planner/components/CalendarView';
import GeneratorConfigModal from '../features/meal-planner/components/GeneratorConfigModal';
import RecipeSelectorModal from '../features/meal-planner/components/RecipeSelectorModal';
import { usePlannerLogic } from '../features/meal-planner/hooks/usePlannerLogic';
import '../features/meal-planner/components/plannerSettings.css';

function PlannerPage() {
    const navigate = useNavigate();
    const planner = usePlannerLogic();
    const { startDate, endDate, foods, prices, error, isConfigOpen, selectorConfig } = planner;

    return (
        <div className="page-container">
            <header className="planner-toolbar">
                <div className="page-heading"><CalendarDays aria-hidden="true" /><h1>식단 플래너</h1></div>
                <div className="planner-actions">
                    <PeriodPicker id="planner-period" label="식단 기간" startDate={startDate} endDate={endDate}
                        onCommit={planner.setDates} />
                    <label className="form-group">보기
                        <select data-dialog-return className="view-dropdown" aria-label="캘린더 보기" value={planner.viewMode}
                            onChange={event => planner.setViewMode(event.target.value)}>
                            <option value="list">리스트형</option>
                            <option value="grid">그리드형</option>
                            <option value="calendar">달력형 (7일)</option>
                        </select>
                    </label>
                </div>
                <div className="planner-actions">
                    <button className="primary-btn" onClick={() => planner.handleAutoFill()}>빈 슬롯 채우기</button>
                    <button className="secondary-btn" onClick={planner.handleExportExcel} disabled={planner.exporting || !endDate} aria-busy={planner.exporting}>
                        <Download size={16} /> {planner.exporting ? 'Excel 내보내는 중…' : 'Excel 내보내기'}
                    </button>
                    <button className="secondary-btn" onClick={() => { planner.clearFeedback(); planner.setIsConfigOpen(true); }}>생성 설정</button>
                    <button className="danger-btn" disabled={!endDate} onClick={() => planner.handleReset('period')}>선택 기간 비우기</button>
                    <details className="planner-more">
                        <summary>더 보기</summary>
                        <button className="danger-btn" onClick={() => planner.handleReset('all')}>전체 식단 삭제</button>
                    </details>
                </div>
                {error && !isConfigOpen && !selectorConfig && <p role="alert">{error}</p>}
                {planner.notice && <p role="status">{planner.notice}</p>}
            </header>

            <div className="page-content planner-calendar">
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
                <RecipeSelectorModal date={selectorConfig.date} index={selectorConfig.index}
                    onOpenRecipes={() => navigate('/recipes')} foods={foods} currentMeal={planner.currentMeal} saveError={error}
                    onSave={planner.handleSaveManualMeal} onAutoGenerate={planner.handleGetSingleAutoMeal}
                    onClose={() => planner.setSelectorConfig(null)} />
            )}
        </div>
    );
}

export default PlannerPage;

import { useState } from 'react';
import { getNutritionTargets } from '../../domain/conditions';
import { Download, RotateCcw, Settings2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PeriodPicker from '../components/PeriodPicker';
import PlanExportModal from '../components/PlanExportModal';
import CalendarView from '../components/CalendarView';
import GeneratorConfigModal from '../components/GeneratorConfigModal';
import RecipeSelectorModal from '../components/RecipeSelectorModal';
import { usePlannerLogic } from '../hooks/usePlannerLogic';
import '../components/plannerSettings.css';

const views = [
    { value: 'list', label: '목록' },
    { value: 'grid', label: '그리드' },
    { value: 'calendar', label: '달력' }
];

function PlannerPage() {
    const navigate = useNavigate();
    const planner = usePlannerLogic();
    const [isExportOpen, setIsExportOpen] = useState(false);
    const { startDate, endDate, foods, prices, error, isConfigOpen, selectorConfig } = planner;

    return (
        <div className="page-container">
            <header className="planner-toolbar">
                <h1 className="visually-hidden">식단</h1>
                <div className="planner-controls">
                    <div className="planner-view-controls">
                        <PeriodPicker id="planner-period" label="식단 기간" startDate={startDate} endDate={endDate}
                            onCommit={planner.setDates} />
                        <fieldset className="radio-segments">
                            <legend className="visually-hidden">식단 보기</legend>
                            {views.map(({ value, label }) => (
                                <label key={value}>
                                    <input className="visually-hidden" type="radio" name="planner-view" value={value} checked={planner.viewMode === value}
                                        onChange={() => planner.setViewMode(value)} />
                                    {label}
                                </label>
                            ))}
                        </fieldset>
                    </div>
                    <div className="planner-actions">
                        <button type="button" className="primary-btn" data-dialog-return
                            onClick={() => { planner.clearFeedback(); planner.setIsConfigOpen(true); }}>
                            <Settings2 aria-hidden="true" /> 식단 생성
                        </button>
                        <button type="button" className="secondary-btn" onClick={() => setIsExportOpen(true)}
                            disabled={!endDate} aria-haspopup="dialog">
                            <Download aria-hidden="true" /> 내보내기
                        </button>
                        <button type="button" className="danger-btn planner-reset-btn" disabled={!endDate}
                            onClick={planner.handleClearPeriod}>
                            <RotateCcw aria-hidden="true" /> 기간 초기화
                        </button>
                    </div>
                </div>
                {error && !isConfigOpen && !selectorConfig && <p role="alert">{error}</p>}
                {planner.notice && <p role="status">{planner.notice}</p>}
            </header>

            <div className="page-content planner-calendar">
                <CalendarView startDate={startDate} endDate={endDate} viewMode={planner.viewMode} plan={planner.plan}
                    template={planner.template} lockedDates={planner.lockedDates} nutritionTargets={getNutritionTargets(planner.autoConfigs.conditions)} onToggleLock={planner.toggleLock}
                    onClearSlot={planner.handleClearSlot} onResizeSlots={planner.resizeSlots}
                    onOpenSelector={(date, index) => { planner.clearFeedback(); planner.setSelectorConfig({ date, index }); }} />
            </div>

            {isExportOpen && endDate && (
                <PlanExportModal plan={planner.plan} startDate={startDate} endDate={endDate}
                    onClose={() => setIsExportOpen(false)} />
            )}

            {isConfigOpen && (
                <GeneratorConfigModal initialConfig={planner.autoConfigs} hasPeriod={Boolean(endDate)} foods={foods} error={error}
                    ingredients={[...new Set([...Object.keys(prices), ...foods.flatMap(food => Object.keys(food.ingredients))])]}
                    onClose={() => planner.setIsConfigOpen(false)}
                    onSave={planner.saveSettings} onGenerate={planner.handleGenerate} />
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

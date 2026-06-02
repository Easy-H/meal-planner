import { CalendarDays, Download } from 'lucide-react';
import DatePicker from 'react-datepicker';
import CalendarView from '../features/meal-planner/components/CalendarView';
import GeneratorConfigModal from '../features/meal-planner/components/GeneratorConfigModal';
import RecipeSelectorModal from '../features/meal-planner/components/RecipeSelectorModal';
import { usePlannerLogic } from '../features/meal-planner/hooks/usePlannerLogic';
// @ts-ignore
import "react-datepicker/dist/react-datepicker.css";

function PlannerPage() {
    const {
        foods, plan, setPlan, startDate, setStartDate, endDate, setEndDate,
        isConfigOpen, setIsConfigOpen, selectorConfig, setSelectorConfig,
        viewMode, setViewMode, autoConfigs, setAutoConfigs,
        handleSaveManualMeal, handleAutoFill, handleGetSingleAutoMeal,
        handleExportExcel, handleClearSlot, currentMeal
    } = usePlannerLogic();

    // formatLocal 헬퍼 함수 유지
    const formatLocal = (d: Date | null): string | null => {
        if (!d) return null;
        const dObj = new Date(d);
        const y = dObj.getFullYear();
        const m = String(dObj.getMonth() + 1).padStart(2, '0');
        const day = String(dObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    return (
        <>
            <div className="card cost-card" style={{ 
                position: 'sticky', top: '10px', zIndex: 1000, 
                padding: '20px', marginBottom: '20px' 
            }}>
                <div className="planner-header-container" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {/* Row 1: 타이틀 및 날짜 */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <CalendarDays size={22} color="var(--primary-color)" />
                            <h2 style={{ fontSize: '1.3rem', margin: 0 }}>식단 플래너</h2>
                        </div>
                        
                        <div className="date-picker-group">
                            <CalendarDays size={18} color="var(--primary-color)" />
                            <DatePicker
                                selectsRange={true}
                                startDate={new Date(startDate + 'T00:00:00')}
                                endDate={endDate ? new Date(endDate + 'T00:00:00') : null}
                                onChange={(update) => {
                                    const [start, end] = update as [Date | null, Date | null]; // Date | null 타입 명시
                                    const formatLocal = (d: Date | null): string | null => { // 매개변수 및 반환 타입 명시
                                        if (!d) return null;
                                        // Date 객체인지 확인 후 메서드 호출
                                        const dObj = new Date(d);
                                        const y = dObj.getFullYear();
                                        const m = String(dObj.getMonth() + 1).padStart(2, '0');
                                        const day = String(dObj.getDate()).padStart(2, '0');
                                        return `${y}-${m}-${day}`;
                                    };
                                    const formattedStart = formatLocal(start);
                                    if (formattedStart) setStartDate(formattedStart);
                                    
                                    const formattedEnd = formatLocal(end);
                                    setEndDate(formattedEnd);
                                }}
                                dateFormat="yyyy-MM-dd"
                                className="modern-datepicker range-picker"
                                placeholderText="날짜 범위를 선택하세요"
                            />
                        </div>
                    </div>
                    
                    {/* Row 2: 보기 설정 및 버튼들 */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', }}>
                        <select
                            className="view-dropdown"
                            value={viewMode}
                            onChange={(e) => setViewMode(e.target.value)}
                            style={{ minWidth: '140px' }}
                        >
                            <option value="list">📝 리스트형</option>
                            <option value="grid">📱 그리드형</option>
                            <option value="calendar">📅 달력형 (7일)</option>
                        </select>

                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button className="secondary-btn" onClick={() => { if (confirm("초기화하시겠습니까?")) setPlan({}); }}>초기화</button>
                            <button className="primary-btn pulse" onClick={() => handleAutoFill()}>자동 채우기</button>
                            <button className="secondary-btn" onClick={handleExportExcel} style={{ backgroundColor: '#2d6a4f', color: 'white' }}>
                                <Download size={16} /> 엑셀
                            </button>
                            <button className="secondary-btn" onClick={() => setIsConfigOpen(true)}>⚙️ 설정</button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card">
                <CalendarView
                    startDate={startDate}
                    endDate={endDate}
                    viewMode={viewMode}
                    plan={plan}
                    defaultSchedule={autoConfigs.schedule} // 기본 식수 정보 전달
                    onClearSlot={handleClearSlot}
                    onOpenSelector={(date, index) => setSelectorConfig({ date, index })}
                />
            </div>

            {isConfigOpen && (
                <GeneratorConfigModal
                    initialConfig={{ ...autoConfigs, startDate, endDate }} // 현재 날짜 상태를 포함하여 전달
                    onClose={() => setIsConfigOpen(false)}
                    onGenerate={(configFromModal) => { // onGenerate 콜백 함수 타입 변경
                        setAutoConfigs(configFromModal); // 모달에서 변경된 설정으로 autoConfigs 업데이트
                        
                        if (configFromModal.startDate) {
                            setStartDate(configFromModal.startDate); // 페이지의 시작 날짜 상태 동기화
                        }
                        
                        setEndDate(configFromModal.endDate); // configFromModal.endDate는 string | null이므로 setEndDate와 타입 일치
                        handleAutoFill(configFromModal); // 업데이트된 설정으로 자동 채우기 실행
                    }}
                />
            )}

            {selectorConfig && (
                <RecipeSelectorModal
                    foods={foods}
                    currentMeal={currentMeal}
                    onSave={handleSaveManualMeal}
                    onAutoGenerate={handleGetSingleAutoMeal} // 타입은 이미 Food[] | null로 명시됨
                    onClose={() => setSelectorConfig(null)}
                />
            )}
        </>
    );
}

export default PlannerPage;
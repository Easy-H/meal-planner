import MealSlot from './MealSlot';
import NutrientChart from './NutrientChart';
import type { Plan, Template } from '../api/types';
import { dateRange, localDate } from '../api/dates';
import { dailyNutrition } from '../api/preferences';
import { mealCount } from '../api/template';

interface CalendarViewProps {
    startDate: string;
    viewMode: string;
    endDate: string | null;
    plan: Plan;
    template: Template;
    lockedDates: string[];
    proteinTarget: number;
    onToggleLock: (date: string) => void;
    onClearSlot: (date: string, index: number) => void;
    onOpenSelector: (date: string, index: number) => void;
}

function CalendarView({ startDate, viewMode, endDate, plan, template, lockedDates, proteinTarget, onToggleLock, onClearSlot, onOpenSelector }: CalendarViewProps) {
    const dates = dateRange(startDate, endDate);
    const padding = viewMode === 'calendar' && dates.length ? localDate(dates[0]).getDay() : 0;

    return (
        <div className="calendar-view-container">
            {/* 상단 뷰 전환 컨트롤바 */}

            {/* 메인 렌더링 영역 */}
            <div className={`planner-display ${viewMode}-view`}>
                {/* 달력형일 때 요일 헤더 표시 */}
                {viewMode === 'calendar' && (
                    ['일', '월', '화', '수', '목', '금', '토'].map(d => (
                        <div key={d} className="calendar-weekday-header">{d}</div>
                    ))
                )}

                {/* 달력형일 때 앞쪽 빈 칸 채우기 */}
                {viewMode === 'calendar' && Array.from({ length: padding }, (_, i) => (
                    <div key={`pad-${i}`} className="calendar-day padding"></div>
                ))}

                {/* 실제 날짜들 렌더링 */}
                {dates.map(date => {
                    const d = localDate(date);
                    const dayOfWeek = d.getDay();
                    const locked = lockedDates.includes(date);
                    const saved = plan[date] ?? [];
                    const lastFilled = saved.findLastIndex(Boolean) + 1;
                    const count = locked ? saved.length : Math.max(lastFilled, mealCount(template, date));
                    const dailyMeals = Array.from({ length: count }, (_, index) => saved[index] ?? null);
                    const nutrition = dailyNutrition(dailyMeals);

                    return (
                        <div key={date} className={`calendar-day day-${dayOfWeek}`}>
                            <div className="day-header">
                                <span className="date-num">{d.getDate()}일</span>
                                <span className="day-text">({['일', '월', '화', '수', '목', '금', '토'][dayOfWeek]})</span>
                                <button type="button" className="secondary-btn" aria-pressed={locked}
                                    onClick={() => onToggleLock(date)}>{locked ? '잠금 해제' : '날짜 잠금'}</button>
                            </div>
                            <div className="meal-slots">
                                {Array.from({ length: dailyMeals.length }).map((_, idx) => (
                                    <MealSlot
                                        key={`${date}-${idx}`}
                                        meal={dailyMeals[idx]}
                                        onOpenSelector={locked ? undefined : () => onOpenSelector(date, idx)}
                                        onRemove={locked ? undefined : () => onClearSlot(date, idx)}
                                    />
                                ))}
                            </div>
                            {proteinTarget > 0 && count > 0 && (
                                <p className="planner-protein-result">
                                    단백질 예상 {nutrition.protein.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}g / 목표 {proteinTarget.toLocaleString('ko-KR')}g
                                </p>
                            )}
                            {nutrition.carbs + nutrition.protein + nutrition.fat > 0 && (
                                <NutrientChart nutrition={nutrition} />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default CalendarView;
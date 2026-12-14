import { Fragment, useId, useLayoutEffect, useRef, useState } from 'react';
import { Lock, LockOpen } from 'lucide-react';
import IconButton from '../../../common/components/IconButton';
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

const weekdays = ['일', '월', '화', '수', '목', '금', '토'];

function CalendarView({ startDate, viewMode, endDate, plan, template, lockedDates, proteinTarget, onToggleLock, onClearSlot, onOpenSelector }: CalendarViewProps) {
    const [selectedDate, setSelectedDate] = useState<string>();
    const detailId = useId();
    const detailHeading = useRef<HTMLHeadingElement>(null);
    const calendar = viewMode === 'calendar';
    const dates = dateRange(startDate, endDate).map(date => {
        const day = localDate(date);
        const locked = lockedDates.includes(date);
        const saved = plan[date] ?? [];
        const lastFilled = saved.findLastIndex(Boolean) + 1;
        const editableCount = Math.max(lastFilled, mealCount(template, date));
        const count = locked ? saved.length : editableCount;
        const meals = Array.from({ length: count }, (_, index) => saved[index] ?? null);
        const filled = meals.filter(meal => meal && !meal.error).length;
        const crowded = Math.max(count, editableCount) > 2 || meals.some(meal => (meal?.items.length ?? 0) > 3);
        return { date, day, locked, meals, filled, crowded };
    });
    const selected = calendar ? dates.find(day => day.date === selectedDate) : undefined;
    const padding = calendar ? dates[0]?.day.getDay() ?? 0 : 0;

    const selectedIndex = dates.findIndex(entry => entry === selected);
    const detailAfter = Math.min(dates.length - 1, selectedIndex + 6 - (selectedIndex + padding) % 7);

    useLayoutEffect(() => {
        if (selectedDate && detailHeading.current?.getClientRects().length) detailHeading.current.focus();
    }, [selectedDate]);

    function renderEditor({ date, day, locked, meals }: typeof dates[number], detail = false) {
        const nutrition = dailyNutrition(meals);
        return (
            <>
                <div className="day-header">
                    <h2 ref={detail ? detailHeading : undefined} tabIndex={detail ? -1 : undefined}>
                        {day.getMonth() + 1}월 {day.getDate()}일 ({weekdays[day.getDay()]})
                    </h2>
                    <IconButton aria-pressed={locked}
                        label={`${day.getFullYear()}년 ${day.getMonth() + 1}월 ${day.getDate()}일 날짜 잠금`}
                        tooltip={locked ? '날짜 잠금 해제' : '날짜 잠그기'}
                        onClick={() => onToggleLock(date)}>
                        {locked ? <Lock aria-hidden="true" /> : <LockOpen aria-hidden="true" />}
                    </IconButton>
                </div>
                <div className="meal-slots">
                    {meals.map((meal, index) => (
                        <MealSlot key={index} meal={meal} index={index}
                            onOpenSelector={locked ? undefined : () => onOpenSelector(date, index)}
                            onRemove={locked ? undefined : () => onClearSlot(date, index)} />
                    ))}
                </div>
                {proteinTarget > 0 && meals.length > 0 && (
                    <p className="planner-protein-result">
                        단백질 예상 {nutrition.protein.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}g / 목표 {proteinTarget.toLocaleString('ko-KR')}g
                    </p>
                )}
                {nutrition.carbs + nutrition.protein + nutrition.fat > 0 && <NutrientChart nutrition={nutrition} />}
            </>
        );
    }

    return (
        <>
            <div className={`planner-display ${viewMode}-view`}>
                {calendar && weekdays.map(day => <div key={day} className="calendar-weekday-header">{day}</div>)}
                {Array.from({ length: padding }, (_, i) => <div key={i} aria-hidden="true" />)}
                {dates.map((entry, index) => (
                    <Fragment key={entry.date}>
                        <div className={`calendar-day${entry.crowded || selected === entry ? ' crowded' : ''}`}>
                            {calendar && (
                                <button type="button" className="day-summary" aria-expanded={selected === entry}
                                    aria-controls={selected === entry ? detailId : undefined}
                                    aria-label={`${entry.day.getMonth() + 1}월 ${entry.day.getDate()}일, 끼니 ${entry.meals.length}개 중 ${entry.filled}개 등록${entry.locked ? ', 잠김' : ''}, 상세 보기`}
                                    onClick={() => {
                                        if (selectedDate === entry.date) detailHeading.current?.focus();
                                        else setSelectedDate(entry.date);
                                    }}>
                                    <span>{entry.day.getMonth() + 1}/{entry.day.getDate()}</span>
                                    <small>{entry.filled}/{entry.meals.length}</small>
                                    {entry.locked && <Lock size={14} aria-hidden="true" />}
                                </button>
                            )}
                            {(!calendar || (!entry.crowded && selected !== entry)) && <div className="day-editor">{renderEditor(entry)}</div>}
                        </div>
                        {selected && index === detailAfter && (
                            <section id={detailId} className="calendar-detail">
                                {renderEditor(selected, true)}
                            </section>
                        )}
                    </Fragment>
                ))}
            </div>
        </>
    );
}

export default CalendarView;

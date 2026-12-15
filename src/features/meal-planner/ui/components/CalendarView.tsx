import { useLayoutEffect, useRef } from 'react';
import { Lock, LockOpen } from 'lucide-react';
import IconButton from '../../../../common/components/IconButton';
import MealSlot from './MealSlot';
import NutrientChart from './NutrientChart';
import { NutritionTargets } from './NutritionTargets';
import type { NutritionRule, Plan, Template } from '../../domain/types';
import { dateRange, localDate } from '../../domain/dates';
import { dailyNutrition } from '../../domain/mealMetrics';
import { maxSlots } from '../../domain/template';
import { editableSlotCount } from '../../domain/planSlots';

interface CalendarViewProps {
    startDate: string;
    viewMode: string;
    endDate: string | null;
    plan: Plan;
    template: Template;
    lockedDates: string[];
    nutritionTargets: NutritionRule[];
    onToggleLock: (date: string) => void;
    onClearSlot: (date: string, index: number) => void;
    onResizeSlots: (date: string, deleteIndex?: number) => boolean;
    onOpenSelector: (date: string, index: number) => void;
}

const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
const fullDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' });

function CalendarView({ startDate, viewMode, endDate, plan, template, lockedDates, nutritionTargets, onToggleLock, onClearSlot, onResizeSlots, onOpenSelector }: CalendarViewProps) {
    const displayRef = useRef<HTMLDivElement>(null);
    const previousView = useRef(viewMode);

    useLayoutEffect(() => {
        if (previousView.current === viewMode) return;
        previousView.current = viewMode;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const animation = displayRef.current?.animate(
            [{ opacity: 0.65 }, { opacity: 1 }],
            { duration: 150, easing: 'ease-out' },
        );
        return () => animation?.cancel();
    }, [viewMode]);

    const calendar = viewMode === 'calendar';
    const dates = dateRange(startDate, endDate).map(date => {
        const day = localDate(date);
        const locked = lockedDates.includes(date);
        const saved = plan[date] ?? [];
        const count = locked ? saved.length : editableSlotCount(saved, template, date);
        const meals = Array.from({ length: count }, (_, index) => saved[index] ?? null);
        return { date, day, locked, meals };
    });
    const padding = calendar ? dates[0]?.day.getDay() ?? 0 : 0;

    function renderEditor({ date, day, locked, meals }: typeof dates[number]) {
        const nutrition = dailyNutrition(meals);
        return (
            <>
                <div className="day-header">
                    <h2 aria-label={fullDate.format(day)}>
                        <time dateTime={date}>{day.getDate()}일</time>
                    </h2>
                    <IconButton aria-pressed={locked} data-day-lock
                        label={`${fullDate.format(day)} 날짜 잠금`}
                        tooltip={locked ? '날짜 잠금 해제' : '날짜 잠그기'}
                        onClick={() => onToggleLock(date)}>
                        {locked ? <Lock aria-hidden="true" /> : <LockOpen aria-hidden="true" />}
                    </IconButton>
                </div>
                <div className="meal-slots">
                    {meals.map((meal, index) => (
                        <MealSlot key={index} meal={meal} index={index}
                            onOpenSelector={locked ? undefined : () => onOpenSelector(date, index)}
                            onClear={locked ? undefined : () => onClearSlot(date, index)}
                            onDelete={locked ? undefined : button => {
                                if (!onResizeSlots(date, index)) return;
                                button.closest('.day-editor')
                                    ?.querySelector<HTMLButtonElement>('[data-day-lock]')?.focus();
                            }} />
                    ))}
                </div>
                {!locked && (
                    <button type="button" className="icon-btn add-meal-btn"
                        aria-label={`${fullDate.format(day)} 끼니 추가`}
                        disabled={meals.length >= maxSlots} onClick={() => onResizeSlots(date)}>
                        <span aria-hidden="true">+</span>
                    </button>
                )}
                {meals.length > 0 && <NutritionTargets targets={nutritionTargets} nutrition={nutrition} />}
                {nutrition.carbs + nutrition.protein + nutrition.fat > 0 && <NutrientChart nutrition={nutrition} />}
            </>
        );
    }

    return (
        <div ref={displayRef} className={`planner-display ${viewMode}-view`} role={calendar ? 'region' : undefined}
            aria-label={calendar ? '7열 식단 달력' : undefined} tabIndex={calendar ? 0 : undefined}>
            {calendar && weekdays.map(day => <div key={day} className="calendar-weekday-header">{day}</div>)}
            {Array.from({ length: padding }, (_, i) => <div key={i} aria-hidden="true" />)}
            {dates.map(entry => (
                <div key={entry.date} className="calendar-day">
                    <div className="day-editor">{renderEditor(entry)}</div>
                </div>
            ))}
        </div>
    );
}

export default CalendarView;

import { Eraser, SlidersHorizontal, Trash2 } from 'lucide-react';
import IconButton from '../../../../common/components/IconButton';
import type { Meal } from '../../domain/types';

interface MealSlotProps {
    meal: Meal | null;
    index: number;
    onOpenSelector?: () => void;
    onClear?: () => void;
    onDelete?: (button: HTMLButtonElement) => void;
}

function MealSlot({ meal, index, onOpenSelector, onClear, onDelete }: MealSlotProps) {
    const title = `끼니 ${index + 1}`;
    const filled = meal && !meal.error;

    // Keep the same edit button mounted when saving into an empty slot.
    return (
        <div className={filled ? 'meal-slot' : 'meal-slot empty-meal-slot'}>
            <div className="meal-content">
                {filled ? (
                    <>
                        <ul className="meal-items">
                            {meal.items.map((food, i) => <li key={i}>{food.name}</li>)}
                        </ul>
                        <span className="meal-price">{meal.totalCost === undefined ? '가격 미등록' : `₩${meal.totalCost.toLocaleString('ko-KR')}`}</span>
                    </>
                ) : <span className="empty-meal-label">빈 끼니</span>}
            </div>
            {(onOpenSelector || onClear || onDelete) && (
                <div className="meal-actions">
                    {onOpenSelector && (
                        <IconButton className={filled ? 'text-btn' : undefined} onClick={onOpenSelector}
                            label={`${title} ${filled ? '편집' : '레시피 선택'}`}>
                            {filled ? '편집' : <SlidersHorizontal aria-hidden="true" />}
                        </IconButton>
                    )}
                    {filled && onClear && (
                        <IconButton label={`${title} 비우기`}
                            onClick={event => {
                                event.currentTarget.parentElement?.querySelector('button')?.focus();
                                onClear();
                            }}><Eraser aria-hidden="true" /></IconButton>
                    )}
                    {onDelete && (
                        <IconButton label={`${title} 삭제`} onClick={event => onDelete(event.currentTarget)}>
                            <Trash2 aria-hidden="true" />
                        </IconButton>
                    )}
                </div>
            )}
        </div>
    );
}

export default MealSlot;

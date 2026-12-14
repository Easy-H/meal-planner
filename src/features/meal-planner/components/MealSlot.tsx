import { Plus, X } from 'lucide-react';
import type { Meal } from '../api/types';

interface MealSlotProps {
    meal: Meal | null;
    index: number;
    onOpenSelector?: () => void;
    onRemove?: () => void;
}

function MealSlot({ meal, index, onOpenSelector, onRemove }: MealSlotProps) {
    const title = `끼니 ${index + 1}`;
    const filled = meal && !meal.error;

    // Keep the same edit button mounted when saving into an empty slot.
    return (
        <div className="meal-slot">
            <span className="meal-label">{title}</span>
            <div className="meal-content">
                {filled ? (
                    <>
                        <ul className="meal-items">
                            {meal.items.map((food, i) => <li key={i}>{food.name}</li>)}
                        </ul>
                        <span className="meal-price">{meal.totalCost === undefined ? '가격 미등록' : `₩${meal.totalCost.toLocaleString('ko-KR')}`}</span>
                    </>
                ) : !onOpenSelector && <span className="meal-price">빈 끼니</span>}
            </div>
            {(onOpenSelector || (filled && onRemove)) && (
                <div className="meal-actions">
                    {onOpenSelector && (
                        <button type="button" className="text-btn" onClick={onOpenSelector}
                            aria-label={`${title} ${filled ? '편집' : '레시피 선택'}`}>
                            {!filled && <Plus aria-hidden="true" />}
                            {filled ? '편집' : '레시피 선택'}
                        </button>
                    )}
                    {filled && onRemove && (
                        <button type="button" className="danger-btn meal-remove" aria-label={`${title} 제거`}
                            onClick={event => {
                                event.currentTarget.parentElement?.querySelector('button')?.focus();
                                onRemove();
                            }}><X aria-hidden="true" /></button>
                    )}
                </div>
            )}
        </div>
    );
}

export default MealSlot;

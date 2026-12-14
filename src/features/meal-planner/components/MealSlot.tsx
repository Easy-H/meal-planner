import React from 'react';
import { Plus, X } from 'lucide-react';
import { Meal } from '../api/types';

interface MealSlotProps {
    meal: Meal | null;
    onOpenSelector?: () => void;
    onRemove?: () => void;
}

function MealSlot({ meal, onOpenSelector, onRemove }: MealSlotProps) {
    if (!meal || meal.error) {
        return (
            <div className="meal-slot empty" onClick={onOpenSelector}>
                {onOpenSelector && <Plus size={16} />}
                <span>{onOpenSelector ? "추가" : "빈 끼니"}</span>
            </div>
        );
    }

    return (
        <div className="meal-slot filled"
            onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                onOpenSelector?.();
            }}>
            <div className="meal-item-list">
                {
                    meal.items.map((food, idx) => {
                        return (
                            <div key={idx} className="meal-item-name">
                                {food.name}
                            </div>
                        );
                    })
                }
            </div>
            <div className="meal-footer">
                <span className="meal-price">{meal.totalCost === undefined ? "가격 미등록" : `₩${meal.totalCost.toLocaleString()}`}</span>
            </div>
            {onRemove && <button className="remove-btn" onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                onRemove?.();
            }}>
                <X size={12} />
            </button>}
        </div>
    );
}

export default MealSlot;
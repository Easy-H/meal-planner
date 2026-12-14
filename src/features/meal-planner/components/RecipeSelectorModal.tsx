import { useState } from 'react';
import type { Food, Meal } from '../api/types';
import { useSearch } from '../../../common/hooks/useSearch';

interface Props {
    foods: Food[];
    currentMeal?: Meal | null;
    onSave: (items: Food[]) => void;
    onAutoGenerate: (selection: Food[]) => Food[] | string | null;
    onClose: () => void;
}

export default function RecipeSelectorModal({ foods, currentMeal, onSave, onAutoGenerate, onClose }: Props) {
    const [keyword, setKeyword] = useState('');
    const [selected, setSelected] = useState(currentMeal?.items ?? []);
    const [error, setError] = useState('');
    const { searchResult } = useSearch<Food>(foods, keyword, [food => food.name, food => food.category]);

    function recommend() {
        const result = onAutoGenerate(selected);
        if (typeof result === 'string') setError(result);
        else if (result) {
            setSelected(result);
            setError('');
        }
    }

    return (
        <div className="modal-overlay">
            <div className="modal-content card" role="dialog" aria-modal="true" aria-labelledby="recipe-selector-title"
                style={{ maxWidth: '500px', maxHeight: '80vh' }}>
                <h2 id="recipe-selector-title">끼니 편집</h2>
                <div className="planner-settings-row">
                    <button className="secondary-btn" onClick={recommend}>끼니 추천</button>
                    <button className="secondary-btn" onClick={onClose}>취소</button>
                    <button className="primary-btn" disabled={!selected.length} onClick={() => onSave(selected)}>저장</button>
                </div>
                {error && <p role="alert">{error}</p>}
                {selected.length > 0 && <ol>{selected.map((food, index) => (
                    <li key={index}>{food.name} <button aria-label={food.name + ' 삭제'}
                        onClick={() => setSelected(selected.filter((_, i) => i !== index))}>삭제</button></li>
                ))}</ol>}
                <input type="search" aria-label="레시피 검색" placeholder="음식명 또는 카테고리 검색"
                    value={keyword} onChange={event => setKeyword(event.target.value)} />
                <div style={{ overflowY: 'auto' }}>
                    {searchResult.map(food => (
                        <button key={food.id ?? food.name} type="button" className="search-item"
                            onClick={() => { setSelected([...selected, food]); setError(''); }}
                            style={{ display: 'block', width: '100%', textAlign: 'left' }}>
                            {food.name} <span>[{food.category}]</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

import Dialog from '../../../common/components/Dialog';
import { useRef, useState } from 'react';
import type { Food, Meal } from '../api/types';
import { useSearch } from '../../../common/hooks/useSearch';

interface Props {
    date: string;
    index: number;
    foods: Food[];
    onOpenRecipes: () => void;
    saveError: string;
    currentMeal?: Meal | null;
    onSave: (items: Food[]) => void;
    onAutoGenerate: (selection: Food[]) => { items: Food[]; notice: string } | string | null;
    onClose: () => void;
}

export default function RecipeSelectorModal({ date, index, foods, currentMeal, saveError, onSave, onAutoGenerate, onClose, onOpenRecipes }: Props) {
    const searchInput = useRef<HTMLInputElement>(null);
    const [keyword, setKeyword] = useState('');
    const [selected, setSelected] = useState(currentMeal?.items ?? []);
    const initial = currentMeal?.items ?? [];
    const dirty = initial.length !== selected.length || initial.some((food, index) => food !== selected[index]);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const { searchResult } = useSearch<Food>(foods, keyword, [food => food.name, food => food.category]);

    function recommend() {
        setNotice('');
        const result = onAutoGenerate(selected);
        if (typeof result === 'string') setError(result);
        else if (result) {
            setSelected(result.items);
            setNotice(result.notice);
            setError('');
        }
    }

    return (
        <Dialog title={`${date} · 끼니 ${index + 1} 편집`} onClose={onClose}>
            {error && <p role="alert">{error}</p>}
            {notice && <p role="status">{notice}</p>}
            {saveError && <p role="alert">{saveError}</p>}
            {selected.length > 0 && <ol>{selected.map((food, index) => (
                <li key={index}>{food.name} <button aria-label={food.name + ' 삭제'}
                    onClick={() => { setSelected(selected.filter((_, i) => i !== index)); setNotice(''); }}>삭제</button></li>
            ))}</ol>}
            <label className="form-group">레시피 검색
                <input ref={searchInput} type="search" placeholder="음식명 또는 카테고리 검색"
                    value={keyword} onChange={event => setKeyword(event.target.value)} />
            </label>
            {foods.length === 0 ? (
                <div className="list-empty">
                    <p>등록된 레시피가 없습니다.</p>
                    <button type="button" className="secondary-btn" onClick={() => {
                        if (!dirty || confirm('편집 중인 끼니 변경사항을 버리고 레시피 사전으로 이동하시겠습니까?')) onOpenRecipes();
                    }}>레시피 사전으로 이동</button>
                </div>
            ) : searchResult.length === 0 && (
                <div className="list-empty">
                    <p>검색 결과가 없습니다.</p>
                    <button type="button" className="secondary-btn" onClick={() => {
                        setKeyword('');
                        searchInput.current?.focus();
                    }}>검색어 지우기</button>
                </div>
            )}
            <div style={{ overflowY: 'auto' }}>
                {searchResult.map(food => (
                    <button key={food.id ?? food.name} type="button" className="search-item"
                        onClick={() => { setSelected([...selected, food]); setError(''); setNotice(''); }}
                        style={{ display: 'block', width: '100%', textAlign: 'left' }}>
                        {food.name} <span>[{food.category}]</span>
                    </button>
                ))}
            </div>
            <div className="modal-actions">
                <button className="secondary-btn" onClick={recommend}>끼니 추천</button>
                <button className="secondary-btn" onClick={onClose}>취소</button>
                <button className="primary-btn" disabled={!selected.length} onClick={() => onSave(selected)}>저장</button>
            </div>
        </Dialog>
    );
}

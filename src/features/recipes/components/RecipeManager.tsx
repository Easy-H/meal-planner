import { useRef, useState } from 'react';
import { ChefHat, Plus } from 'lucide-react';
import { useRecipeSearch } from '../hooks/useRecipeSearch';
import type { Recipe } from '../api/LocalRecipe';
import { DataTable, type Column } from '../../../common/components/DataTable';
import ListEmptyState from '../../../common/components/ListEmptyState';
import RowActions from '../../../common/components/RowActions';

interface Props {
    foods: Recipe[];
    notice: string;
    error: string;
    onEdit: (food: Recipe) => void;
    onDelete: (food: Recipe) => void;
    onAdd: (searchTerm: string) => void;
}

export default function RecipeManager({ foods, notice, error, onEdit, onDelete, onAdd }: Props) {
    const [searchTerm, setSearchTerm] = useState('');
    const [category, setCategory] = useState('');
    const [style, setStyle] = useState('');
    const searchInput = useRef<HTMLInputElement>(null);
    const { searchResult } = useRecipeSearch(foods, searchTerm);
    const categories = [...new Set(foods.map(food => food.category))];
    const styles = [...new Set(foods.flatMap(food => food.style ?? []))];
    const filteredFoods = searchResult.filter(food => (!category || category === food.category) &&
        (!style || food.style?.includes(style)));

    const columns: Column<Recipe>[] = [
        { header: '요리명', sticky: true, render: food => food.name },
        { header: '카테고리', render: food => food.category },
        { header: '스타일', render: food => food.style?.join(', ') },
        { header: '포함 재료', mobileDetail: true, render: food => Object.keys(food.ingredients).join(', ') },
        { header: '관리', render: food => <RowActions name={food.name} onEdit={() => onEdit(food)} onDelete={() => onDelete(food)} /> }
    ];

    return (
        <>
            <header className="list-toolbar">
                <div className="page-heading"><ChefHat aria-hidden="true" /><h1>레시피 사전</h1></div>
                <label className="form-group">레시피 검색
                    <input ref={searchInput} type="search" placeholder="요리명, 카테고리 또는 재료"
                        value={searchTerm} onChange={event => setSearchTerm(event.target.value)} />
                </label>
                <label className="form-group">카테고리
                    <select value={category} onChange={event => setCategory(event.target.value)}>
                        <option value="">전체</option>
                        {[...new Set([...categories, category])].filter(Boolean).map(value => <option key={value}>{value}</option>)}
                    </select>
                </label>
                <label className="form-group">스타일
                    <select value={style} onChange={event => setStyle(event.target.value)}>
                        <option value="">전체</option>
                        {[...new Set([...styles, style])].filter(Boolean).map(value => <option key={value}>{value}</option>)}
                    </select>
                </label>
                <button data-dialog-return className="primary-btn" onClick={() => onAdd(searchTerm)}><Plus /> 레시피 추가</button>
                {notice && <p className="toolbar-feedback" role="status">{notice}</p>}
                {error && <p className="toolbar-feedback" role="alert">{error}</p>}
            </header>
            <div className="page-content">
                {filteredFoods.length > 0 ? (
                    <DataTable mobileDetailsLabel="포함 재료" label="레시피 목록" data={filteredFoods} columns={columns} rowKey={food => food.id} />
                ) : (
                    <ListEmptyState empty={!foods.length} itemName="레시피" onAdd={() => onAdd('')} onReset={() => {
                        setSearchTerm('');
                        setCategory('');
                        setStyle('');
                        searchInput.current?.focus();
                    }} />
                )}
            </div>
        </>
    );
}

import React, { useState } from 'react';
import { useRecipeSearch } from '../hooks/useRecipeSearch';
import { ChefHat, Plus, Search, Trash2, Edit2 } from 'lucide-react';
import { Recipe } from '../api/LocalRecipe';
import { DataTable, Column } from '../../../common/components/DataTable';

interface RecipeManagerProps {
    foods: Recipe[];
    onEdit: (food: Recipe) => void;
    onDelete: (id: string | number) => void;
    onAdd: (searchTerm: string) => void;
}

function RecipeManager({ foods, onEdit, onDelete, onAdd }: RecipeManagerProps) {
    // 1. 검색어 상태 관리
    const [searchTerm, setSearchTerm] = useState<string>('');
    const { searchResult } = useRecipeSearch(foods, searchTerm);

    // 2. 검색어에 따른 필터링 로직
    const filteredFoods = searchResult;

    const columns: Column<Recipe>[] = [
        {
            header: "요리명",
            headerClassName: "sticky-col",
            headerStyle: { width: '200px', minWidth: '200px' },
            cellClassName: "sticky-col font-semibold",
            cellStyle: { textAlign: 'left', paddingLeft: '20px' },
            render: (food) => food.name
        },
        {
            header: "카테고리",
            headerStyle: { width: '120px' },
            cellStyle: { textAlign: 'center' },
            render: (food) => (
                <span className="badge" style={{ background: '#f1f5f9', padding: '4px 8px', borderRadius: '6px', fontSize: '0.8rem' }}>
                    {food.category}
                </span>
            )
        },
        {
            header: "스타일",
            headerStyle: { width: '150px' },
            cellStyle: { textAlign: 'center' },
            render: (food) => (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', justifyContent: 'center' }}>
                    {food.style && food.style.map((s: string, i: number) => (
                        <span key={i} style={{ fontSize: '0.75rem', color: 'var(--primary-color)', background: '#f0fdf4', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--primary-color)', whiteSpace: 'nowrap' }}>
                            #{s}
                        </span>
                    ))}
                </div>
            )
        },
        {
            header: "포함 재료",
            cellStyle: { fontSize: '0.9rem', color: '#666' },
            render: (food) => Object.keys(food.ingredients || {}).join(', ')
        },
        {
            header: "관리",
            headerClassName: "sticky-col-right",
            headerStyle: { width: '100px', minWidth: '100px' },
            cellClassName: "sticky-col-right",
            render: (food) => (
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                    <button 
                        style={{ color: 'var(--primary-color)', background: 'none', cursor: 'pointer', padding: '4px' }} 
                        onClick={() => onEdit(food)}
                        title="수정"
                    >
                        <Edit2 size={16} />
                    </button>
                    <button 
                        className="del-text" 
                        onClick={(e: React.MouseEvent) => { e.stopPropagation(); onDelete(food.id); }} 
                        style={{ color: '#ff5252', background: 'none', cursor: 'pointer', padding: '4px' }}
                        title="삭제"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            )
        }
    ];

    return (
        <>
            <div className="card toolbar-card" style={{ marginBottom: '20px' }}>
                <div className="toolbar" style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '10px' }}>
                    <ChefHat size={20} color="var(--primary-color)" />
                    <h3 style={{ whiteSpace: 'nowrap' }}>레시피 사전</h3>
                </div>
                <div style={{ position: 'relative', flex: '1 1 250px' }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input 
                        type="text" 
                        placeholder="요리명, 카테고리 또는 재료 검색..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ width: '100%', paddingLeft: '40px' }}
                    />
                </div>
                <button className="primary-btn" onClick={() => onAdd(searchTerm)} style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0, whiteSpace: 'nowrap' }}>
                    <Plus size={16} /> 새 레시피 등록
                </button>
            </div>
            </div>

            <div className="card table-card" style={{ overflow: 'hidden' }}>
                <div className="table-container" style={{ maxHeight: '65vh', border: 'none' }}>
                    <DataTable 
                        data={filteredFoods}
                        columns={columns}
                        rowKey={(food) => food.id}
                        emptyMessage="검색 결과가 없습니다."
                    />
            </div>
            </div>
        </>
    );
}

export default RecipeManager;
import React, { useState } from 'react';
import { Food, Meal } from '../api/types'; // Meal 타입 임포트
import { useSearch } from '../../../common/hooks/useSearch';

interface RecipeSelectorModalProps {
    foods: Food[];
    currentMeal?: Meal | null; // currentMeal prop 추가
    onSave: (selectedItems: Food[]) => void; // onSelect 대신 onSave 사용
    onAutoGenerate: (currentSelection?: Food[]) => Food[] | null; // onAutoGenerate prop 추가
    onClose: () => void;
}

const RecipeSelectorModal: React.FC<RecipeSelectorModalProps> = ({ foods, onSave, onClose }) => {
    const [keyword, setKeyword] = useState('');
    
    const { searchResult } = useSearch<Food>(
        foods, 
        keyword, 
        [ (f) => f.name, (f) => f.category ]
    );

    return (
        <div className="modal-overlay">
            <div className="modal-content card" style={{ maxWidth: '500px', maxHeight: '80vh' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2>음식 선택</h2>
                    <button onClick={onClose}>&times;</button>
                </div>

                <input 
                    type="text"
                    placeholder="음식명 또는 카테고리 검색..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    style={{ width: '100%', padding: '10px', margin: '15px 0' }}
                />

                <div style={{ overflowY: 'auto', flex: 1 }}>
                    {searchResult.map(food => (
                        <div 
                            key={food.name} 
                            className="search-item"
                            onClick={() => onSave([food])} // 수동 선택 시 배열로 전달
                            style={{ padding: '12px', borderBottom: '1px solid #eee', cursor: 'pointer' }}
                        >
                            <strong>{food.name}</strong> <span style={{ color: '#888', fontSize: '0.8rem' }}>[{food.category}]</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default RecipeSelectorModal;
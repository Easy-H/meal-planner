import React, { useState } from 'react';
import { priceService } from '../api/priceService';
import { DataTable, Column } from '../../../common/components/DataTable';
import { IngredientPrices } from '../../../common/models/ingredient';

interface PriceManagerProps {
    prices: IngredientPrices;
    setPrices: React.Dispatch<React.SetStateAction<IngredientPrices>>;
}

function PriceManager({ prices, setPrices }: PriceManagerProps) {
    const [newItem, setNewItem] = useState<{ name: string; price: string }>({ name: '', price: '' });

    const handleAdd = () => {
        if (!newItem.name.trim()) return;
        const updated = { ...prices, [newItem.name]: Number(newItem.price) };
        setPrices(updated);
        priceService.savePrices(updated);
        setNewItem({ name: '', price: '' });
    };

    const columns: Column<[string, IngredientPrices[string]]>[] = [
        { 
            header: "재료", 
            render: ([name]) => name 
        },
        { 
            header: "가격",
            numeric: true,
            render: ([, price]) => {
                // IngredientPrices는 number이거나 상세 객체일 수 있음
                const val = typeof price === 'number' ? price : (price?.purchasePrice ?? 0);
                return `₩${val.toLocaleString()}`;
            }
        },
        { 
            header: "관리", 
            render: ([name]) => (
                <button onClick={() => {
                    const next = { ...prices }; 
                    delete next[name];
                    setPrices(next); 
                    priceService.savePrices(next);
                }}>삭제</button>
            ) 
        }
    ];

    return (
        <div className="page-section">
            <h2>💰 재료 원가 관리 (100g 기준)</h2>
            <div className="price-input-row">
                <input placeholder="재료명" value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} />
                <input type="number" placeholder="가격" value={newItem.price} onChange={e => setNewItem({...newItem, price: e.target.value})} />
                <button onClick={handleAdd}>등록/수정</button>
            </div>
            {Object.keys(prices).length ? <DataTable
                data={Object.entries(prices)}
                columns={columns}
                label="재료 원가 목록"
                rowKey={([name]) => name}
            /> : <p>등록된 재료가 없습니다.</p>}
        </div>
    );
}
export default PriceManager;
import { useEffect, useRef, useState } from 'react';
import { Database, Plus, Save } from 'lucide-react';
import * as Hangul from 'hangul-js';
import { useBlocker } from 'react-router-dom';
import InventoryLeaveDialog from '../features/inventory/components/InventoryLeaveDialog';
import { priceSaveError, priceService, samePrices, withIngredient } from '../features/inventory/api/priceService';
import IngredientFormModal from '../features/inventory/components/IngredientFormModal';
import type { Ingredient, IngredientPrices } from '../features/inventory/api/types';
import { DataTable, type Column } from '../common/components/DataTable';
import ListEmptyState from '../common/components/ListEmptyState';
import RowActions from '../common/components/RowActions';

function InventoryPage() {
    const [saved, setSaved] = useState(priceService.getPrices);
    const [prices, setPrices] = useState(saved);
    const dirty = !samePrices(prices, saved);
    const blocker = useBlocker(({ currentLocation, nextLocation }) =>
        dirty && currentLocation.pathname !== nextLocation.pathname);

    useEffect(() => {
        if (!dirty) return;
        function beforeUnload(event: BeforeUnloadEvent) {
            event.preventDefault();
            event.returnValue = true;
        }
        window.addEventListener('beforeunload', beforeUnload);
        return () => window.removeEventListener('beforeunload', beforeUnload);
    }, [dirty]);
    const [searchTerm, setSearchTerm] = useState('');
    const [editor, setEditor] = useState<{ ingredient?: Ingredient } | null>(null);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const searchInput = useRef<HTMLInputElement>(null);
    const addButton = useRef<HTMLButtonElement>(null);

    const ingredients = Object.keys(prices).sort().map(name => {
        const entry = prices[name];
        const detail = typeof entry === 'number' ? { purchasePrice: entry, purchaseWeight: 100 } : entry;
        return { name, ...detail };
    });
    const filtered = ingredients.filter(item => !searchTerm || Hangul.search(item.name, searchTerm) >= 0);

    function updateDraft(updated: IngredientPrices, message: string) {
        setPrices(updated);
        setError('');
        setNotice(message);
    }

    function handleSaveIngredient(oldName: string | undefined, data: Ingredient) {
        updateDraft(withIngredient(prices, oldName, data), '목록에 반영했습니다.');
        setEditor(null);
    }

    function handleDelete(name: string) {
        if (!window.confirm(`‘${name}’ 식재료를 목록에서 삭제하시겠습니까?`)) return;
        const next = { ...prices };
        delete next[name];
        updateDraft(next, '목록에서 삭제했습니다.');
        addButton.current?.focus();
    }

    function handleSave() {
        setNotice('');
        try {
            priceService.savePrices(prices);
            setSaved(prices);
            setError('');
            setNotice('식재료 사전을 저장했습니다.');
            return true;
        } catch {
            setError(priceSaveError);
            return false;
        }
    }

    const columns: Column<Ingredient>[] = [
        { header: '식재료명', sticky: true, render: item => item.name },
        { header: '구매가 (₩)', numeric: true, render: item => item.purchasePrice.toLocaleString('ko-KR') },
        { header: '구매 중량 (g)', numeric: true, render: item => item.purchaseWeight.toLocaleString('ko-KR') },
        { header: '탄수화물 (g/100g)', numeric: true, mobileDetail: true, render: item => item.carbs ?? '—' },
        { header: '단백질 (g/100g)', numeric: true, mobileDetail: true, render: item => item.protein ?? '—' },
        { header: '지방 (g/100g)', numeric: true, mobileDetail: true, render: item => item.fat ?? '—' },
        { header: '관리', render: item => <RowActions name={item.name}
            onEdit={() => setEditor({ ingredient: item })} onDelete={() => handleDelete(item.name)} /> }
    ];

    return (
        <div className="page-container">
            <header className="list-toolbar">
                <div className="page-heading"><Database aria-hidden="true" /><h1>식재료 사전</h1></div>
                <label className="form-group">식재료 검색
                    <input ref={searchInput} type="search" value={searchTerm}
                        onChange={event => setSearchTerm(event.target.value)} />
                </label>
                <button ref={addButton} data-dialog-return className="secondary-btn" onClick={() => setEditor({})}>
                    <Plus /> 식재료 추가
                </button>
                <button className="primary-btn" disabled={!dirty} onClick={handleSave}><Save /> 저장</button>
                {dirty && <p className="toolbar-feedback" role="status">저장하지 않은 변경사항이 있습니다.</p>}
                {notice && <p className="toolbar-feedback" role="status">{notice}</p>}
                {error && <p className="toolbar-feedback" role="alert">{error}</p>}
            </header>
            <div className="page-content">
                {filtered.length > 0 ? (
                    <DataTable mobileDetailsLabel="영양 정보" label="식재료 목록" data={filtered} columns={columns} rowKey={item => item.name} />
                ) : (
                    <ListEmptyState empty={!ingredients.length} itemName="식재료" onAdd={() => setEditor({})}
                        onReset={() => { setSearchTerm(''); searchInput.current?.focus(); }} />
                )}
            </div>
            {blocker.state === 'blocked' && <InventoryLeaveDialog error={error} onStay={blocker.reset}
                onDiscard={blocker.proceed} onSave={() => { if (handleSave()) blocker.proceed(); }} />}
            {editor && <IngredientFormModal {...editor} onSave={handleSaveIngredient} onClose={() => setEditor(null)} />}
        </div>
    );
}

export default InventoryPage;

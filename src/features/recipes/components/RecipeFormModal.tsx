import { useId, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import IconButton from '../../../common/components/IconButton';
import Dialog from '../../../common/components/Dialog';
import type { Food } from '../api/types';
import type { Recipe } from '../api/LocalRecipe';

interface IngredientRow {
    name: string;
    weight: string;
}

interface Props {
    recipe?: Recipe | null;
    initialName?: string;
    onSave: (data: Food) => void;
    onClose: () => void;
}

function ingredientError(row: IngredientRow) {
    if (row.name.trim()) {
        return Number.isFinite(Number(row.weight)) && Number(row.weight) > 0 ? '' : '0보다 큰 무게를 입력해 주세요.';
    }
    return row.weight.trim() ? '재료명을 입력해 주세요.' : '';
}

export default function RecipeFormModal({ recipe, initialName = '', onSave, onClose }: Props) {
    const id = useId();
    const [name, setName] = useState(recipe?.name ?? initialName);
    const [category, setCategory] = useState(recipe?.category ?? '주식');
    const [styles, setStyles] = useState(recipe?.style?.length ? recipe.style : ['기타']);
    const [rows, setRows] = useState<IngredientRow[]>(() => {
        const entries = Object.entries(recipe?.ingredients ?? {});
        return entries.length ? entries.map(([name, weight]) => ({ name, weight: String(weight) })) : [{ name: '', weight: '' }];
    });
    const [submitted, setSubmitted] = useState(false);
    const [saveError, setSaveError] = useState('');
    const categories = [...new Set(['주식', '국', '메인반찬', '밑반찬', category])];
    const nameError = submitted && !name.trim();

    function updateRow(index: number, change: Partial<IngredientRow>) {
        setRows(previous => previous.map((row, i) => i === index ? { ...row, ...change } : row));
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSubmitted(true);
        setSaveError('');
        const invalidRow = rows.findIndex(row => ingredientError(row));
        if (!name.trim() || invalidRow >= 0) {
            const field = !name.trim() ? 'name' : rows[invalidRow].name.trim() ? `weight-${invalidRow}` : `ingredient-${invalidRow}`;
            event.currentTarget.querySelector<HTMLInputElement>(`[name="${field}"]`)?.focus();
            return;
        }

        const style = styles.map(value => value.trim()).filter(Boolean);
        try {
            onSave({
                name: name.trim(), category, style: style.length ? style : ['기타'],
                ingredients: Object.fromEntries(rows.filter(row => row.name.trim()).map(row => [row.name.trim(), Number(row.weight)])),
                nutrition: recipe?.nutrition ?? { carbs: 50, protein: 20, fat: 15 }
            });
        } catch {
            setSaveError('레시피를 저장하지 못했습니다. 저장 버튼을 눌러 다시 시도해 주세요.');
        }
    }

    return (
        <Dialog title={recipe ? '레시피 수정' : '새 레시피 등록'} onClose={onClose}>
            <form noValidate onSubmit={submit}>
                <div className="form-columns">
                    <div className="form-group">
                        <label htmlFor={`${id}-name`}>레시피 이름</label>
                        <input id={`${id}-name`} name="name" required value={name} onChange={event => setName(event.target.value)}
                            aria-invalid={nameError} aria-describedby={nameError ? `${id}-name-error` : undefined} />
                        {nameError && <p className="field-error" id={`${id}-name-error`}>레시피 이름을 입력해 주세요.</p>}
                    </div>
                    <label className="form-group">카테고리
                        <select value={category} onChange={event => setCategory(event.target.value)}>
                            {categories.map(value => <option key={value}>{value}</option>)}
                        </select>
                    </label>
                </div>
                <section className="form-fields">
                    <div className="section-header">
                        <h3>스타일 태그</h3>
                        <IconButton label="스타일 추가" onClick={() => setStyles([...styles, ''])}><Plus aria-hidden="true" /></IconButton>
                    </div>
                    {styles.map((style, index) => (
                        <div key={index} className="form-row">
                            <label className="form-group">스타일 {index + 1}
                                <input value={style} onChange={event => setStyles(styles.map((value, i) => i === index ? event.target.value : value))} />
                            </label>
                            {styles.length > 1 && <button type="button" className="danger-btn" aria-label={`스타일 ${index + 1} 제거`}
                                onClick={() => setStyles(styles.filter((_, i) => i !== index))}>제거</button>}
                        </div>
                    ))}
                </section>
                <section className="form-fields">
                    <div className="section-header">
                        <h3>재료 구성</h3>
                        <IconButton label="재료 추가" onClick={() => setRows([...rows, { name: '', weight: '' }])}><Plus aria-hidden="true" /></IconButton>
                    </div>
                    {rows.map((row, index) => {
                        const error = submitted ? ingredientError(row) : '';
                        const errorId = `${id}-row-${index}-error`;
                        const missingName = Boolean(error) && !row.name.trim();
                        return (
                            <div key={index}>
                                <div className="form-row">
                                    <label className="form-group">재료명 {index + 1}
                                        <input name={`ingredient-${index}`} value={row.name} aria-invalid={missingName}
                                            aria-describedby={missingName ? errorId : undefined}
                                            onChange={event => updateRow(index, { name: event.target.value })} />
                                    </label>
                                    <label className="form-group">사용량 (g)
                                        <input name={`weight-${index}`} type="number" step="any" min="0" value={row.weight}
                                            aria-invalid={Boolean(error) && !missingName} aria-describedby={error && !missingName ? errorId : undefined}
                                            onChange={event => updateRow(index, { weight: event.target.value })} />
                                    </label>
                                    <button type="button" className="danger-btn" aria-label={`재료 ${index + 1} 제거`}
                                        onClick={() => setRows(rows.filter((_, i) => i !== index))}>제거</button>
                                </div>
                                {error && <p id={errorId} className="field-error">{error}</p>}
                            </div>
                        );
                    })}
                </section>
                {(nameError || (submitted && rows.some(row => ingredientError(row)))) && <p role="alert">표시된 입력값을 확인해 주세요.</p>}
                {saveError && <p role="alert">{saveError}</p>}
                <div className="modal-actions">
                    <button type="button" className="secondary-btn" onClick={onClose}>취소</button>
                    <button type="submit" className="primary-btn">저장</button>
                </div>
            </form>
        </Dialog>
    );
}

import { useId, useState, type FormEvent } from 'react';
import Dialog from '../../../common/components/Dialog';
import type { Ingredient } from '../api/types';

interface Props {
    ingredient?: Ingredient | null;
    priceName?: string;
    saveError?: string;
    onSave: (originalName: string | undefined, data: Ingredient) => void;
    onClose: () => void;
}

const purchaseFields = [
    { key: 'purchasePrice', label: '구매 가격 (₩)', min: 0, initial: 0 },
    { key: 'purchaseWeight', label: '구매 중량 (g)', min: 0.01, initial: 100 }
] as const;
const nutritionFields = [
    { key: 'carbs', optional: true, label: '탄수화물 (g)', min: 0 },
    { key: 'protein', optional: true, label: '단백질 (g)', min: 0 },
    { key: 'fat', optional: true, label: '지방 (g)', min: 0 }
] as const;
const fields = [...purchaseFields, ...nutritionFields];
type NumericField = typeof fields[number];

export default function IngredientFormModal({ ingredient, priceName, saveError, onSave, onClose }: Props) {
    const id = useId();
    const [name, setName] = useState(priceName ?? ingredient?.name ?? '');
    const [values, setValues] = useState(() => Object.fromEntries(fields.map(field => {
        const initial = 'initial' in field ? field.initial : '';
        const fallback = priceName && field.key === 'purchasePrice' ? '' : initial;
        return [field.key, String(ingredient?.[field.key] ?? fallback)];
    })));
    const [submitted, setSubmitted] = useState(false);

    function numberError(field: NumericField) {
        const { key, min } = field;
        if (!values[key].trim()) return 'optional' in field ? '' : '값을 입력해 주세요.';
        if (!Number.isFinite(Number(values[key])) || Number(values[key]) < min) return `${min} 이상의 수를 입력해 주세요.`;
        return '';
    }

    const optionalNumber = (value: string) => value.trim() ? Number(value) : undefined;

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSubmitted(true);
        const invalid = !name.trim() ? 'name' : fields.find(field => numberError(field))?.key;
        if (invalid) {
            event.currentTarget.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
            return;
        }
        onSave(ingredient?.name, {
            name: priceName ?? name.trim(), purchasePrice: Number(values.purchasePrice), purchaseWeight: Number(values.purchaseWeight),
            carbs: optionalNumber(values.carbs), protein: optionalNumber(values.protein), fat: optionalNumber(values.fat)
        });
    }

    function renderNumber(field: NumericField) {
        const fieldId = `${id}-${field.key}`;
        const error = submitted ? numberError(field) : '';
        return (
            <div className="form-group" key={field.key}>
                <label htmlFor={fieldId}>{field.label}</label>
                <input id={fieldId} name={field.key} type="number" step="any" min={field.min} required={!('optional' in field)}
                    value={values[field.key]} aria-invalid={Boolean(error)} aria-describedby={error ? `${fieldId}-error` : undefined}
                    onChange={event => setValues(previous => ({ ...previous, [field.key]: event.target.value }))} />
                {error && <p className="field-error" id={`${fieldId}-error`}>{error}</p>}
            </div>
        );
    }

    const nameError = submitted && !name.trim();
    const invalid = nameError || (submitted && fields.some(field => numberError(field)));

    return (
        <Dialog title={priceName ? `${priceName} 가격 등록` : ingredient ? '식재료 수정' : '식재료 등록'} onClose={onClose}>
            <form noValidate onSubmit={submit}>
                <div className="form-group">
                    <label htmlFor={`${id}-name`}>식재료명</label>
                    <input id={`${id}-name`} name="name" required readOnly={Boolean(priceName)} value={name} onChange={event => setName(event.target.value)}
                        aria-invalid={nameError} aria-describedby={nameError ? `${id}-name-error` : undefined} />
                    {nameError && <p className="field-error" id={`${id}-name-error`}>식재료 이름을 입력해 주세요.</p>}
                </div>
                <fieldset className="form-columns">
                    <legend>구매 정보</legend>
                    {purchaseFields.map(renderNumber)}
                </fieldset>
                <fieldset className="form-columns">
                    <legend>영양 정보 (100g당, 선택)</legend>
                    {nutritionFields.map(renderNumber)}
                </fieldset>
                {invalid && <p role="alert">표시된 입력값을 확인해 주세요.</p>}
                {saveError && <p role="alert">{saveError}</p>}
                <div className="modal-actions">
                    <button type="button" className="secondary-btn" onClick={onClose}>취소</button>
                    <button type="submit" className="primary-btn">{priceName ? '저장' : '목록에 적용'}</button>
                </div>
            </form>
        </Dialog>
    );
}

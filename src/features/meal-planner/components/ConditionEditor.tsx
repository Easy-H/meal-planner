import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import IconButton from '../../../common/components/IconButton';
import { conditionError, conditionLabels, conditionTypes, newCondition, priorityLabels } from '../api/conditions';
import type { ConditionPriority, GenerationCondition } from '../api/types';

type Props = {
    conditions: GenerationCondition[];
    ingredients: string[];
    categories: string[];
    onChange: (conditions: GenerationCondition[]) => void;
};

export function ConditionEditor({ conditions, ingredients, categories, onChange }: Props) {
    const listId = useId();
    const [addition, setAddition] = useState('');
    const available = conditionTypes.filter(type => type === 'spacing' || !conditions.some(condition => condition.type === type));
    const selected = available.find(type => type === addition) ?? available[0];

    function move(index: number, step: number) {
        const next = [...conditions];
        [next[index], next[index + step]] = [next[index + step], next[index]];
        onChange(next);
    }

    return (
        <fieldset>
            <legend>조건</legend>
            <p>매우 높음(필수)은 조건을 만족하는 조합만 생성합니다. 같은 우선순위에서는 목록 위쪽의 조건부터 적용합니다.</p>
            <p>날짜 잠금은 캘린더에서 설정합니다.</p>
            <datalist id={listId}>{ingredients.map(name => <option key={name} value={name} />)}</datalist>
            {conditions.map((condition, index) => {
                const label = conditionLabels[condition.type];
                const rowLabel = condition.type === 'spacing' && condition.ingredient.trim()
                    ? `${label} (${condition.ingredient}, ${condition.category || '전체 카테고리'})` : label;
                const update = (updated: GenerationCondition) =>
                    onChange(conditions.map(item => item.id === condition.id ? updated : item));
                return (
                    <fieldset key={condition.id} className="planner-condition">
                        <legend>{label}</legend>
                        <div className="planner-settings-row">
                            <ConditionFields condition={condition} listId={listId} categories={categories} onChange={update} />
                            <label>우선순위 <select value={condition.priority}
                                onChange={event => update({ ...condition, priority: event.target.value as ConditionPriority })}>
                                {Object.entries(priorityLabels).map(([priority, name]) => <option key={priority} value={priority}>{name}</option>)}
                            </select></label>
                            <div className="planner-condition-actions">
                                <IconButton label={`${rowLabel} 위로 이동`} disabled={index === 0} onClick={() => move(index, -1)}>
                                    <ArrowUp aria-hidden="true" />
                                </IconButton>
                                <IconButton label={`${rowLabel} 아래로 이동`} disabled={index === conditions.length - 1} onClick={() => move(index, 1)}>
                                    <ArrowDown aria-hidden="true" />
                                </IconButton>
                                <IconButton label={`${rowLabel} 삭제`} onClick={() => onChange(conditions.filter(item => item.id !== condition.id))}>
                                    <Trash2 aria-hidden="true" />
                                </IconButton>
                            </div>
                        </div>
                    </fieldset>
                );
            })}
            <div className="planner-settings-row">
                <label>추가할 조건 <select value={selected} onChange={event => setAddition(event.target.value)}>
                    {available.map(type => <option key={type} value={type}>{conditionLabels[type]}</option>)}
                </select></label>
                <button type="button" className="secondary-btn"
                    onClick={() => onChange([...conditions, newCondition(selected, crypto.randomUUID())])}>조건 추가</button>
            </div>
        </fieldset>
    );
}

function ConditionFields({ condition, listId, categories, onChange }: {
    condition: GenerationCondition;
    listId: string;
    categories: string[];
    onChange: (condition: GenerationCondition) => void;
}) {
    const errorId = useId();
    const error = conditionError(condition);
    const invalid = { 'aria-invalid': Boolean(error), 'aria-describedby': error ? errorId : undefined };
    return (
        <>
            {condition.type === 'budget' && (
                <label>상한액 (원) <input type="number" required min={0} step="any" {...invalid}
                    value={Number.isNaN(condition.amount) ? '' : condition.amount}
                    onChange={event => onChange({ ...condition, amount: event.target.valueAsNumber })} /></label>
            )}
            {condition.type === 'protein' && (
                <label>하루 목표 (g) <input type="number" required min={0} step="any" {...invalid}
                    value={Number.isNaN(condition.grams) ? '' : condition.grams}
                    onChange={event => onChange({ ...condition, grams: event.target.valueAsNumber })} /></label>
            )}
            {condition.type === 'spacing' && (
                <>
                    <label>재료 <input required list={listId} value={condition.ingredient}
                        {...(!condition.ingredient.trim() ? invalid : {})}
                        onChange={event => onChange({ ...condition, ingredient: event.target.value })} /></label>
                    <label>적용 카테고리 <select value={condition.category}
                        onChange={event => onChange({ ...condition, category: event.target.value })}>
                        <option value="">전체 카테고리</option>
                        {[...new Set([...categories, condition.category].filter(Boolean))].map(category =>
                            <option key={category}>{category}</option>)}
                    </select></label>
                    <label>금지 간격 (끼니) <input type="number" required min={1} max={Number.MAX_SAFE_INTEGER}
                        {...(condition.ingredient.trim() ? invalid : {})}
                        value={Number.isNaN(condition.interval) ? '' : condition.interval}
                        onChange={event => onChange({ ...condition, interval: event.target.valueAsNumber })} /></label>
                </>
            )}
            {error && <p id={errorId} className="field-error planner-condition-error">{error}</p>}
        </>
    );
}

import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { useId } from 'react';
import IconButton from '../../../common/components/IconButton';
import { conditionError, conditionLabels, priorityLabels, redundantConditionIds } from '../api/conditions';
import type { ConditionPriority, GenerationCondition } from '../api/types';

type Props = {
    conditions: GenerationCondition[];
    ingredients: string[];
    precedingConditions?: GenerationCondition[];
    onAdd?: () => void;
    categories: string[];
    onChange: (conditions: GenerationCondition[]) => void;
};

export function ConditionEditor({ conditions, ingredients, categories, precedingConditions = [], onAdd, onChange }: Props) {
    const titleId = useId();
    const listId = useId();
    const redundant = redundantConditionIds([...precedingConditions, ...conditions]);

    function move(index: number, step: number) {
        const next = [...conditions];
        [next[index], next[index + step]] = [next[index + step], next[index]];
        onChange(next);
    }

    return (
        <section className="planner-conditions" aria-labelledby={titleId}>
            <div className="planner-condition-heading">
                <h3 id={titleId}>조건</h3>
                {onAdd && (
                    <IconButton label="조건 추가" onClick={onAdd}><span aria-hidden="true">➕</span></IconButton>
                )}
            </div>
            <datalist id={listId}>{ingredients.map(name => <option key={name} value={name} />)}</datalist>
            {conditions.length > 0 && (
                <>
                    <div className="planner-condition-columns" aria-hidden="true">
                        <span>유형</span>
                        <span>설정값</span>
                        <span>우선순위</span>
                        <span>관리</span>
                    </div>
                    <ul className="planner-condition-list" role="list">
                        {conditions.map((condition, index) => {
                            const label = conditionLabels[condition.type];
                            const rowLabel = condition.type === 'spacing' && condition.ingredient.trim()
                                ? `${label} (${condition.ingredient}, ${condition.category || '전체 카테고리'})` : label;
                            const update = (updated: GenerationCondition) =>
                                onChange(conditions.map(item => item.id === condition.id ? updated : item));

                            return (
                                <li key={condition.id} className="planner-condition-row">
                                    <strong className="planner-condition-name">{label}</strong>
                                    <div className="planner-condition-fields">
                                        <ConditionFields condition={condition} listId={listId} categories={categories} onChange={update} />
                                    </div>
                                    <label className="planner-condition-priority">
                                        <span>우선순위</span>
                                        <select aria-label={`${rowLabel} 우선순위`} value={condition.priority}
                                            onChange={event => update({ ...condition, priority: event.target.value as ConditionPriority })}>
                                            {Object.entries(priorityLabels).map(([priority, name]) => <option key={priority} value={priority}>{name}</option>)}
                                        </select>
                                    </label>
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
                                    {redundant.has(condition.id) && (
                                        <p className="planner-condition-warning" role="status">
                                            다른 조건에 포함되어 추가 효과가 없습니다.
                                        </p>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </>
            )}
        </section>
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
            {condition.type !== 'repetition' && (
                <div className="planner-condition-inputs">
                    {condition.type === 'budget' && (
                        <label className="planner-condition-inline-field">상한액 (원) <input type="number" required min={0} step="any" {...invalid}
                            value={Number.isNaN(condition.amount) ? '' : condition.amount}
                            onChange={event => onChange({ ...condition, amount: event.target.valueAsNumber })} /></label>
                    )}
                    {condition.type === 'protein' && (
                        <label className="planner-condition-inline-field">하루 목표 (g) <input type="number" required min={0} step="any" {...invalid}
                            value={Number.isNaN(condition.grams) ? '' : condition.grams}
                            onChange={event => onChange({ ...condition, grams: event.target.valueAsNumber })} /></label>
                    )}
                    {condition.type === 'spacing' && (
                        <>
                            <label>재료 <input required list={listId} value={condition.ingredient}
                                {...(!condition.ingredient.trim() ? invalid : {})}
                                onChange={event => onChange({ ...condition, ingredient: event.target.value })} /></label>
                            <label>카테고리 <select value={condition.category}
                                onChange={event => onChange({ ...condition, category: event.target.value })}>
                                <option value="">전체 카테고리</option>
                                {[...new Set([...categories, condition.category].filter(Boolean))].map(category =>
                                    <option key={category}>{category}</option>)}
                            </select></label>
                            <label>간격 (끼니) <input type="number" required min={1} max={Number.MAX_SAFE_INTEGER}
                                {...(condition.ingredient.trim() ? invalid : {})}
                                value={Number.isNaN(condition.interval) ? '' : condition.interval}
                                onChange={event => onChange({ ...condition, interval: event.target.valueAsNumber })} /></label>
                        </>
                    )}
                </div>
            )}
            {error && <p id={errorId} className="field-error planner-condition-error">{error}</p>}
        </>
    );
}

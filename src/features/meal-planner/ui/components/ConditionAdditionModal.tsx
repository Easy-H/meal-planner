import { useState } from 'react';
import Dialog from '../../../../common/components/Dialog';
import { conditionLabels, conditionTypes, isConditionList, newCondition, redundantConditionIds } from '../../domain/conditions';
import type { GenerationCondition } from '../../domain/types';
import { ConditionEditor } from './ConditionEditor';

interface Props {
    existingConditions: GenerationCondition[];
    ingredients: string[];
    categories: string[];
    onApply: (conditions: GenerationCondition[]) => void;
    onClose: () => void;
}

export function ConditionAdditionModal({ existingConditions, ingredients, categories, onApply, onClose }: Props) {
    const [type, setType] = useState<GenerationCondition['type']>(conditionTypes[0]);
    const [conditions, setConditions] = useState<GenerationCondition[]>([]);

    const previouslyRedundant = redundantConditionIds(existingConditions);
    const redundant = redundantConditionIds([...existingConditions, ...conditions]);
    const overlapsExisting = existingConditions.some(condition =>
        redundant.has(condition.id) && !previouslyRedundant.has(condition.id));

    function addCondition() {
        const condition = newCondition(type, crypto.randomUUID());
        setConditions(current => [...current, condition]);
    }

    return (
        <Dialog title="조건 추가" className="planner-settings planner-generator" onClose={onClose}>
            <div className="planner-settings-row">
                <label>조건 유형 <select value={type} onChange={event => setType(event.target.value as typeof type)}>
                    {conditionTypes.map(value => <option key={value} value={value}>{conditionLabels[value]}</option>)}
                </select></label>
                <button type="button" className="secondary-btn" onClick={addCondition}>담기</button>
            </div>
            {conditions.length > 0 && (
                <ConditionEditor conditions={conditions} ingredients={ingredients} categories={categories}
                    precedingConditions={existingConditions} onChange={setConditions} />
            )}
            {overlapsExisting && (
                <p className="planner-condition-warning" role="status">
                    적용하면 기존 조건 중 일부가 새 조건에 포함되어 추가 효과가 없어집니다.
                </p>
            )}
            <div className="modal-actions">
                <button type="button" className="primary-btn" disabled={!conditions.length || !isConditionList(conditions)}
                    onClick={() => onApply(conditions)}>적용</button>
            </div>
        </Dialog>
    );
}

import Dialog from '../../../../common/components/Dialog';
import IconButton from '../../../../common/components/IconButton';
import { Settings2 } from 'lucide-react';
import { useState } from 'react';
import { categories } from '../../domain/template';
import type { Food, GenerationMode, GeneratorSettings } from '../../domain/types';
import { ConditionAdditionModal } from './ConditionAdditionModal';
import { ConditionEditor } from './ConditionEditor';
import { isConditionList } from '../../domain/conditions';
import { TemplateManagementModal } from './TemplateManagementModal';
import './plannerGenerator.css';

interface Props {
    initialConfig: GeneratorSettings;
    hasPeriod: boolean;
    foods: Food[];
    ingredients: string[];
    error: string;
    onGenerate: (config: GeneratorSettings, mode: GenerationMode) => void;
    onSave: (config: GeneratorSettings) => void;
    onClose: () => void;
}

export default function GeneratorConfigModal({ initialConfig, hasPeriod, foods, ingredients, error, onGenerate, onSave, onClose }: Props) {
    const { conditions, templates, templateIndex } = initialConfig;
    const [config, setConfig] = useState({ conditions, templates, templateIndex });
    const [mode, setMode] = useState<GenerationMode>('fill');
    const [addingConditions, setAddingConditions] = useState(false);
    const [managingTemplates, setManagingTemplates] = useState(false);
    const available = [...new Set([...categories, ...foods.map(food => food.category)])];
    const valid = Boolean(config.templates[config.templateIndex].name.trim()) && isConditionList(config.conditions);

    return (
        <>
            <Dialog title="식단 생성" className="planner-settings planner-generator" onClose={onClose}>
                <div className="planner-generator-fields">
                    <div className="planner-generator-template">
                        <label>끼니 템플릿 <select value={config.templateIndex}
                            onChange={event => setConfig({ ...config, templateIndex: Number(event.target.value) })}>
                            {config.templates.map((item, index) => <option key={index} value={index}>{item.name}</option>)}
                        </select></label>
                        <IconButton label="템플릿 관리" onClick={() => setManagingTemplates(true)}>
                            <Settings2 aria-hidden="true" />
                        </IconButton>
                    </div>
                    <label>생성 방식 <select value={mode} onChange={event => setMode(event.target.value as GenerationMode)}>
                        <option value="fill">빈 슬롯 채우기</option>
                        <option value="regenerate">잠금이 없는 날짜 재생성</option>
                    </select></label>
                </div>
                <ConditionEditor conditions={config.conditions} ingredients={ingredients} categories={available}
                    onAdd={() => setAddingConditions(true)} onChange={conditions => setConfig({ ...config, conditions })} />
                {!hasPeriod && <p>식단 화면 상단에서 시작일과 종료일을 선택해 주세요.</p>}
                {error && <p role="alert">{error}</p>}
                <div className="modal-actions">
                    <button className="secondary-btn" disabled={!valid} onClick={() => onSave(clean(config))}>설정 저장</button>
                    <button className="primary-btn" disabled={!valid || !hasPeriod} onClick={() => onGenerate(clean(config), mode)}>식단 생성</button>
                </div>
            </Dialog>
            {addingConditions && (
                <ConditionAdditionModal existingConditions={config.conditions} ingredients={ingredients} categories={available}
                    onClose={() => setAddingConditions(false)}
                    onApply={conditions => {
                        setConfig(current => ({ ...current, conditions: [...current.conditions, ...conditions] }));
                        setAddingConditions(false);
                    }} />
            )}
            {managingTemplates && (
                <TemplateManagementModal initialSettings={config} foods={foods}
                    onClose={() => setManagingTemplates(false)}
                    onApply={settings => {
                        setConfig(current => ({ ...current, ...settings }));
                        setManagingTemplates(false);
                    }} />
            )}
        </>
    );
}

function clean(config: GeneratorSettings): GeneratorSettings {
    return { ...config, conditions: config.conditions.map(condition => condition.type === 'spacing'
        ? { ...condition, ingredient: condition.ingredient.trim() } : condition) };
}

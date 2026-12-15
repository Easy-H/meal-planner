import { Copy } from 'lucide-react';
import IconButton from '../../../common/components/IconButton';
import Dialog from '../../../common/components/Dialog';
import { useState } from 'react';
import { categories } from '../api/template';
import type { AutoConfigs, Food, GenerationMode, Template } from '../api/types';
import { ConditionEditor } from './ConditionEditor';
import { isConditionList } from '../api/conditions';
import { TemplateEditor } from './TemplateEditor';

interface Props {
    initialConfig: AutoConfigs;
    foods: Food[];
    ingredients: string[];
    error: string;
    onGenerate: (config: AutoConfigs, mode: GenerationMode) => void;
    onSave: (config: AutoConfigs) => void;
    onClose: () => void;
}

export default function GeneratorConfigModal({ initialConfig, foods, ingredients, error, onGenerate, onSave, onClose }: Props) {
    const [config, setConfig] = useState(initialConfig);
    const [mode, setMode] = useState<GenerationMode>('fill');
    const template = config.templates[config.templateIndex];
    const available = [...new Set([...categories, ...foods.map(food => food.category)])];
    const valid = Boolean(template.name.trim()) && isConditionList(config.conditions);

    function updateTemplate(updated: Template) {
        setConfig({ ...config, templates: config.templates.map((item, index) => index === config.templateIndex ? updated : item) });
    }

    return (
        <Dialog title="식단 생성" className="planner-settings" onClose={onClose}>
            <div className="planner-settings-row">
                <label>시작 날짜 <input type="date" value={config.startDate}
                    onChange={event => { if (event.target.value) setConfig({ ...config, startDate: event.target.value }); }} /></label>
                <label>종료 날짜 <input type="date" value={config.endDate ?? ''}
                    onChange={event => setConfig({ ...config, endDate: event.target.value || null })} /></label>
            </div>
            <div className="planner-settings-row">
                <label>저장할 템플릿 <select value={config.templateIndex}
                    onChange={event => setConfig({ ...config, templateIndex: Number(event.target.value) })}>
                    {config.templates.map((item, index) => <option key={index} value={index}>{item.name}</option>)}
                </select></label>
                <IconButton label="템플릿 복제" onClick={() => setConfig({
                    ...config, templateIndex: config.templates.length,
                    templates: [...config.templates, { ...template, name: `템플릿 ${config.templates.length + 1}` }]
                })}><Copy aria-hidden="true" /></IconButton>
            </div>
            <TemplateEditor template={template} foods={foods} onChange={updateTemplate} />
            <ConditionEditor conditions={config.conditions} ingredients={ingredients} categories={available}
                onChange={conditions => setConfig({ ...config, conditions })} />
            <label>생성 방식 <select value={mode} onChange={event => setMode(event.target.value as GenerationMode)}>
                <option value="fill">빈 슬롯 채우기</option>
                <option value="regenerate">잠금이 없는 날짜 재생성</option>
            </select></label>
            {error && <p role="alert">{error}</p>}
            <div className="modal-actions">
                <button className="secondary-btn" onClick={onClose}>취소</button>
                <button className="secondary-btn" disabled={!valid} onClick={() => onSave(clean(config))}>설정 저장</button>
                <button className="primary-btn" disabled={!valid} onClick={() => onGenerate(clean(config), mode)}>식단 생성</button>
            </div>
        </Dialog>
    );
}

function clean(config: AutoConfigs): AutoConfigs {
    return { ...config, conditions: config.conditions.map(condition => condition.type === 'spacing'
        ? { ...condition, ingredient: condition.ingredient.trim() } : condition) };
}

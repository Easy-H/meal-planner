import { Copy, Plus, Trash2 } from 'lucide-react';
import IconButton from '../../../common/components/IconButton';
import Dialog from '../../../common/components/Dialog';
import { useState } from 'react';
import { categories } from '../api/template';
import type { AutoConfigs, Food, GenerationMode, Template } from '../api/types';
import { PreferenceEditor } from './PreferenceEditor';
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
    const valid = Boolean(template.name.trim()) && config.rules.every(rule => rule.ingredient.trim());

    function updateTemplate(updated: Template) {
        setConfig({ ...config, templates: config.templates.map((item, index) => index === config.templateIndex ? updated : item) });
    }

    return (
        <Dialog title="식단 생성 설정" className="planner-settings" onClose={onClose}>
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
            <fieldset>
                <legend>필수 조건</legend>
                <label>기간 총예산 (원) <input type="number" min={0} value={config.budget}
                    onChange={event => setConfig({ ...config, budget: Math.max(0, Number(event.target.value)) })} /></label>
                <p>날짜 잠금은 캘린더에서 설정합니다.</p>
                <p>재료 간격은 편성 슬롯으로 셉니다. 빈 슬롯은 세고 0끼인 날짜는 건너뜁니다.</p>
                <datalist id="planner-ingredients">
                    {ingredients.map(name => <option key={name} value={name} />)}
                </datalist>
                <div className="section-header">
                    <h3>재료 간격 규칙</h3>
                    <IconButton label="재료 간격 규칙 추가" onClick={() => setConfig({
                        ...config, rules: [...config.rules, { ingredient: '', category: '메인반찬', interval: 1 }]
                    })}><Plus aria-hidden="true" /></IconButton>
                </div>
                {config.rules.map((rule, index) => {
                    const update = (patch: Partial<typeof rule>) => setConfig({
                        ...config, rules: config.rules.map((item, i) => i === index ? { ...item, ...patch } : item)
                    });
                    const ingredientError = !rule.ingredient.trim();
                    const errorId = `planner-rule-${index}-error`;
                    return (
                        <div key={index} className="planner-settings-row">
                            <label>연속 금지 재료 <input required list="planner-ingredients" value={rule.ingredient}
                                aria-invalid={ingredientError} aria-describedby={ingredientError ? errorId : undefined}
                                onChange={event => update({ ingredient: event.target.value })} /></label>
                            {ingredientError && <p id={errorId} className="field-error">재료명을 입력해 주세요.</p>}
                            <label>적용 카테고리 <select value={rule.category}
                                onChange={event => update({ category: event.target.value })}>
                                <option value="">전체 카테고리</option>
                                {[...new Set([...available, rule.category].filter(Boolean))].map(category =>
                                    <option key={category}>{category}</option>)}
                            </select></label>
                            <label>금지 간격 (끼니) <input type="number" min={1} value={rule.interval}
                                onChange={event => update({ interval: Math.max(1, Math.trunc(Number(event.target.value))) })} /></label>
                            <IconButton label={`${index + 1}번 재료 간격 규칙 삭제`} onClick={() => setConfig({
                                ...config, rules: config.rules.filter((_, i) => i !== index)
                            })}><Trash2 aria-hidden="true" /></IconButton>
                        </div>
                    );
                })}
            </fieldset>
            <PreferenceEditor config={config} onChange={setConfig} />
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
    return { ...config, rules: config.rules.map(rule => ({ ...rule, ingredient: rule.ingredient.trim() })) };
}

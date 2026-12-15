import { useState } from 'react';
import { Copy } from 'lucide-react';
import Dialog from '../../../../common/components/Dialog';
import IconButton from '../../../../common/components/IconButton';
import type { Food, GeneratorSettings, Template } from '../../domain/types';
import { TemplateEditor } from './TemplateEditor';

type TemplateSettings = Pick<GeneratorSettings, 'templates' | 'templateIndex'>;

interface Props {
    initialSettings: TemplateSettings;
    foods: Food[];
    onApply: (settings: TemplateSettings) => void;
    onClose: () => void;
}

export function TemplateManagementModal({ initialSettings, foods, onApply, onClose }: Props) {
    const [templates, setTemplates] = useState(initialSettings.templates);
    const [templateIndex, setTemplateIndex] = useState(initialSettings.templateIndex);
    const template = templates[templateIndex];

    function updateTemplate(updated: Template) {
        setTemplates(current => current.map((item, index) => index === templateIndex ? updated : item));
    }

    function duplicateTemplate() {
        setTemplates([...templates, { ...template, name: `템플릿 ${templates.length + 1}` }]);
        setTemplateIndex(templates.length);
    }

    return (
        <Dialog title="끼니 템플릿 관리" className="planner-settings" onClose={onClose}>
            <div className="planner-settings-row">
                <label>편집할 템플릿 <select value={templateIndex} onChange={event => setTemplateIndex(Number(event.target.value))}>
                    {templates.map((item, index) => <option key={index} value={index}>{item.name || `템플릿 ${index + 1}`}</option>)}
                </select></label>
                <IconButton label="템플릿 복제" onClick={duplicateTemplate}><Copy aria-hidden="true" /></IconButton>
            </div>
            <TemplateEditor key={templateIndex} template={template} foods={foods} onChange={updateTemplate} />
            <div className="modal-actions">
                <button type="button" className="primary-btn"
                    disabled={templates.some(item => !item.name.trim())}
                    onClick={() => onApply({ templates, templateIndex })}>적용</button>
            </div>
        </Dialog>
    );
}

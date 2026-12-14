import type { AutoConfigs, Preference } from '../api/types';

const labels: Record<Preference, string> = {
    protein: '하루 단백질 목표',
    repetition: '메뉴 중복 줄이기'
};

export function PreferenceEditor({ config, onChange }: {
    config: AutoConfigs;
    onChange: (config: AutoConfigs) => void;
}) {
    return (
        <fieldset>
            <legend>선호 조건과 우선순위</legend>
            <label>하루 단백질 목표 (g)
                <input type="number" min={0} step="any" value={config.proteinTarget}
                    onChange={event => onChange({ ...config, proteinTarget: Math.max(0, Number(event.target.value)) })} />
            </label>
            <p>목표를 0g으로 설정하면 단백질 목표를 끕니다.</p>
            <label><input type="checkbox" checked={config.avoidRepetition}
                onChange={event => onChange({ ...config, avoidRepetition: event.target.checked })} /> 메뉴 중복 줄이기 사용</label>
            <label>먼저 적용할 선호 조건
                <select value={config.priorities[0]} onChange={event => {
                    const first = event.target.value as Preference;
                    onChange({ ...config, priorities: [first, ...config.priorities.filter(item => item !== first)] });
                }}>
                    {Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
            </label>
        </fieldset>
    );
}

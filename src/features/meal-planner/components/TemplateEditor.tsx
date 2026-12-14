import { useId } from 'react';
import type { Food, MenuSlot, Template } from '../api/types';
import { categories, maxSlots, menuSlots } from '../api/template';

const weekdays = ['일', '월', '화', '수', '목', '금', '토'];

export function TemplateEditor({ template, foods, onChange }: {
    template: Template;
    foods: Food[];
    onChange: (template: Template) => void;
}) {
    const nameErrorId = useId();
    const invalidName = !template.name.trim();
    const available = [...new Set([...categories, ...foods.map(food => food.category)])];
    const count = Math.max(template.mealsPerDay, ...Object.values(template.schedule));
    const updateMenu = (index: number, menu: MenuSlot[]) => {
        const menus = Array.from({ length: Math.max(index + 1, template.menus.length) },
            (_, meal) => meal === index ? menu : menuSlots(template, meal));
        onChange({ ...template, menus });
    };

    return (
        <fieldset>
            <legend>끼니 템플릿</legend>
            <label>템플릿 이름 <input required value={template.name} aria-invalid={invalidName}
                aria-describedby={invalidName ? nameErrorId : undefined}
                onChange={event => onChange({ ...template, name: event.target.value })} /></label>
            {invalidName && <p className="field-error" id={nameErrorId}>템플릿 이름을 입력해 주세요.</p>}
            <label>기본 끼니 수 <input type="number" min={0} max={maxSlots} value={template.mealsPerDay}
                onChange={event => onChange({ ...template, mealsPerDay: bounded(event.target.value, 0) })} /></label>
            <div className="planner-settings-week">
                {weekdays.map((day, index) => (
                    <label key={day}>{day}
                        <input aria-label={day + '요일 끼니 수'} type="number" min={0} max={maxSlots}
                            placeholder="기본" value={template.schedule[index] ?? ''}
                            onChange={event => {
                                const schedule = { ...template.schedule };
                                if (event.target.value === '') delete schedule[index];
                                else schedule[index] = bounded(event.target.value, 0);
                                onChange({ ...template, schedule });
                            }} />
                    </label>
                ))}
            </div>
            <p>요일별 칸을 비우면 기본 끼니 수를 사용합니다.</p>
            {Array.from({ length: count }, (_, index) => {
                const menu = menuSlots(template, index);
                return (
                    <details key={index} open={count === 1}>
                        <summary>{index + 1}번째 끼니 · 메뉴 {menu.length}개</summary>
                        <label>메뉴 수 <input type="number" min={1} max={maxSlots} value={menu.length}
                            onChange={event => updateMenu(index, Array.from(
                                { length: bounded(event.target.value, 1) },
                                (_, position) => menu[position] ?? { category: available[0] }
                            ))} /></label>
                        {menu.map((slot, position) => (
                            <div className="planner-settings-row" key={position}>
                                <label>{position + 1}번 메뉴 카테고리
                                    <select value={slot.category} onChange={event =>
                                        updateMenu(index, menu.map((item, i) => i === position ? { ...item, category: event.target.value } : item))}>
                                        {[...new Set([...available, slot.category])].map(category =>
                                            <option key={category}>{category}</option>)}
                                    </select>
                                </label>
                                <label>고정 레시피
                                    <select value={slot.recipeId ?? ''} onChange={event =>
                                        updateMenu(index, menu.map((item, i) => i === position
                                            ? { ...item, recipeId: event.target.value || undefined } : item))}>
                                        <option value="">카테고리에서 선택</option>
                                        {slot.recipeId && !foods.some(food => String(food.id) === slot.recipeId) &&
                                            <option value={slot.recipeId}>삭제된 레시피</option>}
                                        {foods.filter(food => food.id !== undefined).map(food =>
                                            <option key={food.id} value={String(food.id)}>{food.name}</option>)}
                                    </select>
                                </label>
                            </div>
                        ))}
                    </details>
                );
            })}
        </fieldset>
    );
}

function bounded(value: string, min: number) {
    return Math.max(min, Math.min(maxSlots, Math.trunc(Number(value))));
}

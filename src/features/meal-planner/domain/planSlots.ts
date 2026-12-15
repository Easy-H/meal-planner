import { mealCount } from './template';
import type { Meal, Template } from './types';

export const customSlotCount = Symbol('customSlotCount');

export type PlanSlots = (Meal | null)[] & { [customSlotCount]?: true };

export function withCustomSlotCount(slots: PlanSlots): PlanSlots {
    return Object.defineProperty(slots, customSlotCount, { value: true });
}

export function preserveSlotCount(previous: PlanSlots | undefined, slots: PlanSlots) {
    return previous?.[customSlotCount] ? withCustomSlotCount(slots) : slots;
}

export function editableSlotCount(slots: PlanSlots | undefined, template: Template, date: string) {
    if (slots?.[customSlotCount]) return slots.length;
    return Math.max(mealCount(template, date), (slots?.findLastIndex(Boolean) ?? -1) + 1);
}

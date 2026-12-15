import { customSlotCount, withCustomSlotCount } from './planSlots';
import type { Plan } from './types';

export function preparePlanClear(plan: Plan, lockedDates: string[], range?: { start: string; end: string }) {
    const next = { ...plan };
    const locked = new Set(lockedDates);
    let days = 0;
    let meals = 0;
    for (const [date, slots] of Object.entries(plan)) {
        if (locked.has(date) || (range && (date < range.start || date > range.end))) continue;
        const filled = slots.filter(Boolean).length;
        if (!filled) continue;
        if (slots[customSlotCount]) next[date] = withCustomSlotCount(slots.map(() => null));
        else delete next[date];
        days++;
        meals += filled;
    }
    return { next, days, meals };
}

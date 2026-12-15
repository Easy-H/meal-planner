import { matchesRecipe } from './template';
import type { Food, MenuSlot } from './types';

export function compareScores(left: number[], right: number[]) {
    for (const [index, value] of left.entries()) {
        if (value !== right[index]) return value - right[index];
    }
    return 0;
}

export function candidatePools(slots: MenuSlot[], foods: Food[], score: (food: Food) => number[]) {
    return slots.map(slot => foods.filter(food => slot.recipeId === undefined
        ? food.category === slot.category : matchesRecipe(food, slot.recipeId))
        .map((food, index) => ({ food, index, score: score(food) }))
        .sort((a, b) => compareScores(a.score, b.score) || a.index - b.index)
        .map(entry => entry.food));
}

export function* mealCandidates(pools: Food[][]): Generator<Food[]> {
    if (pools.length === 0 || pools.some(pool => pool.length === 0)) return;

    // Try matching styles first, then allow mixed styles through the same checks.
    const styleOf = (food: Food) => food.style?.length ? food.style : ['기타'];
    const styles = [...new Set(pools[0].flatMap(styleOf))];
    const seen = new Set<string>();
    for (const style of [...styles, null]) {
        const indices = pools.map(pool => pool.map((_, index) => index)
            .filter(index => style === null || styleOf(pool[index]).includes(style)));
        if (indices.some(pool => pool.length === 0)) continue;

        const cursor = indices.map(() => 0);
        while (true) {
            const selection = cursor.map((index, slot) => indices[slot][index]);
            const key = selection.join(',');
            if (!seen.has(key)) {
                seen.add(key);
                yield selection.map((index, slot) => pools[slot][index]);
            }

            let slot = cursor.length - 1;
            while (slot >= 0 && ++cursor[slot] === indices[slot].length) {
                cursor[slot] = 0;
                slot--;
            }
            if (slot < 0) break;
        }
    }
}

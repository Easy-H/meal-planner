import { isRecord, localData, nonnegative } from '../../../common/api/localData';
import type { Ingredient, IngredientPrices } from '../../../common/models/ingredient';

const prices = localData('mp_prices', (value): value is IngredientPrices =>
    isRecord(value) && Object.values(value).every(entry => nonnegative(entry) ||
        (isRecord(entry) && nonnegative(entry.purchasePrice) &&
            nonnegative(entry.purchaseWeight) && entry.purchaseWeight > 0 &&
            [entry.carbs, entry.protein, entry.fat].every(value => value === undefined || nonnegative(value)))));

export const priceService = {
    getPrices: () => prices.read({ 쌀: 300 }),
    savePrices: prices.write
};

export const priceSaveError = '식재료 사전을 저장하지 못했습니다. 다시 시도해 주세요.';

export function withIngredient(prices: IngredientPrices, originalName: string | undefined, ingredient: Ingredient) {
    const { name, ...details } = ingredient;
    const next = { ...prices, [name]: details };
    if (originalName && originalName !== name) delete next[originalName];
    return next;
}

export function samePrices(draft: IngredientPrices, saved: IngredientPrices) {
    const names = Object.keys(draft);
    return names.length === Object.keys(saved).length && names.every(name => {
        if (!Object.hasOwn(saved, name)) return false;
        const fields = (entry: IngredientPrices[string]) => typeof entry === 'number'
            ? [entry, 100, undefined, undefined, undefined]
            : [entry.purchasePrice, entry.purchaseWeight, entry.carbs, entry.protein, entry.fat];
        const previous = fields(saved[name]);
        return fields(draft[name]).every((value, index) => value === previous[index]);
    });
}

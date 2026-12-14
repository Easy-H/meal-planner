import { isRecord, localData, nonnegative } from '../../../common/api/localData';
import type { IngredientPrices } from './types';

const prices = localData('mp_prices', (value): value is IngredientPrices =>
    isRecord(value) && Object.values(value).every(entry => nonnegative(entry) ||
        (isRecord(entry) && nonnegative(entry.purchasePrice) &&
            nonnegative(entry.purchaseWeight) && entry.purchaseWeight > 0 &&
            [entry.carbs, entry.protein, entry.fat].every(value => value === undefined || nonnegative(value)))));

export const priceService = {
    getPrices: () => prices.read({ 쌀: 300 }),
    savePrices: prices.write
};

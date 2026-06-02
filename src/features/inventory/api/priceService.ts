import { IngredientPrices } from './types';

const PRICE_KEY = 'mp_prices';

export const priceService = {
    getPrices: (): IngredientPrices => {
        const data = localStorage.getItem(PRICE_KEY);
        if (data) {
            try {
                return JSON.parse(data);
            } catch (e) {
                console.error('Failed to parse prices from localStorage', e);
            }
        }
        // 기본값 반환
        return { "쌀": 300 };
    },
    savePrices: (prices: IngredientPrices): void => {
        localStorage.setItem(PRICE_KEY, JSON.stringify(prices));
    }
};
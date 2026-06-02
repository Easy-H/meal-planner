const SETTING_KEY = 'mp_app_settings';
const PRICE_KEY = 'mp_ingredient_prices';

export interface AppSettings {
    categories: string;
    schedule: Record<number, number>;
}

export type IngredientPrices = Record<string, number>;

export const settingService = {
    getSettings: (): AppSettings => {
        const data = localStorage.getItem(SETTING_KEY);
        if (data) {
            try {
                return JSON.parse(data);
            } catch (e) {
                console.error('Failed to parse settings', e);
            }
        }
        return {
            categories: "주식, 국, 메인반찬, 밑반찬",
            schedule: { 0: 0, 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2 }
        };
    },
    saveSettings: (settings: AppSettings): void => {
        localStorage.setItem(SETTING_KEY, JSON.stringify(settings));
    },
    getPrices: (): IngredientPrices => {
        const data = localStorage.getItem(PRICE_KEY);
        if (data) {
            try {
                return JSON.parse(data);
            } catch (e) {
                console.error('Failed to parse prices', e);
            }
        }
        return { "쌀": 300, "돼지고기": 2000, "김치": 800, "된장": 500 };
    }
};
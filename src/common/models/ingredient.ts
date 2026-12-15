export interface IngredientDetail {
    purchasePrice: number;
    purchaseWeight: number;
    carbs?: number;
    protein?: number;
    fat?: number;
}

export interface Ingredient extends IngredientDetail {
    name: string;
}

export type IngredientPrices = Record<string, number | IngredientDetail>;

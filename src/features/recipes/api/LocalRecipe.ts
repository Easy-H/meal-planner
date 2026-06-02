import { Food } from './types';

/**
 * 로컬 스토리지에 저장되는 레시피 데이터 타입입니다.
 * 플래너의 Food 타입을 기반으로 하며, 고유 식별자(id)를 포함합니다.
 */
export interface Recipe extends Food {
    id: string | number;
}

const RECIPE_KEY = 'mp_recipes_data';

const LocalRecipe = {
    getRecipes: (): Recipe[] => {
        const data = localStorage.getItem(RECIPE_KEY);
        return data ? JSON.parse(data) : [];
    },
    saveRecipes: (recipes: Recipe[]): void => {
        localStorage.setItem(RECIPE_KEY, JSON.stringify(recipes));
    },
    /**
     * 초기 샘플 데이터나 외부 데이터 보정용 함수입니다.
     * 필수 필드가 누락되지 않도록 보장합니다.
     */
    validateRecipe: (recipe: any): Recipe => ({
        ...recipe,
        id: recipe.id || Date.now() + Math.random(),
        style: Array.isArray(recipe.style) ? recipe.style : [recipe.style || "기타"],
        ingredients: recipe.ingredients || {}
    })
};

export { LocalRecipe };
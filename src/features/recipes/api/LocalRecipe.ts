import { isFood } from '../../../common/models/food';
import type { Food } from '../../../common/models/food';
import { localData } from '../../../common/api/localData';

/**
 * 로컬 스토리지에 저장되는 레시피 데이터 타입입니다.
 * 플래너의 Food 타입을 기반으로 하며, 고유 식별자(id)를 포함합니다.
 */
export interface Recipe extends Food {
    id: string | number;
}

const recipeData = localData('mp_recipes_data', (value): value is Recipe[] =>
    Array.isArray(value) && value.every(recipe => isFood(recipe) &&
        (typeof recipe.id === 'string' || typeof recipe.id === 'number')));

const LocalRecipe = {
    getRecipes: (): Recipe[] => {
        return recipeData.read([]);
    },
    saveRecipes: (recipes: Recipe[]): void => {
        recipeData.write(recipes);
    },
    /**
     * 초기 샘플 데이터나 외부 데이터 보정용 함수입니다.
     * 필수 필드가 누락되지 않도록 보장합니다.
     */
    validateRecipe: (recipe: Omit<Food, 'style' | 'ingredients'> & { style?: string | string[]; ingredients?: Food['ingredients'] }): Recipe => ({
        ...recipe,
        id: recipe.id || Date.now() + Math.random(),
        style: Array.isArray(recipe.style) ? recipe.style : [recipe.style || "기타"],
        ingredients: recipe.ingredients || {}
    })
};

export { LocalRecipe };
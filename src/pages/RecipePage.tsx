import { useState } from 'react';
import { LocalRecipe as recipeService, type Recipe } from '../features/recipes/api/LocalRecipe';
import RecipeManager from '../features/recipes/components/RecipeManager';
import RecipeFormModal from '../features/recipes/components/RecipeFormModal';
import type { Food } from '../features/recipes/api/types';

function RecipePage() {
    const [foods, setFoods] = useState(recipeService.getRecipes);
    const [editor, setEditor] = useState<{ recipe?: Recipe; initialName?: string } | null>(null);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');

    function handleSave(data: Food) {
        if (!editor) return;
        const updated = editor.recipe
            ? foods.map(food => food.id === editor.recipe?.id ? { ...data, id: food.id } : food)
            : [...foods, { ...data, id: crypto.randomUUID() }];
        recipeService.saveRecipes(updated);
        setFoods(updated);
        setEditor(null);
        setError('');
        setNotice('레시피를 저장했습니다.');
    }

    function handleDelete(recipe: Recipe) {
        if (!window.confirm(`‘${recipe.name}’ 레시피를 삭제하시겠습니까?`)) return;
        setNotice('');
        try {
            const updated = foods.filter(food => food.id !== recipe.id);
            recipeService.saveRecipes(updated);
            setFoods(updated);
            setError('');
            setNotice('레시피를 삭제했습니다.');
            document.querySelector<HTMLElement>('[data-dialog-return]')?.focus();
        } catch {
            setError('레시피를 삭제하지 못했습니다. 다시 시도해 주세요.');
        }
    }

    return (
        <div className="page-container">
            <RecipeManager foods={foods} notice={notice} error={error} onEdit={recipe => setEditor({ recipe })}
                onDelete={handleDelete} onAdd={initialName => setEditor({ initialName })} />
            {editor && <RecipeFormModal {...editor} onSave={handleSave} onClose={() => setEditor(null)} />}
        </div>
    );
}

export default RecipePage;

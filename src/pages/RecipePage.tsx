import React, { useState, useEffect } from 'react';
import { LocalRecipe as recipeService, Recipe } from '../features/recipes/api/LocalRecipe';
import RecipeManager from '../features/recipes/components/RecipeManager';
import RecipeFormModal from '../features/recipes/components/RecipeFormModal';
import { Food } from '../features/recipes/api/types';

function RecipePage() {
    const [foods, setFoods] = useState<Recipe[]>([]);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
    const [initialName, setInitialName] = useState<string | undefined>(undefined);

    useEffect(() => {
        setFoods(recipeService.getRecipes());
    }, []);

    const handleSave = (recipeData: Food) => {
        let updatedFoods: Recipe[];
        if (editingRecipe) {
            // 수정 모드
            updatedFoods = foods.map(f => f.id === editingRecipe.id ? { ...recipeData, id: f.id } as Recipe : f);
        } else {
            // 신규 등록 모드
            updatedFoods = [...foods, { ...recipeData, id: Date.now() } as Recipe];
        }
        setFoods(updatedFoods);
        recipeService.saveRecipes(updatedFoods);
        closeModal();
    };
    
    const handleDelete = (id: string | number) => {
        const updated = foods.filter(f => f.id !== id);
        setFoods(updated);
        recipeService.saveRecipes(updated);
    };

    const openEditModal = (recipe: Recipe) => {
        setEditingRecipe(recipe);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingRecipe(null);
        setInitialName(undefined);
    };

    return (
        <div className="page-container">

            <RecipeManager 
                foods={foods} 
                onEdit={openEditModal} 
                onDelete={handleDelete} 
                onAdd={(name)=> {
                        setInitialName(name);
                        setIsModalOpen(true);
                    }}
            />

            {isModalOpen && (
                <RecipeFormModal 
                    recipe={editingRecipe} 
                    initialName={initialName}
                    onSave={handleSave} 
                    onClose={closeModal} 
                />
            )}
        </div>
    );
}

export default RecipePage;
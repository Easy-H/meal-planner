import { localDate } from './dates';
import type { Food, Meal, Template } from './types';

export const categories = ['주식', '국', '메인반찬', '밑반찬'];
export const maxSlots = 12;

export function mealCount(template: Template, date: string) {
    return template.schedule[localDate(date).getDay()] ?? template.mealsPerDay;
}

export function menuSlots(template: Template, index: number) {
    return template.menus[index] ?? categories.map(category => ({ category }));
}

export function matchesRecipe(food: Food, id: string) {
    return food.id !== undefined && String(food.id) === id;
}

export function matchesFixedMenus(meal: Meal | null, template: Template, index: number) {
    return menuSlots(template, index).every((slot, position) =>
        slot.recipeId === undefined || Boolean(meal?.items[position] && matchesRecipe(meal.items[position], slot.recipeId)));
}

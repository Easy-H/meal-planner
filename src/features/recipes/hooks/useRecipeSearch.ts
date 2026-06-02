import { useMemo } from 'react';
import * as Hangul from 'hangul-js';
import { Recipe } from '../api/LocalRecipe';

/**
 * 검색어가 대상 문자열에 포함되는지 확인합니다. (초성 검색 지원)
 */
function isInclude(searchKeyword: string, v: string): boolean {
    if (Hangul.search(v, searchKeyword) !== -1) return true;

    const isChoseongQuery =
        searchKeyword.split('').every(
            char => Hangul.isConsonant(char)
                && !Hangul.isVowel(char));

    if (isChoseongQuery) {
        // 대상 문자열에서 초성만 추출 (예: '클린' -> 'ㅋㄹ')
        const choseongName = Hangul.disassemble(v, true).map(group => group[0]).join('');
        if (choseongName.includes(searchKeyword)) return true;
    }

    return false;
}

export function useRecipeSearch(targets: Recipe[], keyword: string): { searchResult: Recipe[] } {
    const searchResult = useMemo(() => {
        const searchKeyword = keyword.toLowerCase().trim();
        if (!searchKeyword) return targets;

        const funcs: ((item: Recipe) => string)[] = [
            (item) => item.name.toLowerCase(),
            (item) => item.category.toLowerCase()
        ];

        return targets.filter(item => {
            // 1. 이름 및 카테고리 검색
            for (let i = 0; i < funcs.length; i++) {
                const v = funcs[i](item);
                if (isInclude(searchKeyword, v)) return true;
            }

            // 2. 포함된 재료 명칭 검색
            const hasMatchingIngredient = Object.keys(item.ingredients || {}).some((ing) => {
                return isInclude(searchKeyword, ing.toLowerCase());
            });

            return hasMatchingIngredient;
        });
    }, [targets, keyword]);

    return { searchResult };
}
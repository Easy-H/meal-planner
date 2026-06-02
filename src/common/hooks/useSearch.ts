import { useMemo } from 'react';
import * as Hangul from 'hangul-js';

/**
 * 대상을 키워드로 검색하고 초성 검색을 지원하는 훅입니다.
 * @param targets 검색 대상 배열
 * @param keyword 검색어
 * @param funcs 각 아이템에서 검색할 문자열을 추출하는 함수들의 배열
 */
export function useSearch<T>(
    targets: T[],
    keyword: string,
    funcs: ((item: T) => string)[]
): { searchResult: T[] } {
    const searchResult = useMemo(() => {
        const searchKeyword = keyword.toLowerCase().trim();
        if (!searchKeyword) return targets;

        // 검색어가 초성으로만 구성되어 있는지 확인 (예: 'ㅋㄹ')
        const isChoseongQuery = searchKeyword.split('').every(
            char => Hangul.isConsonant(char) && !Hangul.isVowel(char)
        );

        return targets.filter(item => {
            return funcs.some(func => {
                const targetValue = func(item);
                
                // 1. 일반 검색 (자음/모음이 합쳐진 형태 포함)
                if (Hangul.search(targetValue, searchKeyword) !== -1) return true;

                // 2. 초성 검색 (검색어가 초성일 경우에만 실행)
                if (isChoseongQuery) {
                    const choseongName = Hangul.disassemble(targetValue, true).map(group => group[0]).join('');
                    if (choseongName.includes(searchKeyword)) return true;
                }
                return false;
            });
        });
    }, [targets, keyword, funcs]);

    return { searchResult };
}
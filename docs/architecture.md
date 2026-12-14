# 아키텍처와 데이터 저장

## 코드 구조

React 19와 Vite를 사용하는 웹 앱입니다. 진입점은 JSX로 작성되어 있고 주요 화면과 기능 모듈은 TypeScript 및 TSX로 작성되어 있습니다. Vite는 공통 UI가 사용하는 `react-native` 모듈을 웹용 `react-native-web`으로 연결합니다.

| 위치 | 역할 |
| --- | --- |
| [src/main.jsx](../src/main.jsx), [src/App.jsx](../src/App.jsx) | React 앱 마운트, 해시 라우팅, 하단 메뉴 |
| [src/pages](../src/pages) | 레시피 관리, 식재료 사전, 식단 생성, 분석 화면 |
| [src/features/recipes](../src/features/recipes) | 레시피 데이터 모델, 저장, 편집, 검색 |
| [src/features/inventory](../src/features/inventory) | 식재료 데이터 모델, 단가 저장, 편집 폼 |
| [src/features/meal-planner](../src/features/meal-planner) | 식단 상태, 생성 엔진과 제약 조건, 캘린더, Excel 출력 |
| [src/common](../src/common) | 공통 UI, 테이블, 검색 훅, 설정 관련 코드 |

## 브라우저 저장소

현재 화면에서 사용하는 데이터는 브라우저의 `localStorage`에 JSON으로 저장됩니다. 데이터는 브라우저 프로필과 출처(스킴, 호스트, 포트)에 귀속되므로 개발 서버와 배포 사이트는 각각 별도의 데이터를 사용합니다. 사이트 데이터를 지우면 저장된 레시피와 식단도 삭제됩니다.

| 키 | 데이터 | 읽기 및 쓰기 위치 |
| --- | --- | --- |
| `mp_recipes_data` | `Recipe[]` | [LocalRecipe](../src/features/recipes/api/LocalRecipe.ts) |
| `mp_prices` | 재료명으로 조회하는 구매 정보와 영양성분 | [priceService](../src/features/inventory/api/priceService.ts) |
| `mp_current_plan` | 날짜별 끼니 배열 | [plannerStorage](../src/features/meal-planner/api/plannerStorage.ts) |
| `mp_auto_configs` | 생성 옵션, 템플릿, 잠금, 선호 조건, 선택 기간 | [plannerStorage](../src/features/meal-planner/api/plannerStorage.ts) |

`mp_app_settings`와 `mp_ingredient_prices`를 참조하는 설정 코드도 남아 있습니다. 주요 화면의 자동 생성 옵션은 `mp_auto_configs`를, 식재료 정보는 `mp_prices`를 사용합니다. [firebase.ts](../src/common/api/firebase.ts)는 현재 빈 파일입니다.

## 데이터 모델

- [식재료](../src/features/inventory/api/types.ts)는 구매가격(원), 구매중량(g), 100g당 탄수화물·단백질·지방(g)을 저장합니다. 기존 숫자형 단가는 100g당 가격으로 해석합니다.
- [레시피](../src/features/recipes/api/LocalRecipe.ts)는 고유 ID와 함께 이름, 카테고리, 스타일, 재료별 사용량(g), 선택적 영양 정보를 갖습니다. 식재료 사전과 레시피는 재료명을 기준으로 연결됩니다.
- [식단](../src/features/meal-planner/api/types.ts)은 `YYYY-MM-DD` 키마다 끼니 배열을 저장합니다. 끼니에는 레시피 항목을 저장합니다. 표시 이름, 재료 집합, 영양 합계와 비용은 복원할 때 다시 계산합니다. 빈 슬롯은 `null`로 나타낼 수 있습니다.

식단에는 레시피 항목이 복사되어 저장되므로 레시피 관리 화면에서 수정해도 기존 식단의 재료 사용량은 그대로입니다. 분석 화면은 저장된 사용량에 현재 식재료 사전의 가격과 영양성분을 적용합니다.

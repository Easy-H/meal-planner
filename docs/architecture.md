# 아키텍처와 데이터 저장

## 코드 구조

React 19와 Vite를 사용하는 웹 앱입니다. 진입점은 JSX로 작성되어 있고 주요 화면과 기능 모듈은 TypeScript 및 TSX로 작성되어 있습니다. Vite는 공통 UI가 사용하는 `react-native` 모듈을 웹용 `react-native-web`으로 연결합니다.

| 위치 | 역할 |
| --- | --- |
| [src/main.jsx](../src/main.jsx), [src/App.jsx](../src/App.jsx) | React 앱 마운트, 해시 라우팅, 하단 메뉴 |
| [src/pages](../src/pages) | 레시피 관리와 식재료 사전 화면 |
| [src/features/recipes](../src/features/recipes) | 레시피 데이터 모델, 저장, 편집, 검색 |
| [src/features/inventory](../src/features/inventory) | 식재료 데이터 모델, 단가 저장, 편집 폼 |
| [src/features/meal-planner](../src/features/meal-planner) | 식단 도메인, 저장·출력 어댑터, 플래너와 분석 화면 |
| [src/common](../src/common) | 공통 UI, 테이블, 검색 훅, 설정 관련 코드 |

## 식단 플래너 계층

| 위치 | 역할 |
| --- | --- |
| [공통 탐색](../src/common/search) | 후보 순회, 백트래킹, 점수 비교, 한도 및 종료 처리 |
| [식단 도메인](../src/features/meal-planner/domain) | 날짜와 끼니, 템플릿, 후보와 조건 평가, 영양·비용 계산, 수동 편집과 날짜 잠금, 생성과 분석 |
| [어댑터](../src/features/meal-planner/adapters) | 식단과 설정의 저장·복원, Excel 파일 출력 |
| [식단 UI](../src/features/meal-planner/ui) | 플래너와 분석 페이지, 화면 상태와 데이터 연결, 식단 전용 컴포넌트 |

앱 라우터가 식단 UI의 페이지를 연다. UI는 도메인과 어댑터를 호출한다. [editPlan.ts](../src/features/meal-planner/domain/editPlan.ts)는 수동 편집과 날짜 잠금 후의 식단 및 설정을 계산한다. 화면 훅은 변경분을 저장하고, 저장 결과에 따라 모달과 피드백을 갱신한다. 어댑터는 도메인 모델을 저장 형식 및 파일 형식에 연결한다.

식단 도메인은 공통 탐색, 검증 함수, [공통 데이터 모델](../src/common/models)을 사용한다. 생성과 수동 저장 함수는 레시피와 식재료 단가를 인자로 받아 저장소나 화면 없이 호출할 수 있다. [ESLint 설정](../eslint.config.js)은 공통 탐색의 기능·화면 참조, 식단 도메인의 저장·화면 참조, 식단 어댑터의 화면 참조를 제한한다.

## 브라우저 저장소

현재 화면에서 사용하는 데이터는 브라우저의 `localStorage`에 JSON으로 저장됩니다. 데이터는 브라우저 프로필과 출처(스킴, 호스트, 포트)에 귀속되므로 개발 서버와 배포 사이트는 각각 별도의 데이터를 사용합니다. 사이트 데이터를 지우면 저장된 레시피와 식단도 삭제됩니다.

| 키 | 데이터 | 읽기 및 쓰기 위치 |
| --- | --- | --- |
| `mp_recipes_data` | `Recipe[]` | [LocalRecipe](../src/features/recipes/api/LocalRecipe.ts) |
| `mp_prices` | 재료명으로 조회하는 구매 정보와 영양성분 | [priceService](../src/features/inventory/api/priceService.ts) |
| `mp_current_plan` | 날짜별 끼니 배열 | [plannerStorage](../src/features/meal-planner/adapters/plannerStorage.ts) |
| `mp_auto_configs` | 생성 옵션, 템플릿, 잠금, 생성 조건 목록, 선택 기간 | [plannerStorage](../src/features/meal-planner/adapters/plannerStorage.ts) |

`mp_app_settings`와 `mp_ingredient_prices`를 참조하는 설정 코드도 남아 있습니다. 주요 화면의 자동 생성 옵션은 `mp_auto_configs`를, 식재료 정보는 `mp_prices`를 사용합니다. [firebase.ts](../src/common/api/firebase.ts)는 현재 빈 파일입니다.

## 데이터 모델

- [식재료](../src/common/models/ingredient.ts)는 구매가격(원), 구매중량(g), 100g당 탄수화물·단백질·지방(g)을 저장합니다. 기존 숫자형 단가는 100g당 가격으로 해석합니다.
- [레시피](../src/common/models/food.ts)는 고유 ID와 함께 이름, 카테고리, 스타일, 재료별 사용량(g), 선택적 영양 정보를 갖습니다. 식재료 사전과 레시피는 재료명을 기준으로 연결됩니다.
- [식단](../src/features/meal-planner/domain/types.ts)은 `YYYY-MM-DD` 키마다 끼니 배열을 저장합니다. 끼니에는 레시피 항목을 저장합니다. 표시 이름, 재료 집합, 영양 합계와 비용은 복원할 때 다시 계산합니다. 빈 슬롯은 `null`로 나타낼 수 있습니다.

식단에는 레시피 항목이 복사되어 저장되므로 레시피 관리 화면에서 수정해도 기존 식단의 재료 사용량은 그대로입니다. 분석 화면은 저장된 사용량에 현재 식재료 사전의 가격과 영양성분을 적용합니다.

## 생성 조건 모델

[conditions.ts](../src/features/meal-planner/domain/conditions.ts)는 조건 유형, 기본값과 검증 기준을 정의합니다. 각 조건은 고유 ID, 유형, 우선순위, 유형에 필요한 입력값을 저장합니다. 배열의 순서가 같은 우선순위의 비교 순서입니다. 저장된 빈 배열은 조건을 모두 삭제한 설정으로 복원합니다.

[plannerStorage.ts](../src/features/meal-planner/adapters/plannerStorage.ts)는 기존 예산과 유효한 재료 간격을 필수 조건으로 복원합니다. 활성 단백질 목표와 메뉴 중복 줄이기는 기존 선호 순서를 유지한 채 보통 우선순위로 복원합니다. 템플릿 도입 이전의 설정도 읽으며, 설정을 저장할 때 새 형식을 기록합니다.

[meal-planner.ts](../src/features/meal-planner/domain/meal-planner.ts)는 전체 생성, 빈 슬롯 채우기, 끼니 추천에 공통 진입점을 제공합니다. [conditionEvaluation.ts](../src/features/meal-planner/domain/conditionEvaluation.ts)는 보존 끼니, 고정 레시피와 후보를 같은 규칙으로 평가합니다. 탐색 중 확정된 필수 위반은 해당 조합을 제외하고, 완성한 조합은 우선순위별 위반량과 기존 후보 순서로 비교합니다.

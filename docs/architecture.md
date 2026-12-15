# 아키텍처와 데이터 저장

## 코드 구조

React 19와 Vite를 사용하는 웹 앱입니다. 진입점은 JSX로 작성되어 있고 주요 화면과 기능 모듈은 TypeScript 및 TSX로 작성되어 있습니다. Vite는 공통 UI가 사용하는 `react-native` 모듈을 웹용 `react-native-web`으로 연결합니다.

| 위치 | 역할 |
| --- | --- |
| [src/main.jsx](../src/main.jsx), [src/App.jsx](../src/App.jsx) | React 앱 마운트, 해시 라우팅, 하단 메뉴 |
| [src/pages](../src/pages) | 레시피 관리와 식재료 사전 화면 |
| [src/features/recipes](../src/features/recipes) | 레시피 저장, 편집, 검색 |
| [src/features/inventory](../src/features/inventory) | 식재료 단가 저장, 편집 폼 |
| [src/features/meal-planner](../src/features/meal-planner) | 식단 도메인, 저장·출력 어댑터, 플래너와 분석 화면 |
| [src/common/models](../src/common/models) | 레시피·식재료 사전·식단에서 공유하는 데이터 모델 |
| [src/common](../src/common) | 공통 UI, 테이블, 검색 훅, 설정 관련 코드 |

## 식단 플래너 계층

| 위치 | 역할 |
| --- | --- |
| [공통 탐색](../src/common/search) | 후보 순회, 백트래킹, 점수 비교, 한도 및 종료 처리 |
| [식단 도메인](../src/features/meal-planner/domain) | 날짜와 끼니, 템플릿, 후보와 조건 평가, 영양·비용 계산, 수동 편집과 날짜 잠금, 생성과 분석 |
| [어댑터](../src/features/meal-planner/adapters) | 식단과 설정의 저장·복원, Excel 파일 출력 |
| [식단 UI](../src/features/meal-planner/ui) | 플래너와 분석 페이지, 화면 상태와 데이터 연결, 식단 전용 컴포넌트 |

[플래너 화면 훅](../src/features/meal-planner/ui/hooks/usePlannerLogic.ts)은 레시피와 식재료 단가를 각 기능의 저장 서비스에서 읽고, 식단과 생성 설정은 식단 저장 어댑터에서 읽습니다. 훅은 화면 상태와 피드백을 관리하고, 도메인 함수에 식단과 설정, 필요한 입력 데이터를 전달합니다. 식단 도메인은 공통 모델과 검증 함수를 사용하며, 생성 시 공통 탐색 엔진을 호출합니다.

[ESLint 설정](../eslint.config.js)은 공통 탐색에서 기능·페이지를, 식단 도메인에서 저장 API·어댑터·화면을, 식단 어댑터에서 화면을 가져오는 import를 제한합니다.

## 식단 편집과 저장 흐름

| 동작 | 도메인 계산과 저장 범위 |
| --- | --- |
| 수동 끼니 저장 | 잠금이 해제된 날짜에서 요일별 슬롯 수와 기존 배열 길이 중 큰 값만큼 슬롯을 준비하고, 선택한 끼니를 교체해 식단을 저장합니다. |
| 끼니 삭제 | 잠금이 해제된 날짜의 선택 슬롯을 `null`로 바꾸고 식단을 저장합니다. |
| 날짜 잠금·해제 | 잠글 때는 요일별 슬롯 수와 마지막으로 채운 슬롯 위치를 기준으로 배열을 정리한 뒤 식단과 잠금 설정을 저장합니다. 해제할 때는 잠금 설정만 저장합니다. |
| 기간 삭제 | 선택 기간의 잠금이 해제된 날짜 중 채운 끼니가 있는 날짜를 계산하고, 확인 후 식단을 저장합니다. |

수동 편집과 잠금은 [editPlan.ts](../src/features/meal-planner/domain/editPlan.ts), 기간 삭제는 [clearPlan.ts](../src/features/meal-planner/domain/clearPlan.ts)가 다음 상태를 계산합니다. 화면 훅은 저장에 성공한 항목의 화면 상태를 갱신합니다. 식단과 설정을 함께 저장할 때는 식단을 먼저 기록하므로, 설정 저장이 실패하면 먼저 기록한 식단이 남고 화면에 오류가 표시됩니다.

## 생성·분석·내보내기

- 플래너는 생성 또는 재생성이 성공하면 식단과 생성 설정을 저장합니다. 단일 끼니 추천은 선택한 슬롯의 후보를 모달에 반환하며, 사용자가 끼니를 저장할 때 식단에 반영됩니다. [화면 훅](../src/features/meal-planner/ui/hooks/usePlannerLogic.ts)
- 분석 화면은 선택한 기간의 저장된 레시피 사용량과 현재 단가를 도메인에 전달해 재료별 필요량, 비용, 영양을 집계합니다. [분석 도메인](../src/features/meal-planner/domain/planAnalysis.ts)
- Excel 어댑터는 선택 기간에 해당하는 식단을 날짜순으로 정렬하고, 날짜와 끼니 이름을 워크북에 기록합니다. [Excel 어댑터](../src/features/meal-planner/adapters/excelExport.ts)

## 브라우저 저장소

현재 화면에서 사용하는 데이터는 브라우저의 `localStorage`에 JSON으로 저장됩니다. 데이터는 브라우저 프로필과 출처(스킴, 호스트, 포트)에 귀속되므로 개발 서버와 배포 사이트는 각각 별도의 데이터를 사용합니다. 사이트 데이터를 지우면 저장된 레시피와 식단도 삭제됩니다.

| 키 | 데이터 | 읽기 및 쓰기 위치 |
| --- | --- | --- |
| `mp_recipes_data` | `Recipe[]` | [LocalRecipe](../src/features/recipes/api/LocalRecipe.ts) |
| `mp_prices` | 재료명으로 조회하는 구매 정보와 영양성분 | [priceService](../src/features/inventory/api/priceService.ts) |
| `mp_current_plan` | 날짜별 레시피 항목 배열과 빈 슬롯 | [plannerStorage](../src/features/meal-planner/adapters/plannerStorage.ts) |
| `mp_auto_configs` | 생성 옵션, 템플릿, 잠금, 생성 조건 목록, 선택 기간 | [plannerStorage](../src/features/meal-planner/adapters/plannerStorage.ts) |

`mp_app_settings`와 `mp_ingredient_prices`를 참조하는 설정 코드도 남아 있습니다. 주요 화면의 자동 생성 옵션은 `mp_auto_configs`를, 식재료 정보는 `mp_prices`를 사용합니다. [firebase.ts](../src/common/api/firebase.ts)는 현재 빈 파일입니다.

## 데이터 모델

- [식재료](../src/common/models/ingredient.ts)는 구매가격(원), 구매중량(g), 100g당 탄수화물·단백질·지방(g)을 저장합니다. 기존 숫자형 단가는 100g당 가격으로 해석합니다.
- [레시피](../src/common/models/food.ts)는 이름, 카테고리, 재료별 사용량(g)과 선택적 ID·스타일·영양 정보를 갖습니다. 레시피 사전에 저장하는 `Recipe`는 ID가 필수입니다. 식재료 사전과 레시피는 재료명을 기준으로 연결됩니다.
- [식단](../src/features/meal-planner/domain/types.ts)은 `YYYY-MM-DD` 키마다 끼니 배열을 저장합니다. 끼니에는 레시피 항목을 저장합니다. 표시 이름, 재료 집합, 영양 합계와 비용은 복원할 때 다시 계산합니다. 빈 슬롯은 `null`로 나타낼 수 있습니다.

식단에는 레시피 항목이 복사되어 저장되므로 레시피 관리 화면에서 수정해도 기존 식단의 재료 사용량은 그대로입니다. 분석 화면은 저장된 사용량에 현재 식재료 사전의 가격과 영양성분을 적용합니다.

## 생성 조건 모델

[conditions.ts](../src/features/meal-planner/domain/conditions.ts)는 조건 유형, 기본값과 검증 기준을 정의합니다. 각 조건은 고유 ID, 유형, 우선순위, 유형에 필요한 입력값을 저장합니다. 배열의 순서가 같은 우선순위의 비교 순서입니다. 저장된 빈 배열은 조건을 모두 삭제한 설정으로 복원합니다.

[plannerStorage.ts](../src/features/meal-planner/adapters/plannerStorage.ts)는 기존 예산과 유효한 재료 간격을 필수 조건으로 복원합니다. 활성 단백질 목표와 메뉴 중복 줄이기는 기존 선호 순서를 유지한 채 보통 우선순위로 복원합니다. 템플릿 도입 이전의 설정도 읽으며, 설정을 저장할 때 새 형식을 기록합니다.

[meal-planner.ts](../src/features/meal-planner/domain/meal-planner.ts)는 전체 생성, 빈 슬롯 채우기, 끼니 추천에 공통 진입점을 제공합니다. [conditionEvaluation.ts](../src/features/meal-planner/domain/conditionEvaluation.ts)는 보존 끼니, 고정 레시피와 후보를 같은 규칙으로 평가합니다. 탐색 중 확정된 필수 위반은 해당 조합을 제외하고, 완성한 조합은 우선순위별 위반량과 기존 후보 순서로 비교합니다.

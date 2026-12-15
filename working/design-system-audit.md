# 디자인 시스템 구현 점검

- [x] 1. 명세와 현재 웹 스타일, 공통 컴포넌트를 대조한다.
- [x] 2. 네 화면의 레이아웃과 인터랙션을 점검한다.
- [x] 3. 확인한 차이와 검증 범위를 코드 근거와 함께 기록한다.

아래 표는 적용 전 점검 결과다. 4~8번 적용 위치와 재검증 결과는 문서 끝에 기록했다.

범위는 현재 웹 UI의 디자인 시스템 준수 여부다. 완료 기준은 일치·부분 일치·불일치 항목과 우선 수정 지점을 재현 가능한 근거로 제시하는 것이다.

## 판정

[디자인 시스템](../docs/design-system.md)의 화면별 주요 동작과 일부 상태 표현은 구현되어 있다. 공통 스타일, 키보드 조작, 반응형 레이아웃의 핵심 기준은 미충족이다.

| 우선순위 | 범위 | 결과와 근거 |
| --- | --- | --- |
| 높음 | 색상과 컨트롤 | 흰 글자와 현재 주요 버튼 배경 `#76A38D`의 대비는 **2.84:1**로 명세의 4.5:1 미만이다. 현재 입력 테두리 `#F1F5F9`와 입력 배경 `#F8FAFC`는 **1.05:1**로 3:1 미만이다. 공통 버튼은 12px로 지정되며 명세의 44px 최소 높이와 공통 포커스 스타일이 없다. [색상과 버튼](../src/App.css#L7) · [입력](../src/App.css#L434) |
| 높음 | 끼니 편집과 대화상자 | 빈 끼니와 채워진 끼니 편집은 클릭 가능한 `div`로 구현되어 일반적인 Tab 이동과 Enter 실행으로 접근할 수 없다. 플래너 대화상자 두 종류에는 역할과 이름이 있으나 네 대화상자에 공통 포커스 이동·가두기·복귀·Esc 닫기 구현이 없다. 식재료와 레시피 폼에는 대화상자 역할과 이름도 없다. [끼니](../src/features/meal-planner/ui/components/MealSlot.tsx#L12) · [끼니 선택](../src/features/meal-planner/ui/components/RecipeSelectorModal.tsx#L30) · [생성 설정](../src/features/meal-planner/ui/components/GeneratorConfigModal.tsx#L30) · [식재료 폼](../src/features/inventory/components/IngredientFormModal.tsx#L32) · [레시피 폼](../src/features/recipes/components/RecipeFormModal.tsx#L85) |
| 높음 | 반응형 탐색과 캘린더 | 4개 메뉴의 아이콘·이름과 활성 링크 의미는 충족한다. 메뉴는 전 폭에서 하단 고정이며 안전 영역 보정과 768px 이상 상단 전환이 없다. 플래너는 전 폭에서 그리드로 시작하며 좁은 달력의 날짜 요약·상세 전환이 없다. 1024px 이하의 `grid-template-columns: 7`은 유효하지 않아 기본 7열 선언을 대체하지 못한다. [탐색](../src/App.jsx#L28) · [하단 메뉴](../src/App.css#L284) · [보기 초기값](../src/features/meal-planner/ui/hooks/usePlannerLogic.ts#L20) · [달력 CSS](../src/App.css#L771) |
| 중간 | 공통 토큰과 제목 | 명세의 CSS 토큰 대신 기존 앱 변수와 인라인 값이 쓰인다. 루트에는 다크 모드 선언이 남아 있고 네 화면의 제목은 `h2` 또는 `h3`다. 앱 본문 최대 너비는 1200px, 공통 카드의 반경과 그림자도 명세와 다르다. [루트 스타일](../src/index.css#L1) · [앱 스타일](../src/App.css#L1) |
| 중간 | 레시피·식재료 목록과 폼 | 레시피 추가와 식재료 저장의 버튼 위계는 일치한다. 레시피 목록은 첫 등록과 검색 결과 없음에 같은 문구를 쓰며, 식재료 목록은 두 상태에 대한 별도 행을 만들지 않는다. 폼 검증은 브라우저 `alert`를 사용해 입력 가까이에 오류를 연결하지 않는다. [레시피 목록](../src/features/recipes/components/RecipeManager.tsx#L98) · [식재료 목록](../src/pages/InventoryPage.tsx#L98) · [레시피 폼](../src/features/recipes/components/RecipeFormModal.tsx#L53) · [식재료 폼](../src/features/inventory/components/IngredientFormModal.tsx#L27) |
| 중간 | 식재료·분석 표 | HTML 표 구조와 자체 가로 스크롤은 적용되어 있다. `scope="col"`, 스크롤 영역 이름과 명시적 포커스, 수치용 `tabular-nums`가 빠져 있다. 양쪽 고정 열은 화면 폭과 관계없이 적용된다. [분석 표](../src/features/meal-planner/ui/pages/AnalysisPage.tsx#L68) · [식재료 표](../src/pages/InventoryPage.tsx#L98) · [표 스타일](../src/App.css#L1026) |
| 중간 | 분석 표시 | 기간 → 지출·영양 요약 → 재료 표 순서와 0원·가격 미등록 구분은 일치한다. 누락 단가가 있을 때 ‘등록 단가 기준’ 안내는 있으나 명세의 명시적인 미등록 안내와 다르다. 영양 막대는 중량 비율을 계산하지만 ‘영양 균형 요약’으로 표시하고, 구간 색과 0 합계 안내가 명세와 다르다. [분석 요약](../src/features/meal-planner/ui/pages/AnalysisPage.tsx#L45) · [막대](../src/features/meal-planner/ui/components/NutrientChart.tsx#L14) · [막대 색상](../src/App.css#L833) |

생성 완료·오류 알림의 라이브 영역, 내보내기 중 버튼 비활성화, 날짜 잠금의 `aria-pressed`는 명세와 일치한다. 잠금 버튼과 별도로 잠긴 상태를 명시하는 아이콘·레이블은 없다. [플래너 작업 버튼](../src/features/meal-planner/ui/pages/PlannerPage.tsx#L37) · [날짜 잠금](../src/features/meal-planner/ui/components/CalendarView.tsx#L55)

## 검증 범위

소스 코드 대조와 명시된 CSS 색상 대비 계산을 완료했다. 프로덕션 빌드는 통과했고 500kB 초과 번들 경고가 있었다. 헤드리스 브라우저에서 렌더링 결과를 확보하지 못해 320·768·1280px 화면, 200% 확대 및 실제 키보드 순서는 미검증이다. 점검 중 앱 소스는 편집하지 않았다.


## 4~6 적용 후 재검증

| 범위 | 수정 위치와 결과 |
| --- | --- |
| 색상·컨트롤·제목 | [토큰](../src/index.css)과 [공통 컨트롤](../src/styles/controls.css)을 적용했다. Chrome에서 주요 버튼 44px, 텍스트 대비 7.16:1, 입력 경계 4.11:1, 포커스 6.87:1과 네 화면의 단일 `h1`을 확인했다. |
| 끼니 편집과 대화상자 | [끼니 슬롯](../src/features/meal-planner/ui/components/MealSlot.tsx)과 [공통 대화상자](../src/common/components/Dialog.tsx)를 적용했다. 네 대화상자의 Tab 순환, Esc 닫기, 배경 비활성화와 저장 후 슬롯 포커스 복귀를 확인했다. |
| 탐색과 달력 | [앱 셸](../src/styles/shell.css)과 [달력](../src/features/meal-planner/ui/components/CalendarView.tsx)을 적용했다. 320·768·1280px, 200% 확대, 767↔768px에서 탐색과 달력 전환을 확인했다. |

## 7~8 적용 후 재검증

| 범위 | 수정 위치와 결과 |
| --- | --- |
| 목록과 폼 피드백 | [레시피 목록](../src/features/recipes/components/RecipeManager.tsx), [레시피 폼](../src/features/recipes/components/RecipeFormModal.tsx), [식재료 목록](../src/pages/InventoryPage.tsx), [식재료 폼](../src/features/inventory/components/IngredientFormModal.tsx)에 적용했다. 첫 등록, 검색 초기화, 오류 연결, 저장 실패 후 재시도를 Chrome에서 확인했다. |
| 표 | [공통 표](../src/common/components/DataTable.tsx)와 [표 스타일](../src/styles/tables.css)에서 머리글, 스크롤 영역 이름·포커스, 숫자 정렬과 고정 열을 적용했다. 320px에서 키보드 가로 스크롤과 좁은 폭의 열 고정 해제를 확인했다. |
| 분석 | [식단 분석](../src/features/meal-planner/ui/pages/AnalysisPage.tsx)과 [영양 막대](../src/features/meal-planner/ui/components/NutrientChart.tsx)에서 등록 가격이 0원인 경우, 가격 미등록, 부분 합계, 영양 합계 0g을 확인했다. |

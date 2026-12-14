# MealPlanner

MealPlanner는 식재료의 구매가격과 영양성분, 레시피별 재료 사용량을 등록하고, 날짜별 식단을 편성하는 웹 앱입니다. 선택한 기간의 예상 지출과 재료 소요량을 확인하고, 저장된 식단을 Excel로 내보낼 수 있습니다.

## 문서

- [아키텍처와 데이터 저장](architecture.md)
- [식단 생성과 분석](meal-planning.md)
- [디자인 시스템](design-system.md)
- [커밋 권한 오류 처리](git-commit-permissions.md)
- [식단 생성 개선 계획](../working/implementation-plan.md)

## 로컬 실행

GitHub Actions와 같은 Node.js 24에서 프로젝트 루트의 명령을 실행합니다. 현재 앱 경로를 실행하는 데 별도 환경 변수나 백엔드 설정은 필요하지 않습니다.

```sh
npm ci
npm run dev
```

터미널에 표시된 개발 서버 주소의 `/meal-planner/` 경로를 엽니다. 앱은 기본 화면을 `#/planner`로 이동시킵니다.

| 화면 | 해시 경로 | 주요 작업 |
| --- | --- | --- |
| 식재료 사전 | `#/inventory` | 재료명, 구매가격, 구매중량, 100g당 영양성분 등록 및 검색 |
| 레시피 관리 | `#/recipes` | 카테고리, 스타일, 식재료별 사용량을 포함한 레시피 등록 및 편집 |
| 식단 생성 | `#/planner` | 기간 선택, 자동 채우기, 끼니 직접 편집, Excel 내보내기 |
| 식단 분석 | `#/analysis` | 기간별 예상 지출, 영양 요약, 재료 소요량 조회 |

처음 사용하는 브라우저에서는 식재료를 등록하고 저장한 뒤 레시피를 추가합니다. 식단 생성 화면에서 기간을 선택하고 자동으로 채우거나 끼니별로 레시피를 선택합니다. 분석 화면에 처음 들어가면 플래너에 저장된 선택 기간이 적용됩니다.

## 빌드와 배포

| 명령 | 동작 |
| --- | --- |
| `npm run lint` | JS, JSX, TS, TSX를 ESLint로 검사합니다. |
| `npm run typecheck` | TypeScript 타입을 검사합니다. |
| `npm test` | 생성, 저장, 영양 계산, Excel 출력 회귀 테스트를 실행합니다. |
| `npm run build` | Vite 프로덕션 빌드를 `dist/`에 생성합니다. |
| `npm run preview` | 빌드 결과를 로컬에서 확인합니다. |

[배포 워크플로](../.github/workflows/deploy.yml)는 `main` 브랜치에 푸시할 때 Node.js 24에서 `npm ci`로 의존성을 설치합니다. 린트, 타입 검사, 서울과 로스앤젤레스 시간대의 회귀 테스트를 통과하면 빌드합니다. 이후 `dist/`를 GitHub Pages 아티팩트로 업로드해 배포합니다. [Vite 설정](../vite.config.js)은 배포 경로를 `/meal-planner/`로 지정하고, [앱 라우터](../src/App.jsx)는 화면 경로를 URL 해시에 담습니다.

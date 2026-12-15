import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['src/common/search/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '(?:^|/)(?:features|pages)(?:/|$)',
          message: '공통 탐색은 기능 모듈과 화면에 의존할 수 없습니다.',
        }],
      }],
    },
  },
  {
    files: ['src/features/meal-planner/domain/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '(?:^|/)(?:adapters|ui|api|inventory|recipes|pages)(?:/|$)',
          message: '식단 도메인은 저장 및 화면 계층에 의존할 수 없습니다.',
        }],
      }],
    },
  },
  {
    files: ['src/features/meal-planner/adapters/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '(?:^|/)(?:ui|pages)(?:/|$)',
          message: '식단 어댑터는 화면 계층에 의존할 수 없습니다.',
        }],
      }],
    },
  },
  {
    files: ['test/**/*.js'],
    languageOptions: { globals: globals.node },
  },
])

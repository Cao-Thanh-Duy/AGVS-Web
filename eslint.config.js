import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['dist', 'node_modules', 'src/types/generated']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              // Feature chỉ import feature khác qua public API (index.ts), không đụng vào ruột
              group: ['@/features/*/*'],
              message: 'Import qua "@/features/<name>" (index.ts), không import file bên trong feature khác.',
            },
            {
              group: ['../../*'],
              message: 'Dùng alias "@/..." thay cho đường dẫn tương đối nhiều cấp.',
            },
          ],
        },
      ],
    },
  },
  {
    // Trong cùng 1 feature: import tương đối (../api) — vẫn cấm chọc vào ruột feature khác
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*/*'],
              message:
                'Import qua "@/features/<name>" (index.ts). Trong cùng feature thì dùng đường dẫn tương đối.',
            },
          ],
        },
      ],
    },
  },
  prettier,
]);

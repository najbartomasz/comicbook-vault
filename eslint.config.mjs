import nx from '@nx/eslint-plugin';
import vitest from '@vitest/eslint-plugin';
import angular from 'angular-eslint';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import playwright from 'eslint-plugin-playwright';
import sonarjs from 'eslint-plugin-sonarjs';
import unicorn from 'eslint-plugin-unicorn';
import tseslint from 'typescript-eslint';
import { boundaryConfig } from './eslint/module-boundaries.mjs';

const codeFiles = ['**/*.{ts,mts,cts,js,mjs,cjs}'];
const scopeToCode = (configs) => configs.map((config) => ({ ...config, files: codeFiles }));

export default [
    { ignores: ['dist', 'tmp', '.nx', '.angular', 'coverage'] },
    ...nx.configs['flat/base'],
    ...nx.configs['flat/typescript'],
    ...scopeToCode([...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked]),
    {
        files: codeFiles,
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
    },
    ...scopeToCode([sonarjs.configs.recommended, unicorn.configs.recommended]),
    ...boundaryConfig,
    ...[...angular.configs.tsRecommended].map((config) => ({ ...config, files: ['apps/web/**/*.ts', 'libs/web/**/*.ts'] })),
    {
        files: ['apps/web/**/*.ts', 'libs/web/**/*.ts'],
        processor: angular.processInlineTemplates,
        rules: {
            '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'cbv', style: 'kebab-case' }],
            '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'cbv', style: 'camelCase' }],
            // Angular components and services are classes that carry only a decorator.
            '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
        },
    },
    {
        files: ['apps/api/**/*.ts', 'libs/api/**/*.ts'],
        languageOptions: {
            parserOptions: {
                emitDecoratorMetadata: true,
                experimentalDecorators: true,
            },
        },
        rules: {
            // Nest reads constructor parameter types at runtime, so a decorated class keeps real imports.
            '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'separate-type-imports' }],
            // Nest modules and providers are classes that carry only a decorator.
            '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
        },
    },
    {
        ...vitest.configs.recommended,
        files: ['**/*.spec.ts'],
        rules: {
            ...vitest.configs.recommended.rules,
            'vitest/no-focused-tests': 'error',
            'vitest/no-disabled-tests': 'error',
            'vitest/valid-expect': 'error',
        },
    },
    {
        ...playwright.configs['flat/recommended'],
        files: ['apps/web-e2e/**/*.ts'],
    },
    ...[...angular.configs.templateRecommended, ...angular.configs.templateAccessibility].map((config) => ({
        ...config,
        files: ['apps/web/**/*.html', 'libs/web/**/*.html'],
    })),
    // Plain JavaScript files are in no tsconfig, so the rules that need types cannot run on them.
    {
        ...tseslint.configs.disableTypeChecked,
        files: ['**/*.{js,mjs,cjs}'],
    },
    eslintConfigPrettier,
];

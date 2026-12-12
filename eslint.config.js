import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import pluginCypress from 'eslint-plugin-cypress';
import eslintConfigPrettier from 'eslint-config-prettier/flat';

export default [
  {
    ignores: ['dist', 'coverage', 'cypress/screenshots', 'cypress/videos', 'public/mockServiceWorker.js'],
  },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    // REGLAS PROPIAS DEL PROYECTO (acuerdos del equipo, más allá de "recommended").
    // Las que se corrigen solas se aplican al guardar (ver .vscode/settings.json)
    // o con `npm run lint:fix`.
    files: ['**/*.{js,jsx,cjs}'],
    rules: {
      // Comentarios con mayúscula inicial (el ejemplo de la guía). Se permiten en
      // minúscula los que empiezan con nombres de herramientas o código, y los
      // comentarios al final de una línea de código.
      'capitalized-comments': [
        'error',
        'always',
        {
          ignorePattern: 'eslint|prettier|istanbul|globals|https?|npm|cy\\.|jest|jsdom|vite|msw|[a-z]+[A-Z(.]',
          ignoreInlineComments: true,
          ignoreConsecutiveComments: true,
        },
      ],
      eqeqeq: ['error', 'always', { null: 'ignore' }], // === siempre; "x == null" cubre null y undefined
      'no-var': 'error',
      'prefer-const': 'error',
      'object-shorthand': ['error', 'always'],
      'prefer-template': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      'no-console': ['warn', { allow: ['warn', 'error'] }], // Nada de console.log olvidados
      'no-param-reassign': 'error',
      curly: ['error', 'multi-line'],
    },
  },
  {
    // Archivos que corren en Node: configuración de las herramientas.
    files: [
      'vite.config.js',
      'jest.config.js',
      'cypress.config.js',
      'tailwind.config.js',
      'postcss.config.js',
      'cypress/cobertura.js',
      'scripts/**/*.js',
    ],
    languageOptions: { globals: globals.node },
    rules: { 'no-console': 'off' }, // Programas de Node: informan por la terminal
  },
  {
    // Pruebas de Jest y su configuración: globals de Jest (describe, it, expect...).
    files: ['src/**/*.test.{js,jsx}', 'jest/**/*.{js,jsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.jest, ...globals.node } },
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // Configuración de Babel y su plugin: CommonJS.
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    // Pruebas E2E de Cypress: globals cy, Cypress, describe, it... y las reglas
    // recomendadas (por ejemplo, prohíbe cy.wait(ms) fijos y pruebas async).
    // Así no hace falta el comentario /* eslint-disable no-undef */ de la guía.
    files: ['cypress/**/*.js'],
    ...pluginCypress.configs.recommended,
  },
  // Al final: desactiva las reglas de estilo que se contradicen con Prettier.
  eslintConfigPrettier,
];

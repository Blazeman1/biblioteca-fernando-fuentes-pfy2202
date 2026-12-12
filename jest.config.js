// Configuración de JEST (pruebas unitarias y de integración de componentes).
/** @type {import('jest').Config} */
export default {
  // Jsdom simula el navegador (document, window). La variante "fixed" usa las
  // clases nativas de Node para fetch, Request, Response y streams, que MSW necesita.
  testEnvironment: 'jest-fixed-jsdom',
  setupFiles: ['<rootDir>/jest/entorno.js'],
  setupFilesAfterEnv: ['<rootDir>/jest/setupTests.js'],
  testTimeout: 15000, // Por prueba (5 s por defecto); ver asyncUtilTimeout en setupTests
  testMatch: ['<rootDir>/src/**/*.test.{js,jsx}'],
  // Babel traduce el código del proyecto y las pocas dependencias que se
  // publican solo como módulos ES (MSW las usa); el resto de node_modules no.
  transform: { '^.+\\.(m?js|jsx)$': 'babel-jest' },
  transformIgnorePatterns: ['/node_modules/(?!(rettime|until-async|@open-draft)/)'],
  moduleNameMapper: {
    '\\.css$': 'identity-obj-proxy', // Los estilos no se prueban
  },

  // Cobertura: todo el código de src/, salvo browser.js (crea el Service
  // Worker real; no existe en Node: lo cubren las pruebas E2E de Cypress).
  collectCoverageFrom: ['src/**/*.{js,jsx}', '!src/**/*.test.{js,jsx}', '!src/mocks/browser.js'],
  coverageReporters: ['text', 'text-summary', 'html', 'lcov'],
  // El caso exige más de 70 % de cobertura general; el proyecto se exige 90 %.
  // Si la cobertura baja de esto, `npm test -- --coverage` falla (y también
  // el pipeline de GitHub Actions).
  coverageThreshold: {
    global: { statements: 90, functions: 90, lines: 90, branches: 85 },
  },
};

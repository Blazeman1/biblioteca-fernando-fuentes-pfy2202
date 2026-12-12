// CONFIGURACIÓN DE CYPRESS (pruebas end-to-end).
// Las pruebas abren la aplicación real en el navegador, servida por Vite
// (npm start, o npm run start:e2e para medir además la cobertura). La API REST y la GraphQL las responde MSW desde su
// Service Worker, igual que cuando la usa una persona.
import { defineConfig } from 'cypress';
import { registrarCobertura } from './cypress/cobertura.js';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173', // cy.visit('/') abre la app que levanta `npm start`
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    // Cobertura de código de las pruebas E2E (ver cypress/cobertura.js).
    setupNodeEvents(on, config) {
      registrarCobertura(on);
      return config;
    },
  },
  // Al actuar sobre un elemento, Cypress lo lleva al CENTRO de la pantalla: así
  // no queda bajo el encabezado fijo ni bajo el panel del simulador.
  scrollBehavior: 'center',
  viewportWidth: 1280,
  viewportHeight: 800,
  // La API simulada responde en ~0,6 s y, ante un error 500, la app reintenta
  // dos veces antes de mostrar el mensaje: se da margen a cada comando.
  defaultCommandTimeout: 10000,
  video: false,
  screenshotOnRunFailure: true,
  // En `cypress run` (CI) cada prueba fallida se repite una vez antes de marcarla como error.
  retries: { runMode: 1, openMode: 0 },
});

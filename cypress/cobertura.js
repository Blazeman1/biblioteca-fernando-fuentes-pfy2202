// COBERTURA DE LAS PRUEBAS E2E (lado Node de Cypress).
// La app, servida en modo "cobertura" (npm run start:e2e), viene instrumentada
// por Istanbul: cada línea ejecutada suma en window.__coverage__. El archivo
// cypress/support/cobertura.js envía esos contadores aquí al terminar cada
// prueba; se acumulan y se escribe el informe en coverage-e2e/:
//   coverage-e2e/index.html            informe navegable, archivo por archivo
//   coverage-e2e/coverage-summary.json totales (los revisa scripts/verificar-cobertura-e2e.js)
import libCoverage from 'istanbul-lib-coverage';
import libReport from 'istanbul-lib-report';
import reports from 'istanbul-reports';

export const CARPETA_INFORME = 'coverage-e2e';

function escribirInforme(mapa, formatos) {
  const contexto = libReport.createContext({ dir: CARPETA_INFORME, coverageMap: mapa });
  for (const formato of formatos) reports.create(formato).execute(contexto);
}

export function registrarCobertura(on) {
  let mapa = libCoverage.createCoverageMap({});

  // Cada ejecución completa (cypress run) parte de cero.
  on('before:run', () => {
    mapa = libCoverage.createCoverageMap({});
  });

  on('task', {
    coberturaAgregar(lote) {
      for (const cobertura of lote) mapa.merge(cobertura);
      // Se reescribe tras cada prueba: así también funciona con `cypress open`.
      escribirInforme(mapa, ['html', 'json-summary', 'lcovonly']);
      return null;
    },
  });

  // Al final de `cypress run`: la tabla de cobertura en la terminal.
  on('after:run', () => {
    if (mapa.files().length === 0) {
      console.log(
        '\nSin datos de cobertura E2E: la app no estaba instrumentada. Usa `npm run test:e2e` ' +
          '(o `npm run start:e2e` antes de `npm run cy:open`).\n'
      );
      return;
    }
    console.log('\nCobertura de las pruebas E2E (código del frontend en src/):');
    escribirInforme(mapa, ['text', 'text-summary']);
  });
}

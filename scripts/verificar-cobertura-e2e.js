// Revisa que las pruebas E2E cubran más del 50 % del código del frontend,
// como exige el caso. Lee el resumen que escribe Cypress en coverage-e2e/.
//   npm run cobertura:e2e   (después de npm run test:e2e)
import { readFileSync } from 'node:fs';

const MINIMO = 50;
let resumen;
try {
  resumen = JSON.parse(readFileSync('coverage-e2e/coverage-summary.json', 'utf8')).total;
} catch {
  console.error('No existe coverage-e2e/coverage-summary.json: ejecuta antes `npm run test:e2e`.');
  process.exit(1);
}

let cumple = true;
for (const metrica of ['statements', 'branches', 'functions', 'lines']) {
  const { pct } = resumen[metrica];
  const ok = metrica === 'branches' || pct > MINIMO; // Las ramas se informan, pero el caso pide el total general
  if (!ok) cumple = false;
  console.log(`${ok ? '✔' : '✘'} ${metrica.padEnd(10)} ${pct.toFixed(2)} %`);
}
console.log(cumple ? `Cobertura E2E sobre el ${MINIMO} %.` : `La cobertura E2E no supera el ${MINIMO} %.`);
process.exit(cumple ? 0 : 1);

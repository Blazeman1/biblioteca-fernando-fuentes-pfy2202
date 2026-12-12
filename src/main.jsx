import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { MOCK_ACTIVO, estadoMock } from './config';
import { configurarRespaldo, usarTransporte } from './api/transporte';
import './index.css';

// Si el Service Worker no responde en este tiempo, se usa el modo en memoria.
const ESPERA_SERVICE_WORKER_MS = 5000;

// CICLO DE RECARGAS (Firefox). Si la página carga SIN el control del Service
// Worker pero el registro ya existe, MSW llama a location.reload() para tomar
// el control. En Firefox, al recargar, la página nueva volvía a quedar sin
// control y MSW recargaba una y otra vez sin mostrar nada.
// En sessionStorage se cuentan los arranques seguidos que no alcanzaron a
// estar 1,5 s estables; la cuenta vuelve a cero cuando la página se estabiliza.
// Con dos arranques inestables seguidos se asume un ciclo: esta vez MSW no se
// inicia y se usa el modo en memoria. Como mucho, dos recargas extra.
// Solo cuentan las RECARGAS (así recarga MSW): entrar por un enlace o escribir
// la URL empieza la cuenta de cero. Sin esas dos condiciones, un usuario que
// navega muy rápido —o una prueba E2E con cy.visit y cy.reload seguidos— caía
// sin motivo en el modo en memoria (lo detectó el prototipo de las pruebas E2E).
const MARCA_ARRANQUE = 'biblioteca-msw-arrancando';
const ESTABLE_MS = 1500;
const ARRANQUES_PARA_CICLO = 2;

const esRecarga = () => performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload';

function leerArranques() {
  if (!esRecarga()) return 0;
  try {
    return Number(sessionStorage.getItem(MARCA_ARRANQUE)) || 0;
  } catch {
    return 0;
  }
}

function escribirArranques(cantidad) {
  try {
    if (cantidad > 0) sessionStorage.setItem(MARCA_ARRANQUE, String(cantidad));
    else sessionStorage.removeItem(MARCA_ARRANQUE);
  } catch {
    /* Sin sessionStorage no hay ciclo que cortar con esta marca. */
  }
}

// Activa el backend simulado ANTES de montar React, para que ninguna petición
// salga antes de que alguien pueda responderla. import() dinámico: el código
// del mock se descarga solo si se usa.
async function habilitarMock() {
  if (!MOCK_ACTIVO) return;
  try {
    if (!('serviceWorker' in navigator)) throw new Error('Este navegador no permite Service Workers.');
    const arranques = leerArranques();
    if (arranques >= ARRANQUES_PARA_CICLO) {
      escribirArranques(0);
      throw new Error('MSW recargó la página durante su arranque; se evita el ciclo de recargas.');
    }
    escribirArranques(arranques + 1);
    const { worker } = await import('./mocks/browser');
    const inicio = worker.start({
      serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
      onUnhandledRequest: 'bypass', // Archivos del propio sitio: que pasen sin aviso
      quiet: true,
    });
    const espera = new Promise((_, rechazar) =>
      setTimeout(() => rechazar(new Error('El Service Worker no respondió a tiempo.')), ESPERA_SERVICE_WORKER_MS)
    );
    await Promise.race([inicio, espera]);
    // La marca se borra cuando la página lleva un rato estable. En Firefox el
    // arranque de MSW puede terminar bien aunque ya pidió la recarga: si se
    // borrara de inmediato, la página siguiente no sabría que hubo un ciclo.
    setTimeout(() => escribirArranques(0), ESTABLE_MS);
    estadoMock.modo = 'service-worker';
    // Si más adelante el Service Worker deja de responder, se pasa al plan B.
    configurarRespaldo(() => activarModoMemoria(new Error('El Service Worker dejó de interceptar las peticiones.')));
  } catch (error) {
    // La marca NO se borra aquí: cuando MSW recarga la página, su arranque
    // también falla justo antes de que la página se descargue.
    await activarModoMemoria(error);
  }
}

// Plan B: los mismos handlers, respondiendo dentro de la página.
async function activarModoMemoria(motivo) {
  console.warn('API simulada sin Service Worker; se usa el modo en memoria.', motivo);
  const { crearFetchEnMemoria } = await import('./mocks/memoria');
  usarTransporte(crearFetchEnMemoria());
  estadoMock.modo = 'memoria';
  estadoMock.error = motivo;
  document.documentElement.dataset.modoApi = 'memoria';
}

// La aplicación se monta SIEMPRE, pase lo que pase con el mock: nunca una
// página en blanco.
habilitarMock()
  .catch((error) => console.error('No se pudo iniciar la API simulada:', error))
  .finally(() => {
    // Queda a la vista en el HTML (útil para las pruebas en cada navegador).
    document.documentElement.dataset.modoApi = estadoMock.modo;
    createRoot(document.getElementById('root')).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  });

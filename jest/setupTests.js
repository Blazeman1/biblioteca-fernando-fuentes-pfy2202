// Se ejecuta antes de cada archivo de pruebas (setupFilesAfterEnv).
import '@testing-library/jest-dom'; // Matchers: toBeInTheDocument, toHaveTextContent, ...
import { cleanup, configure } from '@testing-library/react';
import { servidor } from './servidor';
import { cambiarEscenario, latencias } from '../src/mocks/simulador';
import { fijarHoy } from '../src/mocks/biblioteca';
import { HOY_PRUEBAS } from './constantes';
import { configurarRespaldo, usarTransporte } from '../src/api/transporte';

// findBy… y waitFor esperan hasta 4 s (1 s por defecto): en equipos más lentos
// o con varias pruebas en paralelo, montar la app completa puede tardar más.
configure({ asyncUtilTimeout: 4000 });

// "Hoy" fijo para el backend simulado (ver jest/constantes.js).
fijarHoy(HOY_PRUEBAS);

// Sin latencia simulada: las pruebas no esperan 0,6 s por respuesta.
latencias.normal = 0;
latencias.lenta = 0;

beforeAll(() => {
  // onUnhandledRequest: 'error' → una petición sin handler hace fallar la prueba.
  servidor.listen({ onUnhandledRequest: 'error' });

  // El fetch de Node no acepta URLs relativas ('/api/libros'); el navegador
  // sí, porque las resuelve contra la página. Se imita ese comportamiento.
  const fetchConMsw = globalThis.fetch;
  globalThis.fetch = (entrada, opciones) =>
    fetchConMsw(typeof entrada === 'string' ? new URL(entrada, window.location.href).href : entrada, opciones);
});

afterEach(() => {
  cleanup(); // Desmonta lo renderizado ANTES de reiniciar el simulador (evita avisos de act)
  servidor.resetHandlers(); // Quita los handlers agregados por una prueba
  cambiarEscenario('normal');
  fijarHoy(HOY_PRUEBAS);
  usarTransporte((...argumentos) => fetch(...argumentos));
  configurarRespaldo(null);
  localStorage.clear();
  sessionStorage.clear();
});

afterAll(() => servidor.close());

// jsdom no implementa el desplazamiento de la ventana (Layout sube al cambiar de página).
window.scrollTo = jest.fn();

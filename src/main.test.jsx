// Arranque de la aplicación (src/main.jsx): MSW con Service Worker o, si el
// navegador no lo permite, la API simulada en memoria. Nunca una página en blanco.
import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { servidor } from '../jest/servidor';

const MARCA = 'biblioteca-msw-arrancando';
// Simula cómo se abrió la página: navegando ("navigate") o recargando ("reload").
// jsdom no implementa performance.getEntriesByType: se agrega solo en la prueba.
const abiertaCon = (tipo) =>
  Object.defineProperty(performance, 'getEntriesByType', { configurable: true, value: () => [{ type: tipo }] });
let raiz; // La raíz de React que crea main.jsx, para desmontarla al final

// Carga main.jsx en un registro de módulos nuevo, como al abrir la página.
function arrancar({ worker } = {}) {
  jest.resetModules(); // Olvida los módulos y los mocks del arranque anterior
  jest.isolateModules(() => {
    jest.doMock('react-dom/client', () => {
      const real = jest.requireActual('react-dom/client');
      return { ...real, createRoot: (elemento) => (raiz = real.createRoot(elemento)) };
    });
    if (worker) jest.doMock('./mocks/browser', () => ({ worker }));
    require('./main');
  });
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = false; // main.jsx monta React fuera de act()
  document.body.innerHTML = '<div id="root"></div>';
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  raiz?.unmount();
  raiz = undefined;
  delete navigator.serviceWorker;
  delete performance.getEntriesByType;
  delete document.documentElement.dataset.modoApi;
  jest.restoreAllMocks();
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
});

describe('main.jsx', () => {
  it('sin Service Worker (jsdom, ventanas privadas) usa la API en memoria', async () => {
    arrancar();
    expect(await screen.findByRole('link', { name: 'Cien años de soledad' })).toBeInTheDocument();
    expect(document.documentElement.dataset.modoApi).toBe('memoria');
    expect(screen.getByText(/La app sigue funcionando con la API simulada en memoria/)).toBeInTheDocument();
  });

  describe('con Service Worker', () => {
    beforeEach(() => {
      Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: {} });
    });

    it('inicia MSW y quita la marca de arranque cuando la página está estable', async () => {
      abiertaCon('navigate');
      const worker = { start: jest.fn(() => Promise.resolve()) };
      arrancar({ worker });
      expect(await screen.findByRole('link', { name: 'Cien años de soledad' })).toBeInTheDocument();
      expect(worker.start).toHaveBeenCalledWith(
        expect.objectContaining({ serviceWorker: { url: '/mockServiceWorker.js' }, onUnhandledRequest: 'bypass' })
      );
      expect(document.documentElement.dataset.modoApi).toBe('service-worker');
      expect(sessionStorage.getItem(MARCA)).toBe('1');
      await waitFor(() => expect(sessionStorage.getItem(MARCA)).toBeNull(), { timeout: 3000 });
    });

    it('si una respuesta llega sin la marca de la API simulada, pasa sola al modo en memoria', async () => {
      // Como si el Service Worker dejara de interceptar: responde "otro servidor".
      servidor.use(http.get('*/api/generos', () => HttpResponse.json([])));
      arrancar({ worker: { start: () => Promise.resolve() } });
      expect(await screen.findByRole('link', { name: 'Cien años de soledad' })).toBeInTheDocument();
      expect(document.documentElement.dataset.modoApi).toBe('memoria');
    });

    it('una recarga durante el arranque suma un intento, pero aún inicia MSW', async () => {
      abiertaCon('reload');
      sessionStorage.setItem(MARCA, '1');
      // Se espía la escritura en vez de leer la marca al final: en un equipo
      // lento la página alcanza a estar 1,5 s estable y la cuenta ya volvió a cero.
      const escritura = jest.spyOn(Storage.prototype, 'setItem');
      const worker = { start: jest.fn(() => Promise.resolve()) };
      arrancar({ worker });
      expect(await screen.findByRole('link', { name: 'Cien años de soledad' })).toBeInTheDocument();
      expect(worker.start).toHaveBeenCalled();
      expect(escritura).toHaveBeenCalledWith(MARCA, '2');
    });

    it('con dos recargas inestables seguidas no vuelve a iniciar MSW (corta el ciclo de Firefox)', async () => {
      abiertaCon('reload');
      sessionStorage.setItem(MARCA, '2');
      const worker = { start: jest.fn() };
      arrancar({ worker });
      expect(await screen.findByRole('link', { name: 'Cien años de soledad' })).toBeInTheDocument();
      expect(worker.start).not.toHaveBeenCalled();
      expect(document.documentElement.dataset.modoApi).toBe('memoria');
      expect(sessionStorage.getItem(MARCA)).toBeNull();
    });

    it('entrar navegando (cy.visit, un enlace) empieza la cuenta de cero', async () => {
      abiertaCon('navigate');
      sessionStorage.setItem(MARCA, '2');
      const worker = { start: jest.fn(() => Promise.resolve()) };
      arrancar({ worker });
      expect(await screen.findByRole('link', { name: 'Cien años de soledad' })).toBeInTheDocument();
      expect(worker.start).toHaveBeenCalled();
      expect(document.documentElement.dataset.modoApi).toBe('service-worker');
    });

    it('tolera un sessionStorage bloqueado', async () => {
      abiertaCon('reload');
      jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('bloqueado');
      });
      jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('bloqueado');
      });
      const worker = { start: jest.fn(() => Promise.resolve()) };
      arrancar({ worker });
      expect(await screen.findByRole('link', { name: 'Cien años de soledad' })).toBeInTheDocument();
      expect(worker.start).toHaveBeenCalled();
    });

    it('si el Service Worker falla al iniciar, usa la API en memoria', async () => {
      arrancar({ worker: { start: () => Promise.reject(new Error('Bloqueado')) } });
      expect(await screen.findByRole('link', { name: 'Cien años de soledad' })).toBeInTheDocument();
      expect(document.documentElement.dataset.modoApi).toBe('memoria');
    });
  });
});

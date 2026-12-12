// Variables que Vite entrega en import.meta.env, con sus valores de desarrollo.
// Se cargan ANTES que el código de cada prueba (setupFiles).
globalThis.__VITE_ENV__ = { MODE: 'test', DEV: true, PROD: false, BASE_URL: '/', VITE_USAR_MOCK: 'true' };

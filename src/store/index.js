// STORE DE REDUX: estado global de la aplicación.
//   filtros        filtros de las listas (slice propio)
//   bibliotecaApi  respuestas de la API REST, con su estado de carga (RTK Query)
import { configureStore } from '@reduxjs/toolkit';
import { bibliotecaApi } from './bibliotecaApi';
import filtros from './filtrosSlice';

// Una función y no un store único: cada prueba crea el suyo, limpio.
export function crearStore(estadoPrevio) {
  return configureStore({
    reducer: { filtros, [bibliotecaApi.reducerPath]: bibliotecaApi.reducer },
    preloadedState: estadoPrevio,
    // El middleware de RTK Query maneja la caché, la expiración y las peticiones compartidas.
    middleware: (porDefecto) => porDefecto().concat(bibliotecaApi.middleware),
  });
}

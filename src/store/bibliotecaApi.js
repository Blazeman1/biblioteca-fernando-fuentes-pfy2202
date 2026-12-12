// API REST EN REDUX (RTK Query).
// Cada endpoint guarda su respuesta en el store de Redux: al volver a una
// página ya visitada los datos aparecen al instante, dos componentes que piden
// lo mismo comparten UNA petición, y el estado (cargando, error, datos) se ve
// en las Redux DevTools del navegador.
// Las peticiones las hace el cliente REST de src/api (tiempo máximo,
// reintentos y errores con tipo); RTK Query administra el estado.
import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import {
  obtenerCatalogo,
  obtenerGeneros,
  obtenerLibro,
  obtenerLibrosDeGenero,
  obtenerResumen,
  obtenerUsuario,
  obtenerUsuarios,
} from '../api/rest';

// Redux solo guarda datos serializables: el ApiError se guarda como objeto simple.
export const serializarError = (error) => ({
  tipo: error?.tipo ?? 'desconocido',
  message: error?.message ?? 'Error desconocido.',
  status: error?.status ?? null,
  intentos: error?.intentos ?? 1,
});

const desdeREST = (pedir) => async (argumento) => {
  try {
    return { data: await pedir(argumento) };
  } catch (error) {
    return { error: serializarError(error) };
  }
};

export const bibliotecaApi = createApi({
  reducerPath: 'bibliotecaApi',
  baseQuery: fakeBaseQuery(),
  // Los datos sin uso se conservan 5 minutos (volver atrás no vuelve a pedirlos).
  keepUnusedDataFor: 300,
  endpoints: (build) => ({
    resumen: build.query({ queryFn: desdeREST(obtenerResumen) }),
    generos: build.query({ queryFn: desdeREST(obtenerGeneros) }),
    catalogo: build.query({ queryFn: desdeREST(obtenerCatalogo) }),
    librosDeGenero: build.query({ queryFn: desdeREST(obtenerLibrosDeGenero) }),
    libro: build.query({ queryFn: desdeREST(obtenerLibro) }),
    usuarios: build.query({ queryFn: desdeREST(obtenerUsuarios) }),
    usuario: build.query({ queryFn: desdeREST(obtenerUsuario) }),
  }),
});

export const {
  useResumenQuery,
  useGenerosQuery,
  useCatalogoQuery,
  useLibrosDeGeneroQuery,
  useLibroQuery,
  useUsuariosQuery,
  useUsuarioQuery,
} = bibliotecaApi;

// HANDLERS DE MSW: el "backend" de la biblioteca Lecturas para Todos.
//   API REST     → catálogo (géneros, libros por género con sus copias) y usuarios
//   API GraphQL  → préstamos: quién tiene cada libro y qué libros tiene cada usuario
// Los mismos handlers se usan en el navegador (Service Worker), en el modo
// de respaldo en memoria, en las pruebas de Jest (Node) y en las de Cypress.
import { HttpResponse, delay, graphql, http } from 'msw';
import { CABECERA_MOCK } from '../config';
import { GENEROS, USUARIOS, buscarLibro, buscarUsuario } from './datos';
import { estadisticas, generosConTotales, librosDeGenero, resumenLibro, resumenUsuario } from './biblioteca';
import { ejecutarGraphQL } from './esquema';
import { debeFallarUnaVez, latencias, obtenerEscenario } from './simulador';

// Aplica el escenario del simulador. Devuelve una respuesta de error cuando
// el escenario lo exige, o null para seguir con la respuesta normal.
async function aplicarEscenario(clave, formatoError) {
  const escenario = obtenerEscenario();
  await delay(escenario === 'lento' ? latencias.lenta : latencias.normal);

  if (escenario === 'red') return HttpResponse.error();
  if (escenario === 'error500') return formatoError('Error interno del servidor.', 500);
  if (escenario === 'intermitente' && debeFallarUnaVez(clave)) {
    return formatoError('Servicio temporalmente no disponible.', 503);
  }
  return null;
}

// Marca la respuesta como simulada. (HttpResponse.error() no lleva cabeceras:
// representa una falla de red.)
const marcar = (resolver) => async (info) => {
  const respuesta = await resolver(info);
  if (respuesta && respuesta.type !== 'error') respuesta.headers.set(CABECERA_MOCK, '1');
  return respuesta;
};

const errorREST = (mensaje, status) => HttpResponse.json({ mensaje }, { status });
// Una caída del servidor GraphQL no alcanza a producir una respuesta GraphQL:
// llega como texto plano con el código HTTP (como lo haría un proxy o gateway).
const errorGraphQL = (mensaje, status) => HttpResponse.text(mensaje, { status });

// Un endpoint REST: escenario del simulador + respuesta, marcada como simulada.
const rest = (ruta, responder) =>
  http.get(
    `*${ruta}`,
    marcar(async (info) => {
      const falla = await aplicarEscenario(info.request.url, errorREST);
      return falla ?? responder(info);
    })
  );

// Ejecuta cualquier consulta GraphQL contra el esquema simulado.
async function resolverGraphQL({ query, variables, operationName }) {
  const falla = await aplicarEscenario(`gql:${operationName}:${JSON.stringify(variables)}`, errorGraphQL);
  if (falla) return falla;
  // Como en un servidor GraphQL real: siempre 200, con "data" y/o "errors".
  return HttpResponse.json(await ejecutarGraphQL(query, variables));
}

export const handlers = [
  // ---------------- API REST ----------------
  // Cifras generales de la biblioteca (portada).
  rest('/api/resumen', () => HttpResponse.json(estadisticas())),

  // Géneros, con cuántos libros tiene cada uno.
  rest('/api/generos', () => HttpResponse.json(generosConTotales())),

  // Libros de un género (?genero=novela), como máximo 10, con copias prestadas
  // y disponibles. Sin ?genero: el catálogo completo, agrupado por género.
  rest('/api/libros', ({ request }) => {
    const genero = new URL(request.url).searchParams.get('genero');
    if (!genero) return HttpResponse.json(GENEROS.map((g) => librosDeGenero(g.id)));
    if (!GENEROS.some((g) => g.id === genero)) return errorREST(`No existe el género "${genero}".`, 404);
    return HttpResponse.json(librosDeGenero(genero));
  }),

  // Ficha de un libro por ISBN.
  rest('/api/libros/:isbn', ({ params }) => {
    const libro = buscarLibro(params.isbn);
    if (!libro) return errorREST(`No existe un libro con ISBN ${params.isbn}.`, 404);
    return HttpResponse.json(resumenLibro(libro));
  }),

  // Usuarios, con cuántos préstamos activos y atrasados tiene cada uno.
  rest('/api/usuarios', () => HttpResponse.json(USUARIOS.map(resumenUsuario))),

  rest('/api/usuarios/:id', ({ params }) => {
    const usuario = buscarUsuario(params.id);
    if (!usuario) return errorREST(`No existe el usuario "${params.id}".`, 404);
    return HttpResponse.json(resumenUsuario(usuario));
  }),

  // ---------------- API GraphQL ----------------
  // Las operaciones que usa la aplicación, por nombre (como en la guía)...
  graphql.query('PrestamosDeLibros', marcar(resolverGraphQL)),
  graphql.query('DetalleLibro', marcar(resolverGraphQL)),
  graphql.query('PrestamosDeUsuarios', marcar(resolverGraphQL)),
  graphql.query('DetalleUsuario', marcar(resolverGraphQL)),
  // ...y cualquier otra consulta válida contra el mismo esquema.
  graphql.operation(marcar(resolverGraphQL)),
];

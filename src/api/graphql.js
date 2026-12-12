// CLIENTE GRAPHQL (Apollo Client): préstamos, con sus libros y usuarios.
import { ApolloClient, ApolloLink, HttpLink, InMemoryCache, gql } from '@apollo/client';
import { RetryLink } from '@apollo/client/link/retry';
import { URL_GRAPHQL } from '../config';
import { ApiError } from './errores';
import { fetchConTiempo } from './transporte';

// Catálogo: quién tiene hoy cada copia prestada de los libros que se muestran.
// Una sola petición para todos los libros visibles (hasta 10 por género).
export const PRESTAMOS_DE_LIBROS = gql`
  query PrestamosDeLibros($isbns: [ID!]!) {
    libros(isbns: $isbns) {
      isbn
      prestamosActivos {
        id
        fechaPrestamo
        fechaDevolucion
        estado
        diasRestantes
        usuario {
          id
          nombre
        }
      }
    }
  }
`;

// Ficha de un libro: préstamos en curso e historial completo.
export const DETALLE_LIBRO = gql`
  query DetalleLibro($isbn: ID!) {
    libro(isbn: $isbn) {
      isbn
      prestamosActivos {
        id
        fechaPrestamo
        fechaDevolucion
        estado
        diasRestantes
        usuario {
          id
          nombre
          tipo
        }
      }
      historial {
        id
        fechaPrestamo
        fechaDevolucion
        fechaDevuelto
        estado
        usuario {
          id
          nombre
        }
      }
    }
  }
`;

// Listado de usuarios: los libros que cada uno tiene prestados hoy.
export const PRESTAMOS_DE_USUARIOS = gql`
  query PrestamosDeUsuarios($ids: [ID!]!) {
    usuarios(ids: $ids) {
      id
      prestamos(soloActivos: true) {
        id
        fechaPrestamo
        fechaDevolucion
        estado
        diasRestantes
        libro {
          isbn
          titulo
          autor
        }
      }
    }
  }
`;

// Ficha de un usuario: todos sus préstamos (en curso y devueltos).
export const DETALLE_USUARIO = gql`
  query DetalleUsuario($id: ID!) {
    usuario(id: $id) {
      id
      prestamos {
        id
        fechaPrestamo
        fechaDevolucion
        fechaDevuelto
        estado
        diasRestantes
        libro {
          isbn
          titulo
          autor
          genero
        }
      }
    }
  }
`;

export function crearClienteGraphQL({ uri = URL_GRAPHQL } = {}) {
  return new ApolloClient({
    link: ApolloLink.from([
      // Reintenta fallas de red y respuestas 5xx (no los errores de la consulta
      // ni el tiempo agotado: eso haría esperar otros 8 s sin aviso).
      new RetryLink({
        delay: { initial: 400, max: 1600, jitter: false },
        attempts: { max: 3, retryIf: (error) => !!error && !(error instanceof ApiError && error.tipo === 'tiempo') },
      }),
      new HttpLink({ uri, fetch: (url, opciones) => fetchConTiempo(url, opciones) }),
    ]),
    // Caché normalizada: cada Libro se guarda por su ISBN y cada Usuario y
    // Préstamo por su id. Un préstamo visto en el catálogo y luego en la ficha
    // del usuario es el MISMO objeto en la caché.
    cache: new InMemoryCache({
      typePolicies: {
        Libro: { keyFields: ['isbn'] },
      },
    }),
  });
}

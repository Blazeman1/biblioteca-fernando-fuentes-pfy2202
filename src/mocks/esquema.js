// API GRAPHQL SIMULADA: esquema + resolvers.
// Los handlers de MSW reciben la consulta del frontend y la EJECUTAN contra
// este esquema con graphql-js, igual que lo haría un servidor real:
//   - la respuesta trae solo los campos que la consulta pidió;
//   - una consulta con un campo inexistente se rechaza con un error de validación;
//   - los errores de negocio (libro inexistente) viajan en "errors".
// GraphQL brilla con datos RELACIONADOS: libro → préstamos → usuario, o
// usuario → préstamos → libro, en una sola petición.
import { GraphQLError, buildSchema, graphql } from 'graphql';
import { buscarLibro, buscarUsuario } from './datos';
import { prestamosDeLibro, prestamosDeUsuario, materializarPrestamo, resumenLibro } from './biblioteca';

export const esquema = buildSchema(/* GraphQL */ `
  enum EstadoPrestamo {
    "Prestado y dentro del plazo."
    VIGENTE
    "Prestado y con el plazo vencido."
    ATRASADO
    "Ya devuelto (historial)."
    DEVUELTO
  }

  type Libro {
    isbn: ID!
    titulo: String!
    autor: String!
    anio: Int!
    genero: String!
    copias: Int!
    copiasPrestadas: Int!
    copiasDisponibles: Int!
    "Préstamos en curso: quién tiene hoy cada copia prestada."
    prestamosActivos: [Prestamo!]!
    "Todos los préstamos del libro, del más reciente al más antiguo."
    historial: [Prestamo!]!
  }

  type Usuario {
    id: ID!
    nombre: String!
    tipo: String!
    correo: String!
    "Préstamos del usuario; con soloActivos: true, solo los que no ha devuelto."
    prestamos(soloActivos: Boolean = false): [Prestamo!]!
  }

  type Prestamo {
    id: ID!
    libro: Libro!
    usuario: Usuario!
    "Fechas en formato AAAA-MM-DD."
    fechaPrestamo: String!
    fechaDevolucion: String!
    fechaDevuelto: String
    estado: EstadoPrestamo!
    "Días que faltan para la fecha de devolución (negativo si está atrasado; null si ya se devolvió)."
    diasRestantes: Int
  }

  type Query {
    "Un libro por ISBN. Error NOT_FOUND si no existe."
    libro(isbn: ID!): Libro!
    "Varios libros a la vez (los ISBN que no existen se omiten)."
    libros(isbns: [ID!]!): [Libro!]!
    "Un usuario por id. Error NOT_FOUND si no existe."
    usuario(id: ID!): Usuario!
    "Varios usuarios a la vez (los ids que no existen se omiten)."
    usuarios(ids: [ID!]!): [Usuario!]!
  }
`);

const noEncontrado = (mensaje) => new GraphQLError(mensaje, { extensions: { code: 'NOT_FOUND' } });

// Con buildSchema, los campos con argumentos o relaciones se resuelven con
// funciones en el propio objeto: graphql-js las llama solo si la consulta las pide.
function aLibro(libro) {
  return {
    ...resumenLibro(libro),
    prestamosActivos: () => prestamosDeLibro(libro.isbn, { soloActivos: true }).map(aPrestamo),
    historial: () => prestamosDeLibro(libro.isbn).map(aPrestamo),
  };
}

function aUsuario(usuario) {
  return {
    ...usuario,
    prestamos: ({ soloActivos }) => prestamosDeUsuario(usuario.id, { soloActivos }).map(aPrestamo),
  };
}

function aPrestamo(prestamo) {
  const p = prestamo.estado ? prestamo : materializarPrestamo(prestamo);
  return { ...p, libro: () => aLibro(buscarLibro(p.isbn)), usuario: () => aUsuario(buscarUsuario(p.usuarioId)) };
}

const raiz = {
  libro: ({ isbn }) => {
    const libro = buscarLibro(isbn);
    if (!libro) throw noEncontrado(`No existe un libro con ISBN ${isbn}.`);
    return aLibro(libro);
  },
  libros: ({ isbns }) => isbns.map(buscarLibro).filter(Boolean).map(aLibro),
  usuario: ({ id }) => {
    const usuario = buscarUsuario(id);
    if (!usuario) throw noEncontrado(`No existe el usuario "${id}".`);
    return aUsuario(usuario);
  },
  usuarios: ({ ids }) => ids.map(buscarUsuario).filter(Boolean).map(aUsuario),
};

// Ejecuta una operación GraphQL y devuelve { data, errors } listo para enviar.
export function ejecutarGraphQL(consulta, variables) {
  return graphql({ schema: esquema, source: consulta, rootValue: raiz, variableValues: variables });
}

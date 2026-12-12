// Integración con las dos APIs simuladas (Jest + MSW en Node). El servidor MSW
// (jest/servidor.js) usa los MISMOS handlers que el navegador.
import { gql } from '@apollo/client';
import { servidor } from '../../jest/servidor';
import { ISBN } from '../../jest/utilidades';
import { cambiarEscenario } from '../mocks/simulador';
import { CABECERA_MOCK } from '../config';
import {
  obtenerCatalogo,
  obtenerGeneros,
  obtenerLibro,
  obtenerLibrosDeGenero,
  obtenerResumen,
  obtenerUsuario,
  obtenerUsuarios,
} from './rest';
import {
  DETALLE_LIBRO,
  DETALLE_USUARIO,
  PRESTAMOS_DE_LIBROS,
  PRESTAMOS_DE_USUARIOS,
  crearClienteGraphQL,
} from './graphql';
import { ApiError, errorDesdeGraphQL } from './errores';

// Cuenta las peticiones que llegan al servidor simulado.
let peticiones = 0;
const contar = () => peticiones++;
beforeEach(() => {
  peticiones = 0;
  servidor.events.on('request:start', contar);
});
afterEach(() => servidor.events.removeListener('request:start', contar));

const consultar = (query, variables) => crearClienteGraphQL().query({ query, variables });

describe('API REST: catálogo y usuarios', () => {
  it('entrega las cifras generales y los géneros con su cantidad de libros', async () => {
    expect(await obtenerResumen()).toEqual({
      titulos: 48,
      copias: 102,
      copiasPrestadas: 33,
      copiasDisponibles: 69,
      usuarios: 16,
      prestamosAtrasados: 7,
    });
    const generos = await obtenerGeneros();
    expect(generos[0]).toEqual({ id: 'novela', nombre: 'Novela', totalLibros: 13 });
    expect(generos.reduce((t, g) => t + g.totalLibros, 0)).toBe(48);
  });

  it('filtra por género: como máximo 10 libros, con copias prestadas y disponibles', async () => {
    const novela = await obtenerLibrosDeGenero('novela');
    expect(novela.genero).toEqual({ id: 'novela', nombre: 'Novela' });
    expect(novela.total).toBe(13);
    expect(novela.libros).toHaveLength(10);
    expect(novela.libros[0]).toEqual({
      isbn: ISBN.cienAnos,
      titulo: 'Cien años de soledad',
      autor: 'Gabriel García Márquez',
      anio: 1967,
      genero: 'novela',
      generoNombre: 'Novela',
      copias: 3,
      copiasPrestadas: 3,
      copiasDisponibles: 0,
    });
    // Los préstamos NO viajan por REST: son responsabilidad de GraphQL.
    expect(novela.libros[0]).not.toHaveProperty('prestamosActivos');
  });

  it('sin género entrega el catálogo agrupado, 10 por género como máximo', async () => {
    const catalogo = await obtenerCatalogo();
    expect(catalogo.map((g) => g.genero.id)).toEqual([
      'novela',
      'cuento',
      'poesia',
      'ciencia-ficcion',
      'fantasia',
      'policial',
      'historia',
      'infantil',
    ]);
    expect(catalogo.map((g) => g.libros.length)).toEqual([10, 5, 6, 6, 4, 5, 4, 5]);
  });

  it('un género o un libro inexistente responde 404 sin reintentar', async () => {
    await expect(obtenerLibrosDeGenero('teatro')).rejects.toMatchObject({
      tipo: 'no-encontrado',
      status: 404,
      message: 'No existe el género "teatro".',
    });
    const error = await obtenerLibro(ISBN.noExiste).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ tipo: 'no-encontrado', intentos: 1 });
    expect(peticiones).toBe(2);
  });

  it('entrega la ficha de un libro y marca la respuesta como simulada', async () => {
    expect(await obtenerLibro(ISBN.coronacion)).toMatchObject({ titulo: 'Coronación', copiasDisponibles: 2 });
    const respuesta = await fetch(`/api/libros/${ISBN.coronacion}`);
    expect(respuesta.headers.get(CABECERA_MOCK)).toBe('1');
  });

  it('lista los usuarios con sus préstamos activos y atrasados', async () => {
    const usuarios = await obtenerUsuarios();
    expect(usuarios).toHaveLength(16);
    expect(usuarios.find((u) => u.id === 'u13')).toEqual({
      id: 'u13',
      nombre: 'Sofía Herrera',
      tipo: 'Comunidad',
      correo: 'sofia.herrera@correo.cl',
      prestamosActivos: 2,
      prestamosAtrasados: 1,
    });
    expect(await obtenerUsuario('u16')).toMatchObject({ nombre: 'Diego Castillo', prestamosActivos: 0 });
    await expect(obtenerUsuario('u99')).rejects.toMatchObject({ tipo: 'no-encontrado' });
  });

  it('reintenta ante un 503 intermitente y se rinde ante un 500 persistente', async () => {
    cambiarEscenario('intermitente');
    expect(await obtenerGeneros()).toHaveLength(8);
    expect(peticiones).toBe(2);

    cambiarEscenario('error500');
    await expect(obtenerUsuarios()).rejects.toMatchObject({ tipo: 'servidor', status: 500, intentos: 3 });
  });

  it('informa la falta de conexión', async () => {
    cambiarEscenario('red');
    await expect(obtenerResumen()).rejects.toMatchObject({ tipo: 'red' });
  });
});

describe('API GraphQL: préstamos', () => {
  it('PrestamosDeLibros: quién tiene cada copia, de varios libros en UNA petición', async () => {
    const { data } = await consultar(PRESTAMOS_DE_LIBROS, { isbns: [ISBN.cienAnos, ISBN.coronacion] });
    expect(peticiones).toBe(1);
    const [cien, coronacion] = data.libros;
    expect(cien.prestamosActivos.map((p) => [p.usuario.nombre, p.estado, p.diasRestantes])).toEqual([
      ['Camila Rojas', 'VIGENTE', 9],
      ['Valentina Muñoz', 'VIGENTE', 1],
      ['Antonia Martínez', 'ATRASADO', -4],
    ]);
    expect(coronacion.prestamosActivos).toEqual([]);
  });

  it('DetalleLibro: préstamos en curso e historial con fechas', async () => {
    const { data } = await consultar(DETALLE_LIBRO, { isbn: ISBN.rayuela });
    expect(data.libro.prestamosActivos).toHaveLength(1);
    expect(data.libro.historial.map((p) => [p.usuario.nombre, p.fechaPrestamo, p.fechaDevuelto, p.estado])).toEqual([
      ['Isidora Contreras', '2026-11-15', null, 'ATRASADO'],
      ['Camila Rojas', '2026-09-11', '2026-09-21', 'DEVUELTO'],
    ]);
  });

  it('PrestamosDeUsuarios: los libros (título, autor, ISBN) que tiene cada usuario', async () => {
    const { data } = await consultar(PRESTAMOS_DE_USUARIOS, { ids: ['u07', 'u16'] });
    const [antonia, diego] = data.usuarios;
    expect(antonia.prestamos.map((p) => p.libro.titulo)).toEqual(['Poemas y antipoemas', 'Cien años de soledad']);
    expect(antonia.prestamos[1]).toMatchObject({
      fechaPrestamo: '2026-11-15',
      fechaDevolucion: '2026-12-06',
      estado: 'ATRASADO',
      libro: { isbn: ISBN.cienAnos, autor: 'Gabriel García Márquez' },
    });
    expect(diego.prestamos).toEqual([]); // Solo activos: lo devuelto no aparece
  });

  it('DetalleUsuario: todos los préstamos, también los devueltos', async () => {
    const { data } = await consultar(DETALLE_USUARIO, { id: 'u16' });
    expect(data.usuario.prestamos.map((p) => [p.libro.titulo, p.estado])).toEqual([
      ['Papelucho', 'DEVUELTO'],
      ['Fahrenheit 451', 'DEVUELTO'],
    ]);
  });

  it('devuelve solo los campos que la consulta pide', async () => {
    const { data } = await consultar(
      gql`
        query Nombres($ids: [ID!]!) {
          usuarios(ids: $ids) {
            nombre
          }
        }
      `,
      { ids: ['u01'] }
    );
    expect(data.usuarios).toEqual([{ __typename: 'Usuario', nombre: 'Camila Rojas' }]);
  });

  it('traduce los errores: inexistente, consulta inválida y servidor caído', async () => {
    const inexistente = await consultar(DETALLE_USUARIO, { id: 'u99' }).catch((e) => e);
    expect(errorDesdeGraphQL(inexistente)).toMatchObject({ tipo: 'no-encontrado' });

    const invalida = await consultar(gql`
      query Mala {
        usuario(id: "u01") {
          rut
        }
      }
    `).catch((e) => e);
    expect(errorDesdeGraphQL(invalida)).toMatchObject({ tipo: 'consulta' });

    cambiarEscenario('error500');
    const caido = await consultar(DETALLE_USUARIO, { id: 'u01' }).catch((e) => e);
    expect(errorDesdeGraphQL(caido)).toMatchObject({ tipo: 'servidor', status: 500 });
  });

  it('reintenta con RetryLink ante un 503 y la caché evita repetir consultas', async () => {
    cambiarEscenario('intermitente');
    const cliente = crearClienteGraphQL();
    await cliente.query({ query: DETALLE_USUARIO, variables: { id: 'u01' } });
    expect(peticiones).toBe(2); // 503 + reintento
    await cliente.query({ query: DETALLE_USUARIO, variables: { id: 'u01' } });
    expect(peticiones).toBe(2); // Desde la caché
  });
});

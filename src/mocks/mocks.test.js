// El backend simulado: simulador de fallas, modo en memoria y esquema GraphQL.
import { CABECERA_MOCK } from '../config';
import { HOY_PRUEBAS } from '../../jest/constantes';
import { GENEROS, LIBROS, MAXIMO_POR_GENERO, PRESTAMOS, USUARIOS, crearISBN } from './datos';
import { estadisticas, fijarHoy, hoy, librosDeGenero, materializarPrestamo, resumenUsuario } from './biblioteca';
import { ejecutarGraphQL } from './esquema';
import { crearFetchEnMemoria } from './memoria';
import {
  ESCENARIOS,
  cambiarEscenario,
  debeFallarUnaVez,
  latencias,
  obtenerEscenario,
  suscribirEscenario,
} from './simulador';

describe('simulador de fallas', () => {
  it('cambia de escenario, avisa a los suscriptores y lo guarda en sessionStorage', () => {
    const avisado = jest.fn();
    const desuscribir = suscribirEscenario(avisado);
    cambiarEscenario('lento');
    expect(obtenerEscenario()).toBe('lento');
    expect(sessionStorage.getItem('biblioteca-simulador')).toBe('lento');
    expect(avisado).toHaveBeenCalledTimes(1);
    desuscribir();
    cambiarEscenario('normal');
    expect(avisado).toHaveBeenCalledTimes(1);
  });

  it('ignora un escenario que no existe', () => {
    cambiarEscenario('apocalipsis');
    expect(obtenerEscenario()).toBe('normal');
    expect(Object.keys(ESCENARIOS)).toEqual(['normal', 'lento', 'intermitente', 'error500', 'red']);
  });

  it('en modo intermitente falla solo el primer intento de cada petición', () => {
    expect([debeFallarUnaVez('a'), debeFallarUnaVez('a'), debeFallarUnaVez('b')]).toEqual([true, false, true]);
  });

  it('recupera el escenario guardado al recargar y tolera un sessionStorage bloqueado', () => {
    sessionStorage.setItem('biblioteca-simulador', 'error500');
    jest.isolateModules(() => expect(require('./simulador').obtenerEscenario()).toBe('error500'));

    const espia = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    jest.isolateModules(() => expect(require('./simulador').obtenerEscenario()).toBe('normal'));
    espia.mockRestore();
  });

  it('sigue funcionando si no puede guardar el escenario', () => {
    const espia = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('lleno');
    });
    cambiarEscenario('lento');
    expect(obtenerEscenario()).toBe('lento');
    espia.mockRestore();
  });
});

describe('API simulada en memoria (sin Service Worker)', () => {
  const fetchEnMemoria = crearFetchEnMemoria();

  it('responde con los mismos handlers y la marca de API simulada', async () => {
    const respuesta = await fetchEnMemoria('/api/generos');
    expect(respuesta.headers.get(CABECERA_MOCK)).toBe('1');
    expect(await respuesta.json()).toHaveLength(8);
    const porRequest = await fetchEnMemoria(new Request('http://localhost/api/usuarios/u01'));
    expect((await porRequest.json()).nombre).toBe('Camila Rojas');
  });

  it('una falla de red rechaza como lo haría fetch', async () => {
    cambiarEscenario('red');
    await expect(fetchEnMemoria('/api/generos')).rejects.toThrow('Failed to fetch');
  });

  it('una ruta sin handler también rechaza', async () => {
    await expect(fetchEnMemoria('/api/no-existe')).rejects.toThrow('Failed to fetch');
  });

  it('respeta la cancelación (AbortController)', async () => {
    const yaCancelada = new AbortController();
    yaCancelada.abort();
    await expect(fetchEnMemoria('/api/generos', { signal: yaCancelada.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });

    latencias.normal = 1000;
    try {
      const control = new AbortController();
      const promesa = fetchEnMemoria('/api/generos', { signal: control.signal });
      control.abort();
      await expect(promesa).rejects.toMatchObject({ name: 'AbortError' });
    } finally {
      latencias.normal = 0;
    }
  });
});

describe('lógica del backend simulado', () => {
  it('"hoy" se puede fijar (pruebas) o usar la fecha real', () => {
    expect(hoy()).toBe(HOY_PRUEBAS);
    fijarHoy(null);
    expect(hoy()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    fijarHoy(HOY_PRUEBAS);
  });

  it('calcula fechas, estado y días restantes de cada préstamo', () => {
    const base = { id: 'x', isbn: 'i', usuarioId: 'u', plazoDias: 14 };
    expect(materializarPrestamo({ ...base, prestadoHace: 5, devueltoHace: null })).toEqual({
      id: 'x',
      isbn: 'i',
      usuarioId: 'u',
      fechaPrestamo: '2026-12-05',
      fechaDevolucion: '2026-12-19',
      fechaDevuelto: null,
      estado: 'VIGENTE',
      diasRestantes: 9,
    });
    expect(materializarPrestamo({ ...base, prestadoHace: 14, devueltoHace: null })).toMatchObject({
      estado: 'VIGENTE',
      diasRestantes: 0, // Vence hoy: todavía no está atrasado
    });
    expect(materializarPrestamo({ ...base, prestadoHace: 15, devueltoHace: null })).toMatchObject({
      estado: 'ATRASADO',
      diasRestantes: -1,
    });
    expect(materializarPrestamo({ ...base, prestadoHace: 40, devueltoHace: 30 })).toMatchObject({
      estado: 'DEVUELTO',
      fechaDevuelto: '2026-11-10',
      diasRestantes: null,
    });
  });

  it('nunca presta más copias de las que tiene un libro', () => {
    for (const libro of LIBROS) {
      const prestadas = PRESTAMOS.filter((p) => p.isbn === libro.isbn && p.devueltoHace == null).length;
      expect(prestadas).toBeLessThanOrEqual(libro.copias);
    }
  });

  it('lista como máximo 10 libros por género, ordenados por título', () => {
    expect(MAXIMO_POR_GENERO).toBe(10);
    const novela = librosDeGenero('novela');
    expect(novela.total).toBe(13);
    expect(novela.libros).toHaveLength(10);
    const titulos = novela.libros.map((l) => l.titulo);
    expect(titulos).toEqual([...titulos].sort((a, b) => a.localeCompare(b, 'es')));
    for (const g of GENEROS) expect(librosDeGenero(g.id).libros.length).toBeLessThanOrEqual(10);
  });

  it('cuenta préstamos activos y atrasados por usuario y en total', () => {
    expect(resumenUsuario(USUARIOS[0])).toMatchObject({ nombre: 'Camila Rojas', prestamosActivos: 3 });
    expect(resumenUsuario(USUARIOS[6])).toMatchObject({ nombre: 'Antonia Martínez', prestamosAtrasados: 1 });
    expect(estadisticas()).toEqual({
      titulos: 48,
      copias: 102,
      copiasPrestadas: 33,
      copiasDisponibles: 69,
      usuarios: 16,
      prestamosAtrasados: 7,
    });
  });

  it('los ISBN tienen dígito verificador válido y no se repiten', () => {
    const validar = (isbn) => {
      const d = isbn.replace(/-/g, '');
      return [...d].reduce((t, n, i) => t + Number(n) * (i % 2 ? 3 : 1), 0) % 10 === 0;
    };
    expect(LIBROS.every((l) => validar(l.isbn))).toBe(true);
    expect(new Set(LIBROS.map((l) => l.isbn)).size).toBe(LIBROS.length);
    expect(crearISBN(1)).toBe('978-956-00-0001-9');
  });
});

describe('esquema GraphQL', () => {
  it('libros(isbns) y usuarios(ids) omiten los que no existen', async () => {
    const { data } = await ejecutarGraphQL(
      `query { libros(isbns: ["${LIBROS[0].isbn}", "nada"]) { titulo } usuarios(ids: ["u16", "u99"]) { nombre } }`
    );
    expect(data).toEqual({ libros: [{ titulo: 'Cien años de soledad' }], usuarios: [{ nombre: 'Diego Castillo' }] });
  });

  it('navega relaciones: libro → préstamo → usuario → préstamos → libro', async () => {
    const { data } = await ejecutarGraphQL(`query {
      libro(isbn: "${LIBROS[2].isbn}") {
        historial { estado usuario { nombre prestamos(soloActivos: true) { libro { titulo } } } }
      }
    }`);
    expect(data.libro.historial).toEqual([
      {
        estado: 'ATRASADO',
        usuario: {
          nombre: 'Isidora Contreras',
          prestamos: [{ libro: { titulo: 'El hobbit' } }, { libro: { titulo: 'Rayuela' } }],
        },
      },
      { estado: 'DEVUELTO', usuario: { nombre: 'Camila Rojas', prestamos: expect.any(Array) } },
    ]);
  });

  it('informa con código NOT_FOUND un libro o usuario que no existe', async () => {
    const libro = await ejecutarGraphQL('query { libro(isbn: "x") { titulo } }');
    const usuario = await ejecutarGraphQL('query { usuario(id: "u99") { nombre } }');
    expect(libro.errors[0]).toMatchObject({
      message: 'No existe un libro con ISBN x.',
      extensions: { code: 'NOT_FOUND' },
    });
    expect(usuario.errors[0]).toMatchObject({ message: 'No existe el usuario "u99".' });
  });

  it('informa los errores de sintaxis en "errors"', async () => {
    const resultado = await ejecutarGraphQL('query { libro(isbn: ', {});
    expect(resultado.errors[0].message).toMatch(/Syntax Error/);
  });
});

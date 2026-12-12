// Redux: el slice de filtros (reducers y selectores) y la API REST en RTK Query.
import { waitFor } from '@testing-library/react';
import { servidor } from '../../jest/servidor';
import { cambiarEscenario } from '../mocks/simulador';
import { ApiError } from '../api/errores';
import { bibliotecaApi, serializarError } from './bibliotecaApi';
import filtros, {
  estadoInicial,
  filtrarCatalogo,
  filtrarUsuarios,
  hayFiltrosCatalogo,
  hayFiltrosUsuarios,
  limpiarFiltrosCatalogo,
  limpiarFiltrosUsuarios,
  seleccionarFiltrosCatalogo,
  seleccionarFiltrosUsuarios,
} from './filtrosSlice';
import { crearStore } from '.';

describe('slice de filtros', () => {
  it('parte con los filtros vacíos', () => {
    expect(filtros(undefined, { type: '@@INIT' })).toEqual(estadoInicial);
  });

  it('cambia solo lo indicado y no modifica el estado anterior (inmutabilidad)', () => {
    const antes = estadoInicial;
    const despues = filtros(antes, filtrarCatalogo({ busqueda: 'neruda', orden: 'autor' }));
    expect(despues.catalogo).toEqual({ busqueda: 'neruda', disponibilidad: 'todos', orden: 'autor' });
    expect(despues.usuarios).toBe(antes.usuarios); // La parte que no cambió es el mismo objeto
    expect(antes.catalogo.busqueda).toBe('');
  });

  it('filtra usuarios y limpia cada lista por separado', () => {
    let estado = filtros(undefined, filtrarUsuarios({ estado: 'atrasados', tipo: 'Docente' }));
    estado = filtros(estado, filtrarCatalogo({ disponibilidad: 'agotados' }));
    expect(estado.usuarios).toMatchObject({ estado: 'atrasados', tipo: 'Docente' });

    estado = filtros(estado, limpiarFiltrosUsuarios());
    expect(estado.usuarios).toEqual(estadoInicial.usuarios);
    expect(estado.catalogo.disponibilidad).toBe('agotados');
    estado = filtros(estado, limpiarFiltrosCatalogo());
    expect(estado).toEqual(estadoInicial);
  });

  it('los selectores leen el estado global y saben si hay filtros activos', () => {
    const store = crearStore();
    expect(hayFiltrosCatalogo(store.getState())).toBe(false);
    expect(hayFiltrosUsuarios(store.getState())).toBe(false);

    store.dispatch(filtrarCatalogo({ busqueda: 'borges' }));
    store.dispatch(filtrarUsuarios({ tipo: 'Comunidad' }));
    expect(seleccionarFiltrosCatalogo(store.getState()).busqueda).toBe('borges');
    expect(seleccionarFiltrosUsuarios(store.getState()).tipo).toBe('Comunidad');
    expect(hayFiltrosCatalogo(store.getState())).toBe(true);
    expect(hayFiltrosUsuarios(store.getState())).toBe(true);
  });

  it('el store acepta un estado previo (por ejemplo, para una prueba)', () => {
    const store = crearStore({
      filtros: { ...estadoInicial, usuarios: { ...estadoInicial.usuarios, estado: 'atrasados' } },
    });
    expect(seleccionarFiltrosUsuarios(store.getState()).estado).toBe('atrasados');
  });
});

describe('API REST en Redux (RTK Query)', () => {
  it('guarda la respuesta en el store y la reutiliza sin pedirla otra vez', async () => {
    let peticiones = 0;
    const contar = () => peticiones++;
    servidor.events.on('request:start', contar);
    const store = crearStore();

    const primera = store.dispatch(bibliotecaApi.endpoints.generos.initiate());
    expect((await primera).data).toHaveLength(8);
    expect(bibliotecaApi.endpoints.generos.select()(store.getState()).status).toBe('fulfilled');

    const segunda = store.dispatch(bibliotecaApi.endpoints.generos.initiate());
    expect((await segunda).data).toHaveLength(8);
    expect(peticiones).toBe(1); // La segunda vez responde la caché del store
    primera.unsubscribe();
    segunda.unsubscribe();
    servidor.events.removeListener('request:start', contar);
  });

  it('cada argumento es una entrada distinta de la caché', async () => {
    const store = crearStore();
    const poesia = await store.dispatch(bibliotecaApi.endpoints.librosDeGenero.initiate('poesia'));
    const cuento = await store.dispatch(bibliotecaApi.endpoints.librosDeGenero.initiate('cuento'));
    expect(poesia.data.genero.nombre).toBe('Poesía');
    expect(cuento.data.libros).toHaveLength(5);
  });

  it('guarda los errores como objetos simples (serializables) con su tipo', async () => {
    cambiarEscenario('error500');
    const store = crearStore();
    const { error } = await store.dispatch(bibliotecaApi.endpoints.usuario.initiate('u01'));
    expect(error).toEqual({
      tipo: 'servidor',
      message: 'Error interno del servidor.',
      status: 500,
      intentos: 3,
    });
    await waitFor(() =>
      expect(bibliotecaApi.endpoints.usuario.select('u01')(store.getState()).error.tipo).toBe('servidor')
    );
  });

  it('serializarError tolera errores que no son ApiError', () => {
    expect(serializarError(new ApiError('red', 'Sin red.'))).toEqual({
      tipo: 'red',
      message: 'Sin red.',
      status: null,
      intentos: 1,
    });
    expect(serializarError(undefined)).toEqual({
      tipo: 'desconocido',
      message: 'Error desconocido.',
      status: null,
      intentos: 1,
    });
  });
});

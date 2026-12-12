// Catálogo: libros por género (REST, máximo 10), copias, prestatarios (GraphQL)
// y filtros en Redux.
import { screen, waitFor, within } from '@testing-library/react';
import { graphql, HttpResponse } from 'msw';
import { act } from 'react';
import { ISBN, renderizarApp } from '../../jest/utilidades';
import { servidor } from '../../jest/servidor';
import { cambiarEscenario } from '../mocks/simulador';

const libros = () => screen.getAllByTestId('libro');
const titulos = () => libros().map((l) => within(l).getByRole('heading', { level: 3 }).textContent);
const tarjeta = (titulo) => screen.getByRole('link', { name: titulo }).closest('article');
const secciones = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

async function abrir(ruta = '/') {
  const app = renderizarApp(ruta);
  await screen.findAllByTestId('libro');
  return app;
}

// Cuenta las consultas GraphQL que llegan al servidor simulado.
let consultasGraphQL = 0;
const contar = ({ request }) => {
  if (request.url.endsWith('/graphql')) consultasGraphQL++;
};
beforeEach(() => {
  consultasGraphQL = 0;
  servidor.events.on('request:start', contar);
});
afterEach(() => servidor.events.removeListener('request:start', contar));

describe('Catálogo', () => {
  it('muestra las cifras de la biblioteca y los géneros con su cantidad de libros', async () => {
    renderizarApp('/');
    expect(screen.getByRole('status', { name: 'Cargando libros' })).toBeInTheDocument();
    const cifras = await screen.findByLabelText('Cifras de la biblioteca');
    expect(cifras).toHaveTextContent('Títulos48');
    expect(cifras).toHaveTextContent('Copias disponibles69');
    expect(cifras).toHaveTextContent('Copias prestadas33');
    expect(cifras).toHaveTextContent('Préstamos atrasados7');

    const generos = await screen.findByRole('group', { name: 'Filtrar por género' });
    expect(
      within(generos)
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual([
      'Todos',
      'Novela (13)',
      'Cuento (5)',
      'Poesía (6)',
      'Ciencia ficción (6)',
      'Fantasía (4)',
      'Policial (5)',
      'Historia (4)',
      'Infantil y juvenil (5)',
    ]);
    expect(document.title).toBe('Catálogo · Lecturas para Todos');
  });

  it('con "Todos" agrupa por género y muestra como máximo 10 libros de cada uno', async () => {
    await abrir('/');
    expect(secciones()).toEqual([
      'Novela',
      'Cuento',
      'Poesía',
      'Ciencia ficción',
      'Fantasía',
      'Policial',
      'Historia',
      'Infantil y juvenil',
    ]);
    expect(within(screen.getByRole('list', { name: 'Libros de Novela' })).getAllByRole('listitem')).toHaveLength(10);
    expect(screen.getByText('Mostrando 10 de 13 libros (máximo 10 por género)')).toBeInTheDocument();
    expect(
      screen.getByText('5 libros', { selector: 'section[aria-labelledby="genero-cuento"] p' })
    ).toBeInTheDocument();
    expect(libros()).toHaveLength(45); // 10 + 5 + 6 + 6 + 4 + 5 + 4 + 5
  });

  it('cada libro muestra título, autor, ISBN, copias y quién tiene las prestadas', async () => {
    await abrir('/?genero=novela');
    const cien = tarjeta('Cien años de soledad');
    expect(cien).toHaveTextContent('Gabriel García Márquez · 1967');
    expect(cien).toHaveTextContent(`ISBN ${ISBN.cienAnos}`);
    expect(within(cien).getByRole('img', { name: '3 de 3 copias prestadas' })).toBeInTheDocument();
    expect(cien).toHaveTextContent('Sin copias disponibles');

    const prestatarios = await within(cien).findByRole('list', { name: 'Prestado a' });
    expect(
      within(prestatarios)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual(['Camila RojasVence en 9 días', 'Valentina MuñozVence mañana', 'Antonia MartínezAtrasado 4 días']);
    expect(within(prestatarios).getByRole('link', { name: 'Antonia Martínez' })).toHaveAttribute(
      'href',
      '/usuarios/u07'
    );
    expect(tarjeta('Coronación')).toHaveTextContent('2 disponibles0 prestadas de 2');
    expect(tarjeta('Coronación')).toHaveTextContent('Sin préstamos activos.');
    expect(tarjeta('Crimen y castigo')).toHaveTextContent('1 disponible1 prestada de 2');
  });

  it('pide los préstamos de TODOS los libros visibles en una sola consulta GraphQL', async () => {
    await abrir('/');
    await screen.findAllByRole('list', { name: 'Prestado a' });
    expect(consultasGraphQL).toBe(1);
  });

  it('elegir un género lo deja en la URL y lee el género desde la URL', async () => {
    const { user } = await abrir('/');
    await user.click(screen.getByRole('button', { name: 'Poesía (6)' }));
    expect(screen.getByRole('button', { name: 'Poesía (6)' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(secciones()).toEqual(['Poesía']));
    expect(libros()).toHaveLength(6);

    await user.click(screen.getByRole('button', { name: 'Todos' }));
    await waitFor(() => expect(secciones()).toHaveLength(8));
  });

  it('un género que no existe se informa como 404', async () => {
    renderizarApp('/?genero=teatro');
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('No encontramos lo que buscas');
    expect(alerta).toHaveTextContent('No existe el género "teatro".');
  });

  it('busca por autor sin tildes, filtra por disponibilidad y ordena (filtros en Redux)', async () => {
    const { user, store } = await abrir('/');
    // La búsqueda es sobre los libros listados (hasta 10 por género).
    await user.type(screen.getByLabelText('Buscar en la lista'), 'GARCIA MARQUEZ');
    expect(titulos()).toEqual(['Cien años de soledad', 'El amor en los tiempos del cólera']);
    expect(store.getState().filtros.catalogo.busqueda).toBe('GARCIA MARQUEZ');

    await user.clear(screen.getByLabelText('Buscar en la lista'));
    await user.selectOptions(screen.getByLabelText('Disponibilidad'), 'Sin copias disponibles');
    expect(titulos()).toEqual(['Cien años de soledad', 'El hobbit']);

    await user.selectOptions(screen.getByLabelText('Disponibilidad'), 'Con copias disponibles');
    await user.click(screen.getByRole('button', { name: 'Novela (13)' }));
    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'Más recientes');
    await waitFor(() => expect(titulos()[0]).toBe('Los detectives salvajes'));
    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'Autor (A-Z)');
    expect(titulos()[0]).toBe('Martín Rivas'); // Alberto Blest Gana
    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'Más copias disponibles');
    expect(titulos().slice(0, 2)).toEqual(['La casa de los espíritus', 'Martín Rivas']); // 3 disponibles cada uno
  });

  it('los filtros siguen ahí al entrar a un libro y volver (estado global)', async () => {
    const { user } = await abrir('/');
    await user.type(screen.getByLabelText('Buscar en la lista'), 'borges');
    await user.click(screen.getByRole('link', { name: 'Ficciones' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ficciones' })).toBeInTheDocument();

    await user.click(within(screen.getByRole('navigation', { name: 'Ruta de navegación' })).getByText('Catálogo'));
    expect(await screen.findByLabelText('Buscar en la lista')).toHaveValue('borges');
    expect(await screen.findAllByTestId('libro')).toHaveLength(1);
    expect(titulos()).toEqual(['Ficciones']);
  });

  it('sin coincidencias ofrece quitar la búsqueda y los filtros', async () => {
    const { user } = await abrir('/');
    await user.type(screen.getByLabelText('Buscar en la lista'), 'Harry Potter');
    expect(screen.getByText('Ningún libro coincide')).toBeInTheDocument();
    const botones = screen.getAllByRole('button', { name: 'Quitar búsqueda y filtros' });
    expect(botones).toHaveLength(2);
    await user.click(botones[1]);
    expect(libros()).toHaveLength(45);
    expect(screen.queryByRole('button', { name: 'Quitar búsqueda y filtros' })).not.toBeInTheDocument();
  });

  it('ante un error 500 explica el problema y se recupera con Reintentar', async () => {
    cambiarEscenario('error500');
    const { user } = renderizarApp('/');
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('El servidor tuvo un problema');
    expect(alerta).toHaveTextContent('Detalle técnico: código 500 · 3 intentos');

    act(() => cambiarEscenario('normal')); // El panel del simulador está montado
    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findAllByTestId('libro')).toHaveLength(45);
  });

  it('si solo falla GraphQL, el catálogo se ve y los prestatarios se pueden reintentar', async () => {
    servidor.use(graphql.query('PrestamosDeLibros', () => HttpResponse.text('Caído', { status: 502 })));
    const { user } = await abrir('/?genero=fantasia');
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('No pudimos cargar quién tiene los libros prestados');
    expect(libros()).toHaveLength(4);
    expect(within(tarjeta('El hobbit')).queryByRole('list', { name: 'Prestado a' })).not.toBeInTheDocument();

    servidor.resetHandlers();
    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await within(tarjeta('El hobbit')).findByRole('list', { name: 'Prestado a' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

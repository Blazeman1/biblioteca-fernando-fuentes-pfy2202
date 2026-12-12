// Ficha de un libro: datos y copias (REST) + préstamos en curso e historial (GraphQL).
import { render, screen, within } from '@testing-library/react';
import { graphql, HttpResponse } from 'msw';
import { act } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MockedProvider } from '@apollo/client/testing/react';
import { DETALLE_LIBRO } from '../api/graphql';
import { ISBN, renderizarApp } from '../../jest/utilidades';
import { servidor } from '../../jest/servidor';
import { cambiarEscenario } from '../mocks/simulador';
import { crearStore } from '../store';
import DetalleLibro from './DetalleLibro';

const filas = (lista) => within(screen.getByRole('list', { name: lista })).getAllByTestId('prestamo');

describe('DetalleLibro (MSW: REST + GraphQL)', () => {
  it('muestra la ficha, las copias y quién tiene cada copia prestada, con fechas y estado', async () => {
    renderizarApp(`/libros/${ISBN.cienAnos}`);
    expect(screen.getByRole('status', { name: 'Cargando libro' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: 'Cien años de soledad' })).toBeInTheDocument();
    expect(screen.getByText('Gabriel García Márquez · 1967')).toBeInTheDocument();
    expect(screen.getByText(`ISBN ${ISBN.cienAnos}`)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Copias' })).toHaveTextContent('Sin copias disponibles3 prestadas de 3');
    expect(document.title).toBe('Cien años de soledad · Lecturas para Todos');

    await screen.findByRole('list', { name: 'Préstamos en curso' });
    const [camila, valentina, antonia] = filas('Préstamos en curso');
    expect(camila).toHaveTextContent('Camila RojasEstudianteVigenteVence en 9 días');
    expect(camila).toHaveTextContent('Préstamo5 dic 2026Devolución19 dic 2026');
    expect(valentina).toHaveTextContent('DocenteVigenteVence mañana');
    expect(antonia).toHaveTextContent('AtrasadoAtrasado 4 días');
    expect(within(antonia).getByRole('link', { name: 'Antonia Martínez' })).toHaveAttribute('href', '/usuarios/u07');

    const [anterior] = filas('Préstamos anteriores');
    expect(anterior).toHaveTextContent('Lucas NavarroDevuelto');
    expect(anterior).toHaveTextContent('Préstamo13 oct 2026Devolución27 oct 2026Devuelto26 oct 2026');
  });

  it('un libro sin préstamos lo dice en ambas secciones', async () => {
    renderizarApp(`/libros/${ISBN.ciudadPerros}`);
    expect(await screen.findByText('Todas las copias están en la biblioteca')).toBeInTheDocument();
    expect(screen.getByText('Este libro no tiene préstamos anteriores registrados.')).toBeInTheDocument();
  });

  it('la ruta de navegación vuelve al catálogo filtrado por el género del libro', async () => {
    const { user } = renderizarApp(`/libros/${ISBN.hobbit}`);
    const ruta = await screen.findByRole('navigation', { name: 'Ruta de navegación' });
    await user.click(within(ruta).getByRole('link', { name: 'Fantasía' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Fantasía' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fantasía (4)' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('un ISBN que no existe muestra el 404 de la API sin ofrecer Reintentar', async () => {
    renderizarApp(`/libros/${ISBN.noExiste}`);
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(`No existe un libro con ISBN ${ISBN.noExiste}.`);
    expect(within(alerta).queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
    expect(within(alerta).getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute('href', '/');
  });

  it('si falla la ficha REST, Reintentar la vuelve a pedir', async () => {
    cambiarEscenario('error500');
    const { user } = renderizarApp(`/libros/${ISBN.rayuela}`);
    const alerta = await screen.findByRole('alert');
    act(() => cambiarEscenario('normal'));
    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Rayuela' })).toBeInTheDocument();
  });

  it('si solo cae GraphQL, la ficha se ve igual y los préstamos ofrecen Reintentar', async () => {
    servidor.use(graphql.query('DetalleLibro', () => HttpResponse.text('Caído', { status: 503 })));
    const { user } = renderizarApp(`/libros/${ISBN.rayuela}`);
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('código 503');
    expect(screen.getByRole('heading', { level: 1, name: 'Rayuela' })).toBeInTheDocument();

    servidor.resetHandlers();
    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('list', { name: 'Préstamos en curso' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

// Con MockedProvider la respuesta GraphQL se define en la prueba, sin pasar
// por la red: sirve para aislar un caso concreto del componente.
describe('DetalleLibro (MockedProvider para GraphQL)', () => {
  const montar = (mocks) =>
    render(
      <Provider store={crearStore()}>
        <MockedProvider mocks={mocks}>
          <MemoryRouter initialEntries={[`/libros/${ISBN.coronacion}`]}>
            <Routes>
              <Route path="/libros/:isbn" element={<DetalleLibro />} />
            </Routes>
          </MemoryRouter>
        </MockedProvider>
      </Provider>
    );
  const consulta = { query: DETALLE_LIBRO, variables: { isbn: ISBN.coronacion } };

  it('un préstamo del historial sin fecha de devolución registrada muestra un guion', async () => {
    montar([
      {
        request: consulta,
        result: {
          data: {
            libro: {
              __typename: 'Libro',
              isbn: ISBN.coronacion,
              prestamosActivos: [],
              historial: [
                {
                  __typename: 'Prestamo',
                  id: 'x1',
                  fechaPrestamo: '2026-01-02',
                  fechaDevolucion: '2026-01-16',
                  fechaDevuelto: null,
                  estado: 'DEVUELTO',
                  usuario: { __typename: 'Usuario', id: 'u01', nombre: 'Camila Rojas' },
                },
              ],
            },
          },
        },
      },
    ]);
    const [fila] = await screen.findAllByTestId('prestamo');
    expect(fila).toHaveTextContent('Préstamo2 ene 2026Devolución16 ene 2026Devuelto—');
  });

  it('un error de red de GraphQL se explica como falta de conexión', async () => {
    montar([{ request: consulta, error: new Error('Failed to fetch') }]);
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión con el servidor');
    expect(screen.getByRole('heading', { level: 1, name: 'Coronación' })).toBeInTheDocument(); // REST sí llegó
  });
});

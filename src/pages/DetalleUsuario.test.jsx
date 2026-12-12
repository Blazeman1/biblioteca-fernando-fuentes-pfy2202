// Ficha de un usuario: datos (REST) + préstamos e historial con cada libro (GraphQL).
import { render, screen, within } from '@testing-library/react';
import { graphql, HttpResponse } from 'msw';
import { act } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MockedProvider } from '@apollo/client/testing/react';
import { DETALLE_USUARIO } from '../api/graphql';
import { ISBN, renderizarApp } from '../../jest/utilidades';
import { servidor } from '../../jest/servidor';
import { cambiarEscenario } from '../mocks/simulador';
import { crearStore } from '../store';
import DetalleUsuario from './DetalleUsuario';

const filas = (lista) => within(screen.getByRole('list', { name: lista })).getAllByTestId('prestamo');

describe('DetalleUsuario (MSW: REST + GraphQL)', () => {
  it('muestra los datos del usuario, sus libros prestados y su historial', async () => {
    renderizarApp('/usuarios/u07');
    expect(screen.getByRole('status', { name: 'Cargando usuario' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: 'Antonia Martínez' })).toBeInTheDocument();
    expect(screen.getByText('antonia.martinez@correo.cl')).toBeInTheDocument();
    expect(screen.getByText('2 préstamos activos')).toBeInTheDocument();
    expect(screen.getByText('1 atrasado')).toHaveClass('text-red-800');
    expect(document.title).toBe('Antonia Martínez · Lecturas para Todos');

    await screen.findByRole('list', { name: 'Libros prestados' });
    const [poemas, cien] = filas('Libros prestados');
    expect(poemas).toHaveTextContent('Poemas y antipoemas');
    expect(cien).toHaveTextContent(`Cien años de soledadGabriel García Márquez · ISBN ${ISBN.cienAnos}`);
    expect(cien).toHaveTextContent('Préstamo15 nov 2026Devolución6 dic 2026');

    const [coronacion] = filas('Historial de préstamos');
    expect(coronacion).toHaveTextContent('CoronaciónJosé Donoso');
    expect(coronacion).toHaveTextContent('Devuelto');
    expect(coronacion).toHaveTextContent('Préstamo21 sept 2026Devolución12 oct 2026Devuelto10 oct 2026');
  });

  it('un usuario sin libros prestados lo dice', async () => {
    renderizarApp('/usuarios/u16');
    expect(await screen.findByText('No tiene libros prestados en este momento.')).toBeInTheDocument();
    expect(filas('Historial de préstamos')).toHaveLength(2);
    expect(screen.getByText('0 atrasados')).not.toHaveClass('text-red-800');
  });

  it('la ruta de navegación vuelve a la lista de usuarios', async () => {
    const { user } = renderizarApp('/usuarios/u01');
    const ruta = await screen.findByRole('navigation', { name: 'Ruta de navegación' });
    await user.click(within(ruta).getByRole('link', { name: 'Usuarios' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Usuarios' })).toBeInTheDocument();
  });

  it('un usuario que no existe muestra el 404 de la API', async () => {
    renderizarApp('/usuarios/u99');
    expect(await screen.findByRole('alert')).toHaveTextContent('No existe el usuario "u99".');
  });

  it('si falla la ficha REST, Reintentar la vuelve a pedir', async () => {
    cambiarEscenario('red');
    const { user } = renderizarApp('/usuarios/u02');
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Sin conexión con el servidor');
    act(() => cambiarEscenario('normal'));
    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Matías González' })).toBeInTheDocument();
  });

  it('si solo cae GraphQL, los datos se ven y los préstamos ofrecen Reintentar', async () => {
    servidor.use(graphql.query('DetalleUsuario', () => HttpResponse.text('Caído', { status: 500 })));
    const { user } = renderizarApp('/usuarios/u02');
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('El servidor tuvo un problema');
    expect(screen.getByRole('heading', { level: 1, name: 'Matías González' })).toBeInTheDocument();
    servidor.resetHandlers();
    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('list', { name: 'Libros prestados' })).toBeInTheDocument();
  });
});

describe('DetalleUsuario (MockedProvider para GraphQL)', () => {
  it('un usuario que nunca ha devuelto libros lo dice en el historial', async () => {
    render(
      <Provider store={crearStore()}>
        <MockedProvider
          mocks={[
            {
              request: { query: DETALLE_USUARIO, variables: { id: 'u01' } },
              result: { data: { usuario: { __typename: 'Usuario', id: 'u01', prestamos: [] } } },
            },
          ]}
        >
          <MemoryRouter initialEntries={['/usuarios/u01']}>
            <Routes>
              <Route path="/usuarios/:id" element={<DetalleUsuario />} />
            </Routes>
          </MemoryRouter>
        </MockedProvider>
      </Provider>
    );
    expect(await screen.findByText('Todavía no ha devuelto libros.')).toBeInTheDocument();
    expect(screen.getByText('No tiene libros prestados en este momento.')).toBeInTheDocument();
  });
});

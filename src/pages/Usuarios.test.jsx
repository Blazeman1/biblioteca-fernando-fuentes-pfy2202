// Usuarios (REST) con los libros que tienen prestados (GraphQL); filtros en Redux.
import { screen, waitFor, within } from '@testing-library/react';
import { graphql, HttpResponse } from 'msw';
import { act } from 'react';
import { ISBN, renderizarApp } from '../../jest/utilidades';
import { servidor } from '../../jest/servidor';
import { cambiarEscenario } from '../mocks/simulador';

const usuarios = () => screen.getAllByTestId('usuario');
const nombres = () => usuarios().map((u) => within(u).getByRole('heading', { level: 2 }).textContent);
const tarjeta = (nombre) => screen.getByRole('link', { name: nombre }).closest('article');

async function abrir(ruta = '/usuarios') {
  const app = renderizarApp(ruta);
  await screen.findAllByTestId('usuario');
  return app;
}

describe('Usuarios', () => {
  it('lista los usuarios con sus totales de préstamos', async () => {
    renderizarApp('/usuarios');
    expect(screen.getByRole('status', { name: 'Cargando usuarios' })).toBeInTheDocument();
    expect(await screen.findByText('16 usuarios · 33 préstamos activos · 7 atrasados')).toBeInTheDocument();
    expect(usuarios()).toHaveLength(16);
    expect(document.title).toBe('Usuarios · Lecturas para Todos');

    const sofia = tarjeta('Sofía Herrera');
    expect(sofia).toHaveTextContent('Comunidad · sofia.herrera@correo.cl');
    expect(sofia).toHaveTextContent('2 préstamos activos1 atrasado');
  });

  it('cada usuario muestra sus libros prestados: título, autor, ISBN y fechas', async () => {
    await abrir();
    const antonia = tarjeta('Antonia Martínez');
    const lista = await within(antonia).findByRole('list', { name: 'Libros prestados a Antonia Martínez' });
    const [poemas, cien] = within(lista).getAllByTestId('prestamo');
    expect(poemas).toHaveTextContent('Poemas y antipoemasNicanor Parra');
    expect(poemas).toHaveTextContent('VigenteVence en 15 días');
    expect(cien).toHaveTextContent(`Gabriel García Márquez · ISBN ${ISBN.cienAnos}`);
    expect(cien).toHaveTextContent('AtrasadoAtrasado 4 días');
    expect(cien).toHaveTextContent('Préstamo15 nov 2026Devolución6 dic 2026');
    expect(within(cien).getByRole('link', { name: 'Cien años de soledad' })).toHaveAttribute(
      'href',
      `/libros/${ISBN.cienAnos}`
    );
    expect(await within(tarjeta('Diego Castillo')).findByText('No tiene libros prestados.')).toBeInTheDocument();
  });

  it.each([
    ['Con atrasos', 7],
    ['Sin préstamos', 2],
    ['Con préstamos', 14],
  ])('filtra por estado "%s"', async (estado, cantidad) => {
    const { user, store } = await abrir();
    await user.click(screen.getByRole('button', { name: estado }));
    expect(usuarios()).toHaveLength(cantidad);
    expect(screen.getByText(new RegExp(`^${cantidad} de 16 usuarios`))).toBeInTheDocument();
    expect(store.getState().filtros.usuarios.estado).not.toBe('todos');
  });

  it('filtra por tipo y busca por nombre o correo sin tildes', async () => {
    const { user } = await abrir();
    await user.selectOptions(screen.getByLabelText('Tipo de usuario'), 'Docente');
    expect(nombres()).toEqual(['Valentina Muñoz', 'Antonia Martínez', 'Agustín Espinoza']);
    await user.type(screen.getByLabelText('Buscar por nombre o correo'), 'munoz');
    expect(nombres()).toEqual(['Valentina Muñoz']);
  });

  it('los filtros siguen al entrar a un usuario y volver; luego se pueden quitar', async () => {
    const { user } = await abrir();
    await user.click(screen.getByRole('button', { name: 'Con atrasos' }));
    await user.click(screen.getByRole('link', { name: 'Rayuela' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Rayuela' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Usuarios' }));
    await waitFor(() => expect(usuarios()).toHaveLength(7));
    expect(screen.getByRole('button', { name: 'Con atrasos' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Quitar búsqueda y filtros' }));
    expect(usuarios()).toHaveLength(16);
  });

  it('sin coincidencias ofrece quitar los filtros', async () => {
    const { user } = await abrir();
    await user.type(screen.getByLabelText('Buscar por nombre o correo'), 'zzz');
    expect(screen.getByText('Ningún usuario coincide')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Quitar búsqueda y filtros' })[1]);
    expect(usuarios()).toHaveLength(16);
  });

  it('ante un error 500 se recupera con Reintentar', async () => {
    cambiarEscenario('error500');
    const { user } = renderizarApp('/usuarios');
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('El servidor tuvo un problema');
    act(() => cambiarEscenario('normal'));
    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findAllByTestId('usuario')).toHaveLength(16);
  });

  it('si solo falla GraphQL, los usuarios se ven y los préstamos se pueden reintentar', async () => {
    servidor.use(
      graphql.query('PrestamosDeUsuarios', () =>
        HttpResponse.json({ errors: [{ message: 'Servicio de préstamos en mantención.' }] })
      )
    );
    const { user } = await abrir();
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('No pudimos cargar los libros prestados: Servicio de préstamos en mantención.');
    servidor.resetHandlers();
    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findAllByRole('list', { name: /Libros prestados a/ })).toHaveLength(14);
  });
});

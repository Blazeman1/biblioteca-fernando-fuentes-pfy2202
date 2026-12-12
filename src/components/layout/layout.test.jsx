// Estructura de la página y panel del simulador de fallas.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderizarApp } from '../../../jest/utilidades';
import { estadoMock } from '../../config';
import { obtenerEscenario } from '../../mocks/simulador';
import { recargarPagina } from '../../utils/navegador';
import PanelSimulador from './PanelSimulador';

jest.mock('../../utils/navegador', () => ({ recargarPagina: jest.fn() }));

describe('Layout', () => {
  afterEach(() => {
    estadoMock.modo = 'service-worker';
  });

  it('tiene enlace para saltar al contenido, menú principal y pie', () => {
    renderizarApp('/no-existe');
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#contenido');
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Proyecto académico PFY2202');
  });

  it('el menú lleva al catálogo y a los usuarios, y marca la sección actual', async () => {
    const { user } = renderizarApp('/no-existe');
    window.scrollTo.mockClear();
    const menu = screen.getByRole('navigation', { name: 'Principal' });
    await user.click(screen.getByRole('link', { name: 'Usuarios' }));
    expect(screen.getByRole('link', { name: 'Usuarios' })).toHaveAttribute('aria-current', 'page');
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0); // Sube al inicio al cambiar de sección
    expect(menu).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Catálogo' }));
    expect(screen.getByRole('link', { name: 'Catálogo' })).toHaveAttribute('aria-current', 'page');
  });

  it('avisa cuando la API simulada funciona en memoria', () => {
    estadoMock.modo = 'memoria';
    renderizarApp('/no-existe');
    expect(screen.getByText(/La app sigue funcionando con la API simulada en memoria/)).toBeInTheDocument();
  });
});

describe('PanelSimulador', () => {
  it('cambia el escenario del servidor y se cierra', async () => {
    const user = userEvent.setup();
    const { container } = render(<PanelSimulador />);
    const panel = container.querySelector('details');
    await user.click(screen.getByText(/Simulador de API · Normal/));
    expect(panel).toHaveAttribute('open');
    expect(screen.getByText('API simulada: Service Worker de MSW.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Error 500' }));
    expect(obtenerEscenario()).toBe('error500');
    expect(screen.getByText(/Simulador de API · Error 500/)).toBeInTheDocument();
    expect(panel).not.toHaveAttribute('open');
  });

  it('indica el modo en memoria', () => {
    estadoMock.modo = 'memoria';
    render(<PanelSimulador />);
    expect(screen.getByText('API simulada: en memoria (sin Service Worker).')).toBeInTheDocument();
    estadoMock.modo = 'service-worker';
  });

  it('"Recargar sin caché" recarga la página', async () => {
    render(<PanelSimulador />);
    await userEvent.click(screen.getByRole('button', { name: 'Recargar sin caché', hidden: true }));
    expect(recargarPagina).toHaveBeenCalled();
  });
});

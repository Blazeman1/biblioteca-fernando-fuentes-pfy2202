// La aplicación completa, con su BrowserRouter, su store de Redux y Apollo reales.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

describe('App', () => {
  beforeEach(() => window.history.pushState({}, '', '/'));

  it('recorre catálogo → libro → usuario con las URLs del navegador', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('link', { name: 'El hobbit' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'El hobbit' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/libros/978-956-00-0031-6');

    await user.click(await screen.findByRole('link', { name: 'Isidora Contreras' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Isidora Contreras' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/usuarios/u05');
  });

  it('una ruta desconocida muestra la página 404', () => {
    window.history.pushState({}, '', '/prestamos/viejos');
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Esta página no está en nuestros estantes' })).toBeInTheDocument();
    expect(document.title).toBe('Página no encontrada · Lecturas para Todos');
    expect(screen.getByRole('link', { name: 'Ir al catálogo' })).toHaveAttribute('href', '/');
  });
});

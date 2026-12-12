// Componentes genéricos de la interfaz (src/components/ui).
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderizarConRouter } from '../../../jest/utilidades';
import { ApiError } from '../../api/errores';
import EstadoPrestamo from './EstadoPrestamo';
import EstadoVacio from './EstadoVacio';
import EstadoError from './EstadoError';
import Segmentado from './Segmentado';
import { EsqueletoFicha, EsqueletoLista, EsqueletoTarjetas } from './Esqueletos';

describe('EstadoPrestamo', () => {
  it.each([
    ['VIGENTE', 5, 'Vigente', 'Vence en 5 días', 'bg-emerald-50'],
    ['ATRASADO', -2, 'Atrasado', 'Atrasado 2 días', 'bg-red-50'],
  ])('%s muestra su color y el plazo', (estado, dias, texto, plazo, clase) => {
    render(<EstadoPrestamo estado={estado} diasRestantes={dias} />);
    expect(screen.getByText(texto)).toHaveClass(clase);
    expect(screen.getByText(plazo)).toBeInTheDocument();
  });

  it('un préstamo devuelto (o un estado desconocido) no muestra plazo', () => {
    const { container } = render(<EstadoPrestamo estado="DEVUELTO" diasRestantes={null} />);
    expect(container).toHaveTextContent(/^Devuelto$/);
    render(<EstadoPrestamo estado="RARO" />);
    expect(screen.getAllByText('Devuelto')).toHaveLength(2);
  });
});

describe('EstadoVacio', () => {
  it('muestra título, explicación y acción', () => {
    render(
      <EstadoVacio titulo="Sin resultados" accion={<button type="button">Limpiar</button>}>
        Prueba otra cosa.
      </EstadoVacio>
    );
    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
    expect(screen.getByText('Prueba otra cosa.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpiar' })).toBeInTheDocument();
  });
});

describe('EstadoError', () => {
  it.each([
    ['servidor', 'El servidor tuvo un problema'],
    ['red', 'Sin conexión con el servidor'],
    ['tiempo', 'El servidor está tardando demasiado'],
    ['consulta', 'La consulta no es válida'],
    ['desconocido', 'Algo salió mal'],
  ])('explica el error de tipo "%s"', (tipo, titulo) => {
    renderizarConRouter(<EstadoError error={new ApiError(tipo, 'Detalle del error')} onReintentar={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent(titulo);
    expect(screen.getByText('Detalle del error')).toBeInTheDocument();
  });

  it('ofrece Reintentar y muestra el detalle técnico', async () => {
    const onReintentar = jest.fn();
    const { user } = renderizarConRouter(
      <EstadoError
        error={new ApiError('servidor', 'Falló', { status: 500, intentos: 3 })}
        onReintentar={onReintentar}
      />
    );
    expect(screen.getByText('Detalle técnico: código 500 · 3 intentos')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onReintentar).toHaveBeenCalledTimes(1);
  });

  it('ante un 404 no ofrece Reintentar, solo volver al catálogo', () => {
    renderizarConRouter(
      <EstadoError error={new ApiError('no-encontrado', 'No existe', { status: 404 })} onReintentar={() => {}} />
    );
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute('href', '/');
  });
});

describe('Segmentado', () => {
  const opciones = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'Cardio', texto: 'Cardio' },
  ];

  it('marca la opción activa con aria-pressed y avisa el cambio', async () => {
    const onCambiar = jest.fn();
    render(<Segmentado etiqueta="Categoría" opciones={opciones} valor="todos" onCambiar={onCambiar} />);
    expect(screen.getByRole('group', { name: 'Categoría' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Cardio' })).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Cardio' }));
    expect(onCambiar).toHaveBeenCalledWith('Cardio');
  });
});

describe('Esqueletos de carga', () => {
  it('anuncian la carga con role="status"', () => {
    render(
      <>
        <EsqueletoTarjetas cantidad={2} />
        <EsqueletoLista etiqueta="Cargando préstamos" />
        <EsqueletoFicha />
      </>
    );
    expect(screen.getByRole('status', { name: 'Cargando libros' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Cargando préstamos' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
  });
});

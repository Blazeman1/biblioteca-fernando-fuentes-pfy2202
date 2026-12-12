// Componentes de libros y préstamos, sueltos (sin la app alrededor).
import { render, screen, within } from '@testing-library/react';
import { renderizarConRouter } from '../../jest/utilidades';
import BarraCopias from './libros/BarraCopias';
import TarjetaLibro from './libros/TarjetaLibro';
import ListaPrestamos from './prestamos/ListaPrestamos';

const libro = {
  isbn: '978-956-00-0001-9',
  titulo: 'Cien años de soledad',
  autor: 'Gabriel García Márquez',
  anio: 1967,
  copias: 3,
  copiasPrestadas: 1,
  copiasDisponibles: 2,
};

describe('BarraCopias', () => {
  it.each([
    [3, 0, 3, '3 disponibles', '0 prestadas de 3'],
    [2, 1, 1, '1 disponible', '1 prestada de 2'],
    [2, 2, 0, 'Sin copias disponibles', '2 prestadas de 2'],
  ])('%i copias, %i prestadas', (copias, copiasPrestadas, copiasDisponibles, disponibles, prestadas) => {
    const { container } = render(<BarraCopias {...{ copias, copiasPrestadas, copiasDisponibles }} />);
    expect(screen.getByRole('img', { name: `${copiasPrestadas} de ${copias} copias prestadas` })).toBeInTheDocument();
    expect(container.querySelectorAll('.bg-acento-500')).toHaveLength(copiasPrestadas);
    expect(screen.getByText(disponibles)).toBeInTheDocument();
    expect(screen.getByText(prestadas)).toBeInTheDocument();
  });
});

describe('TarjetaLibro', () => {
  it('mientras llegan los prestatarios muestra un bloque de carga', () => {
    const { container } = renderizarConRouter(<TarjetaLibro libro={libro} cargandoPrestamos />);
    expect(container.querySelector('.hueso')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cien años de soledad' })).toHaveAttribute('href', `/libros/${libro.isbn}`);
  });

  it('si GraphQL no respondió, no inventa prestatarios', () => {
    renderizarConRouter(<TarjetaLibro libro={libro} />);
    expect(screen.queryByRole('list', { name: 'Prestado a' })).not.toBeInTheDocument();
    expect(screen.queryByText('Sin préstamos activos.')).not.toBeInTheDocument();
  });

  it('marca en rojo a quien está atrasado', () => {
    renderizarConRouter(
      <TarjetaLibro
        libro={libro}
        prestamos={[
          { id: 'p1', estado: 'ATRASADO', diasRestantes: -3, usuario: { id: 'u01', nombre: 'Camila Rojas' } },
        ]}
      />
    );
    expect(screen.getByText('Atrasado 3 días')).toHaveClass('text-red-700');
  });
});

describe('ListaPrestamos', () => {
  const prestamo = {
    id: 'p1',
    fechaPrestamo: '2026-12-01',
    fechaDevolucion: '2026-12-15',
    fechaDevuelto: null,
    estado: 'VIGENTE',
    diasRestantes: 5,
    usuario: { id: 'u01', nombre: 'Camila Rojas' },
    libro: { isbn: libro.isbn, titulo: libro.titulo, autor: libro.autor },
  };

  it('por usuario (ficha de un libro): enlaza al usuario; sin tipo no muestra esa línea', () => {
    renderizarConRouter(<ListaPrestamos prestamos={[prestamo]} ver="usuario" etiqueta="En curso" />);
    const fila = within(screen.getByRole('list', { name: 'En curso' })).getByTestId('prestamo');
    expect(within(fila).getByRole('link', { name: 'Camila Rojas' })).toHaveAttribute('href', '/usuarios/u01');
    expect(fila).toHaveTextContent('Camila RojasVigenteVence en 5 días');
    expect(fila).toHaveClass('tarjeta');
  });

  it('por libro, compacta y con historial: enlaza al libro y agrega la fecha devuelta', () => {
    renderizarConRouter(
      <ListaPrestamos
        prestamos={[{ ...prestamo, estado: 'DEVUELTO', diasRestantes: null, fechaDevuelto: '2026-12-10' }]}
        ver="libro"
        etiqueta="Historial"
        historial
        compacta
      />
    );
    const fila = screen.getByTestId('prestamo');
    expect(within(fila).getByRole('link', { name: 'Cien años de soledad' })).toHaveAttribute(
      'href',
      `/libros/${libro.isbn}`
    );
    expect(fila).toHaveTextContent('Préstamo1 dic 2026Devolución15 dic 2026Devuelto10 dic 2026');
    expect(fila).not.toHaveClass('tarjeta');
  });
});

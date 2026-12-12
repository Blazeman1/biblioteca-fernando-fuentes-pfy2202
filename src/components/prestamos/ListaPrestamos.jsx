import { Link } from 'react-router-dom';
import { formatearFecha } from '../../utils/fechas';
import EstadoPrestamo from '../ui/EstadoPrestamo';

function Fecha({ etiqueta, valor }) {
  return (
    <div>
      <dt className="text-xs text-stone-500">{etiqueta}</dt>
      <dd className="font-medium">{valor ? formatearFecha(valor) : '—'}</dd>
    </div>
  );
}

/**
 * Lista de préstamos (datos de GraphQL).
 * ver = 'usuario'  cada fila muestra quién lo tiene (ficha de un libro)
 * ver = 'libro'    cada fila muestra el libro: título, autor e ISBN (usuarios)
 * historial        agrega la fecha en que se devolvió
 * compacta         filas más livianas, para usar dentro de otra tarjeta
 */
export default function ListaPrestamos({ prestamos, ver, etiqueta, historial = false, compacta = false }) {
  return (
    <ul aria-label={etiqueta} className="space-y-2">
      {prestamos.map((p) => (
        <li
          key={p.id}
          data-testid="prestamo"
          className={`grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${
            compacta ? 'rounded-xl border border-fondo-200 bg-fondo-50 p-3' : 'tarjeta p-4'
          }`}
        >
          <div className="min-w-0">
            {ver === 'usuario' ? (
              <>
                <Link to={`/usuarios/${p.usuario.id}`} className="enlace">
                  {p.usuario.nombre}
                </Link>
                {p.usuario.tipo && <p className="text-sm text-stone-500">{p.usuario.tipo}</p>}
              </>
            ) : (
              <>
                <Link to={`/libros/${p.libro.isbn}`} className="enlace">
                  {p.libro.titulo}
                </Link>
                <p className="text-sm text-stone-600">
                  {p.libro.autor} <span className="text-stone-400">·</span>{' '}
                  <span className="whitespace-nowrap">ISBN {p.libro.isbn}</span>
                </p>
              </>
            )}
            <div className="mt-1.5">
              <EstadoPrestamo estado={p.estado} diasRestantes={p.diasRestantes} />
            </div>
          </div>
          <dl className={`grid gap-4 text-sm ${historial ? 'grid-cols-3 sm:min-w-96' : 'grid-cols-2 sm:min-w-64'}`}>
            <Fecha etiqueta="Préstamo" valor={p.fechaPrestamo} />
            <Fecha etiqueta="Devolución" valor={p.fechaDevolucion} />
            {historial && <Fecha etiqueta="Devuelto" valor={p.fechaDevuelto} />}
          </dl>
        </li>
      ))}
    </ul>
  );
}

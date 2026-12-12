import { Link } from 'react-router-dom';
import { describirPlazo } from '../../utils/fechas';
import BarraCopias from './BarraCopias';

// Prestatarios: quién tiene hoy las copias prestadas (dato de GraphQL).
function Prestatarios({ prestamos, cargando }) {
  if (cargando) return <div className="hueso h-4 w-3/4" aria-hidden="true" />;
  if (!prestamos) return null; // GraphQL falló: el aviso está arriba de la lista
  if (prestamos.length === 0) return <p className="text-sm text-stone-500">Sin préstamos activos.</p>;
  return (
    <ul aria-label="Prestado a" className="space-y-1 text-sm">
      {prestamos.map((p) => (
        <li key={p.id} className="flex flex-wrap justify-between gap-x-2">
          <Link to={`/usuarios/${p.usuario.id}`} className="relative z-10 font-medium text-stone-800 hover:underline">
            {p.usuario.nombre}
          </Link>
          <span className={p.estado === 'ATRASADO' ? 'font-semibold text-red-700' : 'text-stone-500'}>
            {describirPlazo(p.diasRestantes)}
          </span>
        </li>
      ))}
    </ul>
  );
}

// Libro del catálogo: datos y copias (REST) + prestatarios (GraphQL).
export default function TarjetaLibro({ libro, prestamos, cargandoPrestamos }) {
  return (
    <article data-testid="libro" className="tarjeta group relative flex w-full flex-col gap-3 p-5">
      <div>
        <h3 className="text-lg font-bold leading-snug">
          <Link
            to={`/libros/${libro.isbn}`}
            className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-marca-700"
          >
            {libro.titulo}
          </Link>
        </h3>
        <p className="text-stone-700">
          {libro.autor} <span className="text-stone-400">·</span> {libro.anio}
        </p>
        <p className="text-xs text-stone-500">ISBN {libro.isbn}</p>
      </div>
      <BarraCopias {...libro} />
      <div className="mt-auto border-t border-fondo-100 pt-3">
        <p className="rotulo mb-1.5">Prestado a</p>
        <Prestatarios prestamos={prestamos} cargando={cargandoPrestamos} />
      </div>
    </article>
  );
}

// Estado de un préstamo (como lo entrega GraphQL) con su color y, si sigue
// activo, cuánto le queda o cuánto lleva de atraso.
import { describirPlazo } from '../../utils/fechas';

const ESTILOS = {
  VIGENTE: { texto: 'Vigente', clase: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  ATRASADO: { texto: 'Atrasado', clase: 'bg-red-50 text-red-800 ring-red-200' },
  DEVUELTO: { texto: 'Devuelto', clase: 'bg-stone-100 text-stone-700 ring-stone-200' },
};

export default function EstadoPrestamo({ estado, diasRestantes }) {
  const { texto, clase } = ESTILOS[estado] ?? ESTILOS.DEVUELTO;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${clase}`}>{texto}</span>
      {diasRestantes != null && (
        <span className={`text-xs ${estado === 'ATRASADO' ? 'font-semibold text-red-700' : 'text-stone-500'}`}>
          {describirPlazo(diasRestantes)}
        </span>
      )}
    </span>
  );
}

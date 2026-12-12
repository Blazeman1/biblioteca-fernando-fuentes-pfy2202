import { useEffect, useRef } from 'react';

// Control segmentado: un grupo de botones donde se elige una opción.
// Se usa para filtrar por género y por estado de los usuarios.
export default function Segmentado({ etiqueta, opciones, valor, onCambiar }) {
  const filaRef = useRef(null);
  const activoRef = useRef(null);

  // En un teléfono la fila se desplaza hacia el lado: la opción elegida (por
  // ejemplo, un género que llegó en la URL) queda centrada y a la vista. Se
  // mueve solo la fila (scrollLeft), nunca la página.
  useEffect(() => {
    const fila = filaRef.current;
    const activo = activoRef.current;
    if (!fila || !activo) return;
    fila.scrollLeft = activo.offsetLeft - (fila.clientWidth - activo.offsetWidth) / 2;
  }, [valor]);

  return (
    <div
      ref={filaRef}
      role="group"
      aria-label={etiqueta}
      className="relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
    >
      <div className="inline-flex gap-1.5 whitespace-nowrap">
        {opciones.map((opcion) => {
          const activo = opcion.valor === valor;
          return (
            <button
              key={opcion.valor}
              ref={activo ? activoRef : undefined}
              type="button"
              aria-pressed={activo}
              onClick={() => onCambiar(opcion.valor)}
              className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                activo
                  ? 'border-marca-700 bg-marca-700 font-semibold text-white'
                  : 'border-stone-300 bg-white text-stone-700 hover:border-marca-500'
              }`}
            >
              {opcion.texto}
            </button>
          );
        })}
      </div>
    </div>
  );
}

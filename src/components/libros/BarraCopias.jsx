// Copias de un libro: un bloque por copia (prestada o disponible) y el texto.
export default function BarraCopias({ copias, copiasPrestadas, copiasDisponibles }) {
  return (
    <div className="space-y-1.5">
      <div role="img" aria-label={`${copiasPrestadas} de ${copias} copias prestadas`} className="flex gap-1">
        {Array.from({ length: copias }, (_, i) => (
          <span
            key={i}
            className={`h-2 flex-1 rounded-full ${i < copiasPrestadas ? 'bg-acento-500' : 'bg-marca-200'}`}
          />
        ))}
      </div>
      <p className="flex flex-wrap justify-between gap-x-3 text-sm">
        <span className={copiasDisponibles ? 'font-semibold text-marca-700' : 'font-semibold text-red-700'}>
          {copiasDisponibles === 0
            ? 'Sin copias disponibles'
            : `${copiasDisponibles} ${copiasDisponibles === 1 ? 'disponible' : 'disponibles'}`}
        </span>
        <span className="text-stone-500">
          {copiasPrestadas} {copiasPrestadas === 1 ? 'prestada' : 'prestadas'} de {copias}
        </span>
      </p>
    </div>
  );
}

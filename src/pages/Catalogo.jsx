import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { PRESTAMOS_DE_LIBROS } from '../api/graphql';
import { errorDesdeGraphQL } from '../api/errores';
import { useCatalogoQuery, useGenerosQuery, useLibrosDeGeneroQuery, useResumenQuery } from '../store/bibliotecaApi';
import {
  filtrarCatalogo,
  hayFiltrosCatalogo,
  limpiarFiltrosCatalogo,
  seleccionarFiltrosCatalogo,
} from '../store/filtrosSlice';
import { useTitulo } from '../hooks/useTitulo';
import { coincide, plural } from '../utils/texto';
import TarjetaLibro from '../components/libros/TarjetaLibro';
import { EsqueletoTarjetas } from '../components/ui/Esqueletos';
import EstadoError from '../components/ui/EstadoError';
import EstadoVacio from '../components/ui/EstadoVacio';
import Segmentado from '../components/ui/Segmentado';

const ORDENES = {
  titulo: { texto: 'Título (A-Z)', comparar: (a, b) => a.titulo.localeCompare(b.titulo, 'es') },
  autor: { texto: 'Autor (A-Z)', comparar: (a, b) => a.autor.localeCompare(b.autor, 'es') },
  recientes: { texto: 'Más recientes', comparar: (a, b) => b.anio - a.anio },
  disponibles: { texto: 'Más copias disponibles', comparar: (a, b) => b.copiasDisponibles - a.copiasDisponibles },
};
const DISPONIBILIDAD = {
  todos: { texto: 'Todos', cumple: () => true },
  disponibles: { texto: 'Con copias disponibles', cumple: (l) => l.copiasDisponibles > 0 },
  agotados: { texto: 'Sin copias disponibles', cumple: (l) => l.copiasDisponibles === 0 },
};

function Cifra({ etiqueta, valor, destacada = false }) {
  return (
    <div className="rounded-xl bg-white/10 px-3 py-2 sm:px-4 sm:py-3">
      <dt className="text-[0.7rem] uppercase leading-tight tracking-wider text-marca-100 sm:text-xs">{etiqueta}</dt>
      <dd className={`font-display text-2xl font-bold sm:text-3xl ${destacada ? 'text-acento-400' : ''}`}>{valor}</dd>
    </div>
  );
}

// "/" → catálogo por género.
//   REST (RTK Query): cifras, géneros y libros (máximo 10 por género) con sus copias.
//   GraphQL (Apollo): quién tiene cada copia prestada, para todos los libros a la vez.
//   Redux: búsqueda, disponibilidad y orden.  URL: el género (?genero=poesia).
export default function Catalogo() {
  useTitulo('Catálogo');
  const [params, setParams] = useSearchParams();
  const genero = params.get('genero') ?? 'todos';
  const dispatch = useDispatch();
  const filtros = useSelector(seleccionarFiltrosCatalogo);
  const hayFiltros = useSelector(hayFiltrosCatalogo);

  const resumen = useResumenQuery();
  const generos = useGenerosQuery();
  const todos = useCatalogoQuery(undefined, { skip: genero !== 'todos' });
  const unGenero = useLibrosDeGeneroQuery(genero, { skip: genero === 'todos' });
  const catalogo = genero === 'todos' ? todos : unGenero;
  const grupos = useMemo(() => {
    if (!catalogo.data) return null;
    return genero === 'todos' ? catalogo.data : [catalogo.data];
  }, [catalogo.data, genero]);

  // Préstamos activos de TODOS los libros cargados, en una sola consulta.
  // (Con los libros cargados y no los filtrados: escribir en el buscador no
  // dispara consultas nuevas.)
  const isbns = useMemo(() => (grupos ?? []).flatMap((g) => g.libros.map((l) => l.isbn)).sort(), [grupos]);
  const prestamos = useQuery(PRESTAMOS_DE_LIBROS, { variables: { isbns }, skip: isbns.length === 0 });
  const prestamosPorIsbn = useMemo(
    () => (prestamos.data ? Object.fromEntries(prestamos.data.libros.map((l) => [l.isbn, l.prestamosActivos])) : {}),
    [prestamos.data]
  );
  const errorPrestamos = errorDesdeGraphQL(prestamos.error);

  const visibles = useMemo(
    () =>
      (grupos ?? []).map((g) => ({
        ...g,
        mostrados: g.libros.length, // Lo que entregó la API (máximo 10)
        libros: g.libros
          .filter((l) => DISPONIBILIDAD[filtros.disponibilidad].cumple(l))
          .filter((l) => coincide(filtros.busqueda, l.titulo, l.autor, l.isbn))
          .sort(ORDENES[filtros.orden].comparar),
      })),
    [grupos, filtros]
  );
  const sinResultados = grupos && visibles.every((g) => g.libros.length === 0);
  const elegirGenero = (valor) => setParams(valor === 'todos' ? {} : { genero: valor });

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-marca-800 px-5 py-6 text-white sm:px-10 sm:py-10">
        <p className="rotulo text-marca-200">Biblioteca Lecturas para Todos</p>
        <h1 className="mt-2 text-4xl font-bold leading-tight sm:text-5xl">Catálogo</h1>
        <p className="mt-3 hidden max-w-2xl text-marca-50 sm:block sm:text-lg">
          Libros por género literario, con sus copias disponibles y quién tiene las que están prestadas.
        </p>
        {resumen.data && (
          <dl
            aria-label="Cifras de la biblioteca"
            className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:gap-3 lg:grid-cols-4"
          >
            <Cifra etiqueta="Títulos" valor={resumen.data.titulos} />
            <Cifra etiqueta="Copias disponibles" valor={resumen.data.copiasDisponibles} />
            <Cifra etiqueta="Copias prestadas" valor={resumen.data.copiasPrestadas} />
            <Cifra etiqueta="Préstamos atrasados" valor={resumen.data.prestamosAtrasados} destacada />
          </dl>
        )}
      </section>

      <section aria-label="Filtros del catálogo" className="space-y-4">
        {generos.data && (
          <Segmentado
            etiqueta="Filtrar por género"
            valor={genero}
            onCambiar={elegirGenero}
            opciones={[
              { valor: 'todos', texto: 'Todos' },
              ...generos.data.map((g) => ({ valor: g.id, texto: `${g.nombre} (${g.totalLibros})` })),
            ]}
          />
        )}
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_1fr_1fr]">
          <div>
            <label htmlFor="buscar-libro" className="mb-1 block text-sm text-stone-700">
              Buscar en la lista
            </label>
            <input
              id="buscar-libro"
              type="search"
              placeholder="Título, autor o ISBN"
              className="campo"
              autoComplete="off"
              value={filtros.busqueda}
              onChange={(e) => dispatch(filtrarCatalogo({ busqueda: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="disponibilidad" className="mb-1 block text-sm text-stone-700">
              Disponibilidad
            </label>
            <select
              id="disponibilidad"
              className="campo"
              value={filtros.disponibilidad}
              onChange={(e) => dispatch(filtrarCatalogo({ disponibilidad: e.target.value }))}
            >
              {Object.entries(DISPONIBILIDAD).map(([valor, { texto }]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="orden-libros" className="mb-1 block text-sm text-stone-700">
              Ordenar por
            </label>
            <select
              id="orden-libros"
              className="campo"
              value={filtros.orden}
              onChange={(e) => dispatch(filtrarCatalogo({ orden: e.target.value }))}
            >
              {Object.entries(ORDENES).map(([valor, { texto }]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
          </div>
        </div>
        {hayFiltros && (
          <button type="button" className="btn-texto" onClick={() => dispatch(limpiarFiltrosCatalogo())}>
            Quitar búsqueda y filtros
          </button>
        )}
      </section>

      {catalogo.isLoading && <EsqueletoTarjetas />}
      {catalogo.error && <EstadoError error={catalogo.error} onReintentar={catalogo.refetch} />}
      {errorPrestamos && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-acento-50 p-4">
          <p className="text-sm text-acento-700">
            No pudimos cargar quién tiene los libros prestados: {errorPrestamos.message}
          </p>
          <button type="button" className="btn-oscuro" onClick={() => prestamos.refetch().catch(() => {})}>
            Reintentar
          </button>
        </div>
      )}

      {sinResultados && (
        <EstadoVacio
          titulo="Ningún libro coincide"
          accion={
            <button type="button" className="btn-oscuro" onClick={() => dispatch(limpiarFiltrosCatalogo())}>
              Quitar búsqueda y filtros
            </button>
          }
        >
          Prueba con otra búsqueda o cambia la disponibilidad.
        </EstadoVacio>
      )}

      {visibles
        .filter((g) => g.libros.length > 0)
        .map((g) => (
          <section key={g.genero.id} aria-labelledby={`genero-${g.genero.id}`} className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-fondo-200 pb-2">
              <h2 id={`genero-${g.genero.id}`} className="text-2xl font-bold">
                {g.genero.nombre}
              </h2>
              <p className="text-sm text-stone-500">
                {g.total > g.mostrados
                  ? `Mostrando ${g.mostrados} de ${g.total} libros (máximo ${g.mostrados} por género)`
                  : plural(g.total, 'libro')}
              </p>
            </div>
            <ul aria-label={`Libros de ${g.genero.nombre}`} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {g.libros.map((libro) => (
                <li key={libro.isbn} className="flex">
                  <TarjetaLibro
                    libro={libro}
                    prestamos={prestamosPorIsbn[libro.isbn]}
                    cargandoPrestamos={prestamos.loading}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}

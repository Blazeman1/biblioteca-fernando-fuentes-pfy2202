import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { PRESTAMOS_DE_USUARIOS } from '../api/graphql';
import { errorDesdeGraphQL } from '../api/errores';
import { useUsuariosQuery } from '../store/bibliotecaApi';
import {
  filtrarUsuarios,
  hayFiltrosUsuarios,
  limpiarFiltrosUsuarios,
  seleccionarFiltrosUsuarios,
} from '../store/filtrosSlice';
import { useTitulo } from '../hooks/useTitulo';
import { coincide, plural } from '../utils/texto';
import ListaPrestamos from '../components/prestamos/ListaPrestamos';
import { EsqueletoLista } from '../components/ui/Esqueletos';
import EstadoError from '../components/ui/EstadoError';
import EstadoVacio from '../components/ui/EstadoVacio';
import Segmentado from '../components/ui/Segmentado';

const ESTADOS = {
  todos: { texto: 'Todos', cumple: () => true },
  'con-prestamos': { texto: 'Con préstamos', cumple: (u) => u.prestamosActivos > 0 },
  atrasados: { texto: 'Con atrasos', cumple: (u) => u.prestamosAtrasados > 0 },
  'sin-prestamos': { texto: 'Sin préstamos', cumple: (u) => u.prestamosActivos === 0 },
};
const TIPOS = ['Estudiante', 'Docente', 'Comunidad'];

function TarjetaUsuario({ usuario, prestamos, cargando }) {
  return (
    <article data-testid="usuario" className="tarjeta space-y-4 p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">
            <Link to={`/usuarios/${usuario.id}`} className="hover:text-marca-700 hover:underline">
              {usuario.nombre}
            </Link>
          </h2>
          <p className="text-sm text-stone-600">
            {usuario.tipo} <span className="text-stone-400">·</span> {usuario.correo}
          </p>
        </div>
        <p className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-marca-50 px-2.5 py-0.5 font-semibold text-marca-800">
            {plural(usuario.prestamosActivos, 'préstamo activo', 'préstamos activos')}
          </span>
          {usuario.prestamosAtrasados > 0 && (
            <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-semibold text-red-800">
              {plural(usuario.prestamosAtrasados, 'atrasado', 'atrasados')}
            </span>
          )}
        </p>
      </header>
      {cargando && <div className="hueso h-12" aria-hidden="true" />}
      {prestamos &&
        (prestamos.length ? (
          <ListaPrestamos
            prestamos={prestamos}
            ver="libro"
            etiqueta={`Libros prestados a ${usuario.nombre}`}
            compacta
          />
        ) : (
          <p className="text-sm text-stone-500">No tiene libros prestados.</p>
        ))}
    </article>
  );
}

// /usuarios → usuarios (REST) con los libros que tienen prestados (GraphQL).
// Filtros en Redux: se mantienen al entrar a una ficha y volver.
export default function Usuarios() {
  useTitulo('Usuarios');
  const dispatch = useDispatch();
  const filtros = useSelector(seleccionarFiltrosUsuarios);
  const hayFiltros = useSelector(hayFiltrosUsuarios);
  const usuarios = useUsuariosQuery();

  // Los préstamos de TODOS los usuarios cargados, en una sola consulta GraphQL.
  const ids = useMemo(() => (usuarios.data ?? []).map((u) => u.id).sort(), [usuarios.data]);
  const prestamos = useQuery(PRESTAMOS_DE_USUARIOS, { variables: { ids }, skip: ids.length === 0 });
  const prestamosPorUsuario = useMemo(
    () => (prestamos.data ? Object.fromEntries(prestamos.data.usuarios.map((u) => [u.id, u.prestamos])) : {}),
    [prestamos.data]
  );
  const errorPrestamos = errorDesdeGraphQL(prestamos.error);

  const visibles = useMemo(
    () =>
      (usuarios.data ?? [])
        .filter((u) => ESTADOS[filtros.estado].cumple(u))
        .filter((u) => filtros.tipo === 'todos' || u.tipo === filtros.tipo)
        .filter((u) => coincide(filtros.busqueda, u.nombre, u.correo)),
    [usuarios.data, filtros]
  );
  const totales = useMemo(
    () =>
      (usuarios.data ?? []).reduce(
        (t, u) => ({ activos: t.activos + u.prestamosActivos, atrasados: t.atrasados + u.prestamosAtrasados }),
        { activos: 0, atrasados: 0 }
      ),
    [usuarios.data]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold">Usuarios</h1>
        <p className="mt-1 text-stone-600">
          Cada usuario con los libros que tiene prestados y sus fechas de devolución.
        </p>
      </div>

      {usuarios.data && (
        <>
          <p className="text-sm text-stone-600" aria-live="polite">
            {visibles.length === usuarios.data.length
              ? plural(usuarios.data.length, 'usuario')
              : `${visibles.length} de ${plural(usuarios.data.length, 'usuario')}`}{' '}
            · {plural(totales.activos, 'préstamo activo', 'préstamos activos')} ·{' '}
            {plural(totales.atrasados, 'atrasado', 'atrasados')}
          </p>
          <section aria-label="Filtros de usuarios" className="space-y-3">
            <Segmentado
              etiqueta="Filtrar por estado"
              valor={filtros.estado}
              onCambiar={(estado) => dispatch(filtrarUsuarios({ estado }))}
              opciones={Object.entries(ESTADOS).map(([valor, { texto }]) => ({ valor, texto }))}
            />
            <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_1fr]">
              <div>
                <label htmlFor="buscar-usuario" className="mb-1 block text-sm text-stone-700">
                  Buscar por nombre o correo
                </label>
                <input
                  id="buscar-usuario"
                  type="search"
                  className="campo"
                  autoComplete="off"
                  value={filtros.busqueda}
                  onChange={(e) => dispatch(filtrarUsuarios({ busqueda: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="tipo-usuario" className="mb-1 block text-sm text-stone-700">
                  Tipo de usuario
                </label>
                <select
                  id="tipo-usuario"
                  className="campo"
                  value={filtros.tipo}
                  onChange={(e) => dispatch(filtrarUsuarios({ tipo: e.target.value }))}
                >
                  <option value="todos">Todos</option>
                  {TIPOS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {hayFiltros && (
              <button type="button" className="btn-texto" onClick={() => dispatch(limpiarFiltrosUsuarios())}>
                Quitar búsqueda y filtros
              </button>
            )}
          </section>
        </>
      )}

      {usuarios.isLoading && <EsqueletoLista cantidad={4} etiqueta="Cargando usuarios" />}
      {usuarios.error && <EstadoError error={usuarios.error} onReintentar={usuarios.refetch} />}
      {errorPrestamos && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-acento-50 p-4">
          <p className="text-sm text-acento-700">No pudimos cargar los libros prestados: {errorPrestamos.message}</p>
          <button type="button" className="btn-oscuro" onClick={() => prestamos.refetch().catch(() => {})}>
            Reintentar
          </button>
        </div>
      )}

      {usuarios.data &&
        (visibles.length ? (
          <ul aria-label="Lista de usuarios" className="space-y-4">
            {visibles.map((u) => (
              <li key={u.id}>
                <TarjetaUsuario usuario={u} prestamos={prestamosPorUsuario[u.id]} cargando={prestamos.loading} />
              </li>
            ))}
          </ul>
        ) : (
          <EstadoVacio
            titulo="Ningún usuario coincide"
            accion={
              <button type="button" className="btn-oscuro" onClick={() => dispatch(limpiarFiltrosUsuarios())}>
                Quitar búsqueda y filtros
              </button>
            }
          >
            Prueba con otro nombre o cambia los filtros.
          </EstadoVacio>
        ))}
    </div>
  );
}

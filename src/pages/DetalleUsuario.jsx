import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { DETALLE_USUARIO } from '../api/graphql';
import { errorDesdeGraphQL } from '../api/errores';
import { useUsuarioQuery } from '../store/bibliotecaApi';
import { useTitulo } from '../hooks/useTitulo';
import { plural } from '../utils/texto';
import ListaPrestamos from '../components/prestamos/ListaPrestamos';
import { EsqueletoFicha, EsqueletoLista } from '../components/ui/Esqueletos';
import EstadoError from '../components/ui/EstadoError';

// /usuarios/:id → datos del usuario (REST) + todos sus préstamos con el detalle
// de cada libro (GraphQL).
export default function DetalleUsuario() {
  const { id } = useParams();
  const ficha = useUsuarioQuery(id); //                                    GET  /api/usuarios/:id
  const detalle = useQuery(DETALLE_USUARIO, { variables: { id } }); //     POST /graphql
  const usuario = ficha.data;
  useTitulo(usuario?.nombre ?? 'Usuario');

  if (ficha.isLoading) return <EsqueletoFicha etiqueta="Cargando usuario" />;
  if (ficha.error) return <EstadoError error={ficha.error} onReintentar={ficha.refetch} />;

  const prestamos = detalle.data?.usuario.prestamos;
  const activos = prestamos?.filter((p) => p.estado !== 'DEVUELTO') ?? [];
  const devueltos = prestamos?.filter((p) => p.estado === 'DEVUELTO') ?? [];
  const errorDetalle = errorDesdeGraphQL(detalle.error);

  return (
    <article className="space-y-8">
      <nav aria-label="Ruta de navegación" className="text-sm text-stone-500">
        <Link to="/usuarios" className="enlace">
          Usuarios
        </Link>{' '}
        <span aria-hidden="true">/</span> {usuario.nombre}
      </nav>

      <header className="space-y-2 rounded-3xl bg-marca-800 px-6 py-8 text-white sm:px-10">
        <p className="rotulo text-marca-200">{usuario.tipo}</p>
        <h1 className="text-4xl font-bold">{usuario.nombre}</h1>
        <p className="text-marca-50">{usuario.correo}</p>
        <p className="flex flex-wrap gap-2 pt-2 text-sm">
          <span className="rounded-full bg-white/15 px-3 py-1">
            {plural(usuario.prestamosActivos, 'préstamo activo', 'préstamos activos')}
          </span>
          <span
            className={`rounded-full px-3 py-1 ${usuario.prestamosAtrasados ? 'bg-red-100 font-semibold text-red-800' : 'bg-white/15'}`}
          >
            {plural(usuario.prestamosAtrasados, 'atrasado', 'atrasados')}
          </span>
        </p>
      </header>

      {detalle.loading && <EsqueletoLista cantidad={2} etiqueta="Cargando préstamos" />}
      {errorDetalle && (
        <EstadoError compacto error={errorDetalle} onReintentar={() => detalle.refetch().catch(() => {})} />
      )}

      {prestamos && (
        <>
          <section aria-labelledby="titulo-prestados" className="space-y-3">
            <h2 id="titulo-prestados" className="text-2xl font-bold">
              Libros prestados
            </h2>
            {activos.length ? (
              <ListaPrestamos prestamos={activos} ver="libro" etiqueta="Libros prestados" />
            ) : (
              <p className="text-stone-600">No tiene libros prestados en este momento.</p>
            )}
          </section>
          <section aria-labelledby="titulo-devueltos" className="space-y-3">
            <h2 id="titulo-devueltos" className="text-2xl font-bold">
              Historial de préstamos
            </h2>
            {devueltos.length ? (
              <ListaPrestamos prestamos={devueltos} ver="libro" etiqueta="Historial de préstamos" historial />
            ) : (
              <p className="text-stone-600">Todavía no ha devuelto libros.</p>
            )}
          </section>
        </>
      )}
    </article>
  );
}

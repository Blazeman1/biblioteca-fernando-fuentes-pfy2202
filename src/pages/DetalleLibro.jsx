import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { DETALLE_LIBRO } from '../api/graphql';
import { errorDesdeGraphQL } from '../api/errores';
import { useLibroQuery } from '../store/bibliotecaApi';
import { useTitulo } from '../hooks/useTitulo';
import BarraCopias from '../components/libros/BarraCopias';
import ListaPrestamos from '../components/prestamos/ListaPrestamos';
import { EsqueletoFicha, EsqueletoLista } from '../components/ui/Esqueletos';
import EstadoError from '../components/ui/EstadoError';
import EstadoVacio from '../components/ui/EstadoVacio';

// /libros/:isbn → ficha (REST) + préstamos en curso e historial (GraphQL).
// Las dos peticiones salen EN PARALELO.
export default function DetalleLibro() {
  const { isbn } = useParams();
  const ficha = useLibroQuery(isbn); //                                    GET  /api/libros/:isbn
  const detalle = useQuery(DETALLE_LIBRO, { variables: { isbn } }); //     POST /graphql
  const libro = ficha.data;
  useTitulo(libro?.titulo ?? 'Libro');

  if (ficha.isLoading) return <EsqueletoFicha etiqueta="Cargando libro" />;
  if (ficha.error) return <EstadoError error={ficha.error} onReintentar={ficha.refetch} />;

  const datos = detalle.data?.libro;
  const errorDetalle = errorDesdeGraphQL(detalle.error);
  const anteriores = datos?.historial.filter((p) => p.estado === 'DEVUELTO') ?? [];

  return (
    <article className="space-y-8">
      <nav aria-label="Ruta de navegación" className="text-sm text-stone-500">
        <Link to="/" className="enlace">
          Catálogo
        </Link>{' '}
        <span aria-hidden="true">/</span>{' '}
        <Link to={`/?genero=${libro.genero}`} className="enlace">
          {libro.generoNombre}
        </Link>{' '}
        <span aria-hidden="true">/</span> {libro.titulo}
      </nav>

      <header className="grid gap-6 rounded-3xl bg-marca-800 px-6 py-8 text-white sm:px-10 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-2">
          <p className="rotulo text-marca-200">{libro.generoNombre}</p>
          <h1 className="text-4xl font-bold leading-tight">{libro.titulo}</h1>
          <p className="text-lg text-marca-50">
            {libro.autor} · {libro.anio}
          </p>
          <p className="text-sm text-marca-100">ISBN {libro.isbn}</p>
        </div>
        <section aria-label="Copias" className="self-center rounded-2xl bg-white p-4 text-stone-900">
          <p className="rotulo mb-2">Copias</p>
          <BarraCopias {...libro} />
        </section>
      </header>

      <section aria-labelledby="titulo-en-curso" className="space-y-3">
        <h2 id="titulo-en-curso" className="text-2xl font-bold">
          Préstamos en curso
        </h2>
        {detalle.loading && <EsqueletoLista cantidad={2} etiqueta="Cargando préstamos" />}
        {errorDetalle && (
          <EstadoError compacto error={errorDetalle} onReintentar={() => detalle.refetch().catch(() => {})} />
        )}
        {datos &&
          (datos.prestamosActivos.length ? (
            <ListaPrestamos prestamos={datos.prestamosActivos} ver="usuario" etiqueta="Préstamos en curso" />
          ) : (
            <EstadoVacio titulo="Todas las copias están en la biblioteca">
              Nadie tiene este libro prestado en este momento.
            </EstadoVacio>
          ))}
      </section>

      {datos && (
        <section aria-labelledby="titulo-historial" className="space-y-3">
          <h2 id="titulo-historial" className="text-2xl font-bold">
            Préstamos anteriores
          </h2>
          {anteriores.length ? (
            <ListaPrestamos prestamos={anteriores} ver="usuario" etiqueta="Préstamos anteriores" historial />
          ) : (
            <p className="text-stone-600">Este libro no tiene préstamos anteriores registrados.</p>
          )}
        </section>
      )}
    </article>
  );
}

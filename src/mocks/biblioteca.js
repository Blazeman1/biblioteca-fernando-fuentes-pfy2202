// LÓGICA DEL BACKEND SIMULADO: convierte los datos en lo que responden las APIs.
// La usan los handlers REST y los resolvers GraphQL, para que ambas APIs
// cuenten siempre lo mismo (las copias prestadas que muestra REST son
// exactamente los préstamos activos que entrega GraphQL).
import { diasEntre, hoyISO, sumarDias } from '../utils/fechas';
import { GENEROS, LIBROS, MAXIMO_POR_GENERO, PRESTAMOS, USUARIOS, nombreGenero, prestamosActivos } from './datos';

// Fecha de referencia ("hoy"). Se puede fijar en las pruebas.
let fechaHoy = null;
export const fijarHoy = (iso) => {
  fechaHoy = iso;
};
export const hoy = () => fechaHoy ?? hoyISO();

// Préstamo con sus fechas reales, su estado y los días que le quedan.
export function materializarPrestamo(p) {
  const fechaPrestamo = sumarDias(hoy(), -p.prestadoHace);
  const fechaDevolucion = sumarDias(fechaPrestamo, p.plazoDias);
  const activo = p.devueltoHace == null;
  const diasRestantes = activo ? diasEntre(hoy(), fechaDevolucion) : null;
  let estado = 'DEVUELTO';
  if (activo) estado = diasRestantes < 0 ? 'ATRASADO' : 'VIGENTE';
  return {
    id: p.id,
    isbn: p.isbn,
    usuarioId: p.usuarioId,
    fechaPrestamo,
    fechaDevolucion,
    fechaDevuelto: activo ? null : sumarDias(hoy(), -p.devueltoHace),
    estado,
    diasRestantes,
  };
}

// Más reciente primero.
const porFechaDesc = (a, b) => b.fechaPrestamo.localeCompare(a.fechaPrestamo) || a.id.localeCompare(b.id);

export const prestamosDeLibro = (isbn, { soloActivos = false } = {}) =>
  PRESTAMOS.filter((p) => p.isbn === isbn && (!soloActivos || p.devueltoHace == null))
    .map(materializarPrestamo)
    .sort(porFechaDesc);

export const prestamosDeUsuario = (usuarioId, { soloActivos = false } = {}) =>
  PRESTAMOS.filter((p) => p.usuarioId === usuarioId && (!soloActivos || p.devueltoHace == null))
    .map(materializarPrestamo)
    .sort(porFechaDesc);

// Libro con sus copias prestadas y disponibles.
export function resumenLibro(libro) {
  const copiasPrestadas = prestamosActivos().filter((p) => p.isbn === libro.isbn).length;
  return {
    isbn: libro.isbn,
    titulo: libro.titulo,
    autor: libro.autor,
    anio: libro.anio,
    genero: libro.genero,
    generoNombre: nombreGenero(libro.genero),
    copias: libro.copias,
    copiasPrestadas,
    copiasDisponibles: libro.copias - copiasPrestadas,
  };
}

const porTitulo = (a, b) => a.titulo.localeCompare(b.titulo, 'es');

// Los libros de un género, por título, como máximo MAXIMO_POR_GENERO.
export function librosDeGenero(generoId) {
  const todos = LIBROS.filter((l) => l.genero === generoId).sort(porTitulo);
  return {
    genero: { id: generoId, nombre: nombreGenero(generoId) },
    total: todos.length,
    libros: todos.slice(0, MAXIMO_POR_GENERO).map(resumenLibro),
  };
}

export const generosConTotales = () =>
  GENEROS.map((g) => ({ ...g, totalLibros: LIBROS.filter((l) => l.genero === g.id).length }));

// Usuario con la cantidad de préstamos activos y atrasados.
export function resumenUsuario(usuario) {
  const activos = prestamosDeUsuario(usuario.id, { soloActivos: true });
  return {
    ...usuario,
    prestamosActivos: activos.length,
    prestamosAtrasados: activos.filter((p) => p.estado === 'ATRASADO').length,
  };
}

// Cifras generales de la biblioteca.
export function estadisticas() {
  const activos = prestamosActivos().map(materializarPrestamo);
  const copias = LIBROS.reduce((t, l) => t + l.copias, 0);
  return {
    titulos: LIBROS.length,
    copias,
    copiasPrestadas: activos.length,
    copiasDisponibles: copias - activos.length,
    usuarios: USUARIOS.length,
    prestamosAtrasados: activos.filter((p) => p.estado === 'ATRASADO').length,
  };
}

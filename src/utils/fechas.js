// FECHAS: funciones puras para los préstamos.
// Las fechas viajan como texto "AAAA-MM-DD" (sin hora ni zona horaria): así un
// préstamo del 10 de diciembre es del 10 de diciembre en cualquier navegador.

const MS_POR_DIA = 24 * 60 * 60 * 1000;

// Date (hora local) → "AAAA-MM-DD".
export function aISO(fecha) {
  const dos = (n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

// "AAAA-MM-DD" → Date a medianoche local.
export function desdeISO(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

// Hoy a medianoche local, como "AAAA-MM-DD".
export const hoyISO = (ahora = new Date()) => aISO(ahora);

// Suma (o resta) días a una fecha "AAAA-MM-DD".
export function sumarDias(texto, dias) {
  const fecha = desdeISO(texto);
  fecha.setDate(fecha.getDate() + dias);
  return aISO(fecha);
}

// Días entre dos fechas "AAAA-MM-DD" (positivo si "hasta" es posterior).
// Math.round absorbe la hora de diferencia de los cambios de horario de verano.
export const diasEntre = (desde, hasta) => Math.round((desdeISO(hasta) - desdeISO(desde)) / MS_POR_DIA);

const formatoFecha = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });

// "2026-12-09" → "9 dic 2026"
export const formatearFecha = (texto) => formatoFecha.format(desdeISO(texto)).replace('.', '');

// Texto del plazo de un préstamo activo según los días que le quedan.
export function describirPlazo(diasRestantes) {
  if (diasRestantes > 1) return `Vence en ${diasRestantes} días`;
  if (diasRestantes === 1) return 'Vence mañana';
  if (diasRestantes === 0) return 'Vence hoy';
  if (diasRestantes === -1) return 'Atrasado 1 día';
  return `Atrasado ${-diasRestantes} días`;
}

// Funciones puras: fechas de los préstamos y búsqueda de texto.
import { aISO, describirPlazo, desdeISO, diasEntre, formatearFecha, hoyISO, sumarDias } from './fechas';
import { coincide, normalizar, plural } from './texto';

describe('fechas', () => {
  it('convierte entre Date y "AAAA-MM-DD" sin zona horaria', () => {
    expect(aISO(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(desdeISO('2026-12-10')).toEqual(new Date(2026, 11, 10));
    expect(hoyISO(new Date(2026, 11, 10, 23, 59))).toBe('2026-12-10');
    expect(hoyISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('suma y resta días cruzando meses y años', () => {
    expect(sumarDias('2026-12-25', 14)).toBe('2027-01-08');
    expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('cuenta los días entre dos fechas (también a través del cambio de horario)', () => {
    expect(diasEntre('2026-12-10', '2026-12-24')).toBe(14);
    expect(diasEntre('2026-12-10', '2026-12-01')).toBe(-9);
    expect(diasEntre('2026-04-01', '2026-04-10')).toBe(9); // Chile cambia de horario en abril
  });

  it('formatea la fecha en español de Chile, sin punto en el mes', () => {
    expect(formatearFecha('2026-12-09')).toBe('9 dic 2026');
    expect(formatearFecha('2027-01-31')).toBe('31 ene 2027');
  });

  it.each([
    [9, 'Vence en 9 días'],
    [1, 'Vence mañana'],
    [0, 'Vence hoy'],
    [-1, 'Atrasado 1 día'],
    [-16, 'Atrasado 16 días'],
  ])('describirPlazo(%i) → "%s"', (dias, texto) => {
    expect(describirPlazo(dias)).toBe(texto);
  });
});

describe('texto', () => {
  it('busca sin importar tildes ni mayúsculas, en cualquiera de los campos', () => {
    expect(normalizar('Martín ÁLVAREZ')).toBe('martin alvarez');
    expect(coincide('garcia', 'Cien años de soledad', 'Gabriel García Márquez')).toBe(true);
    expect(coincide('  ', 'lo que sea')).toBe(true);
    expect(coincide('0001', 978)).toBe(false);
    expect(coincide('neruda', 'Altazor', 'Vicente Huidobro')).toBe(false);
  });

  it('concuerda el plural', () => {
    expect(plural(1, 'libro')).toBe('1 libro');
    expect(plural(0, 'libro')).toBe('0 libros');
    expect(plural(2, 'préstamo activo', 'préstamos activos')).toBe('2 préstamos activos');
  });
});

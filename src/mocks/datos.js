// DATOS DEL BACKEND SIMULADO de la biblioteca "Lecturas para Todos".
// Títulos y autores son obras reales; los ISBN, los usuarios y los préstamos
// son ficticios. Las fechas de los préstamos se guardan RELATIVAS a hoy
// ("prestado hace 5 días, plazo de 14"): así la demostración siempre tiene
// préstamos vigentes y atrasados, sin importar el día en que se abra.

export const GENEROS = [
  { id: 'novela', nombre: 'Novela' },
  { id: 'cuento', nombre: 'Cuento' },
  { id: 'poesia', nombre: 'Poesía' },
  { id: 'ciencia-ficcion', nombre: 'Ciencia ficción' },
  { id: 'fantasia', nombre: 'Fantasía' },
  { id: 'policial', nombre: 'Policial' },
  { id: 'historia', nombre: 'Historia' },
  { id: 'infantil', nombre: 'Infantil y juvenil' },
];

// Máximo de libros que se listan por género (requisito del caso).
export const MAXIMO_POR_GENERO = 10;

// ISBN-13 ficticio con dígito verificador válido (prefijo 978-956: Chile).
export function crearISBN(numero) {
  const base = `97895600${String(numero).padStart(4, '0')}`;
  const suma = [...base].reduce((t, d, i) => t + Number(d) * (i % 2 ? 3 : 1), 0);
  const verificador = (10 - (suma % 10)) % 10;
  return `978-956-00-${String(numero).padStart(4, '0')}-${verificador}`;
}

// [clave, título, autor, año, género, copias]
const CATALOGO = [
  ['cien-anos', 'Cien años de soledad', 'Gabriel García Márquez', 1967, 'novela', 3],
  ['casa-espiritus', 'La casa de los espíritus', 'Isabel Allende', 1982, 'novela', 4],
  ['rayuela', 'Rayuela', 'Julio Cortázar', 1963, 'novela', 2],
  ['pedro-paramo', 'Pedro Páramo', 'Juan Rulfo', 1955, 'novela', 3],
  ['ciudad-perros', 'La ciudad y los perros', 'Mario Vargas Llosa', 1963, 'novela', 2],
  ['coronacion', 'Coronación', 'José Donoso', 1957, 'novela', 2],
  ['tunel', 'El túnel', 'Ernesto Sabato', 1948, 'novela', 2],
  ['detectives', 'Los detectives salvajes', 'Roberto Bolaño', 1998, 'novela', 3],
  ['martin-rivas', 'Martín Rivas', 'Alberto Blest Gana', 1862, 'novela', 5],
  ['quijote', 'Don Quijote de la Mancha', 'Miguel de Cervantes', 1605, 'novela', 2],
  ['orgullo', 'Orgullo y prejuicio', 'Jane Austen', 1813, 'novela', 2],
  ['crimen', 'Crimen y castigo', 'Fiódor Dostoievski', 1866, 'novela', 2],
  ['amor-colera', 'El amor en los tiempos del cólera', 'Gabriel García Márquez', 1985, 'novela', 2],

  ['ficciones', 'Ficciones', 'Jorge Luis Borges', 1944, 'cuento', 3],
  ['llano', 'El llano en llamas', 'Juan Rulfo', 1953, 'cuento', 2],
  ['bestiario', 'Bestiario', 'Julio Cortázar', 1951, 'cuento', 2],
  ['amor-locura', 'Cuentos de amor de locura y de muerte', 'Horacio Quiroga', 1917, 'cuento', 2],
  ['subsole', 'Sub sole', 'Baldomero Lillo', 1907, 'cuento', 1],

  ['veinte-poemas', 'Veinte poemas de amor y una canción desesperada', 'Pablo Neruda', 1924, 'poesia', 3],
  ['desolacion', 'Desolación', 'Gabriela Mistral', 1922, 'poesia', 2],
  ['altazor', 'Altazor', 'Vicente Huidobro', 1931, 'poesia', 1],
  ['antipoemas', 'Poemas y antipoemas', 'Nicanor Parra', 1954, 'poesia', 2],
  ['heraldos', 'Los heraldos negros', 'César Vallejo', 1918, 'poesia', 1],
  ['canto-general', 'Canto general', 'Pablo Neruda', 1950, 'poesia', 2],

  ['fahrenheit', 'Fahrenheit 451', 'Ray Bradbury', 1953, 'ciencia-ficcion', 3],
  ['1984', '1984', 'George Orwell', 1949, 'ciencia-ficcion', 2],
  ['mundo-feliz', 'Un mundo feliz', 'Aldous Huxley', 1932, 'ciencia-ficcion', 2],
  ['cronicas-marcianas', 'Crónicas marcianas', 'Ray Bradbury', 1950, 'ciencia-ficcion', 1],
  ['fundacion', 'Fundación', 'Isaac Asimov', 1951, 'ciencia-ficcion', 2],
  ['morel', 'La invención de Morel', 'Adolfo Bioy Casares', 1940, 'ciencia-ficcion', 1],

  ['hobbit', 'El hobbit', 'J. R. R. Tolkien', 1937, 'fantasia', 3],
  ['terramar', 'Un mago de Terramar', 'Ursula K. Le Guin', 1968, 'fantasia', 2],
  ['interminable', 'La historia interminable', 'Michael Ende', 1979, 'fantasia', 2],
  ['alicia', 'Alicia en el país de las maravillas', 'Lewis Carroll', 1865, 'fantasia', 2],

  ['baskerville', 'El sabueso de los Baskerville', 'Arthur Conan Doyle', 1902, 'policial', 2],
  ['orient-express', 'Asesinato en el Orient Express', 'Agatha Christie', 1934, 'policial', 2],
  ['no-quedo-ninguno', 'Y no quedó ninguno', 'Agatha Christie', 1939, 'policial', 1],
  ['nombre-rosa', 'El nombre de la rosa', 'Umberto Eco', 1980, 'policial', 2],
  ['halcon-maltes', 'El halcón maltés', 'Dashiell Hammett', 1930, 'policial', 1],

  ['historia-chile', 'Historia de Chile 1808-1994', 'Simon Collier y William F. Sater', 1996, 'historia', 2],
  ['venas-abiertas', 'Las venas abiertas de América Latina', 'Eduardo Galeano', 1971, 'historia', 2],
  ['sapiens', 'Sapiens. De animales a dioses', 'Yuval Noah Harari', 2011, 'historia', 2],
  ['ana-frank', 'El diario de Ana Frank', 'Ana Frank', 1947, 'historia', 2],

  ['principito', 'El principito', 'Antoine de Saint-Exupéry', 1943, 'infantil', 3],
  ['papelucho', 'Papelucho', 'Marcela Paz', 1947, 'infantil', 3],
  ['charlie', 'Charlie y la fábrica de chocolate', 'Roald Dahl', 1964, 'infantil', 2],
  ['matilda', 'Matilda', 'Roald Dahl', 1988, 'infantil', 2],
  ['mac', 'Mac, el microbio desconocido', 'Hernán del Solar', 1946, 'infantil', 1],
];

export const LIBROS = CATALOGO.map(([clave, titulo, autor, anio, genero, copias], i) => ({
  clave,
  isbn: crearISBN(i + 1),
  titulo,
  autor,
  anio,
  genero,
  copias,
}));

// Plazo del préstamo en días según el tipo de usuario.
export const PLAZOS = { Estudiante: 14, Docente: 21, Comunidad: 14 };

export const USUARIOS = [
  { id: 'u01', nombre: 'Camila Rojas', tipo: 'Estudiante', correo: 'camila.rojas@correo.cl' },
  { id: 'u02', nombre: 'Matías González', tipo: 'Estudiante', correo: 'matias.gonzalez@correo.cl' },
  { id: 'u03', nombre: 'Valentina Muñoz', tipo: 'Docente', correo: 'valentina.munoz@correo.cl' },
  { id: 'u04', nombre: 'Benjamín Soto', tipo: 'Estudiante', correo: 'benjamin.soto@correo.cl' },
  { id: 'u05', nombre: 'Isidora Contreras', tipo: 'Comunidad', correo: 'isidora.contreras@correo.cl' },
  { id: 'u06', nombre: 'Joaquín Silva', tipo: 'Estudiante', correo: 'joaquin.silva@correo.cl' },
  { id: 'u07', nombre: 'Antonia Martínez', tipo: 'Docente', correo: 'antonia.martinez@correo.cl' },
  { id: 'u08', nombre: 'Tomás Sepúlveda', tipo: 'Estudiante', correo: 'tomas.sepulveda@correo.cl' },
  { id: 'u09', nombre: 'Florencia Morales', tipo: 'Comunidad', correo: 'florencia.morales@correo.cl' },
  { id: 'u10', nombre: 'Vicente Araya', tipo: 'Estudiante', correo: 'vicente.araya@correo.cl' },
  { id: 'u11', nombre: 'Martina Reyes', tipo: 'Estudiante', correo: 'martina.reyes@correo.cl' },
  { id: 'u12', nombre: 'Agustín Espinoza', tipo: 'Docente', correo: 'agustin.espinoza@correo.cl' },
  { id: 'u13', nombre: 'Sofía Herrera', tipo: 'Comunidad', correo: 'sofia.herrera@correo.cl' },
  { id: 'u14', nombre: 'Lucas Navarro', tipo: 'Estudiante', correo: 'lucas.navarro@correo.cl' },
  { id: 'u15', nombre: 'Catalina Torres', tipo: 'Comunidad', correo: 'catalina.torres@correo.cl' },
  { id: 'u16', nombre: 'Diego Castillo', tipo: 'Estudiante', correo: 'diego.castillo@correo.cl' },
];

// Préstamos ACTIVOS: [libro, usuario, prestado hace N días].
// El plazo sale del tipo de usuario; si "prestado hace" lo supera, está atrasado.
const ACTIVOS = [
  ['cien-anos', 'u01', 5],
  ['cien-anos', 'u03', 20], //   Docente: plazo 21 → vence mañana
  ['cien-anos', 'u07', 25], //   Docente: atrasado 4 días
  ['casa-espiritus', 'u02', 3],
  ['rayuela', 'u05', 25], //     Atrasado 11 días
  ['pedro-paramo', 'u04', 2],
  ['pedro-paramo', 'u06', 9],
  ['detectives', 'u08', 10],
  ['martin-rivas', 'u01', 12],
  ['martin-rivas', 'u10', 16], // Atrasado 2 días
  ['quijote', 'u12', 7],
  ['crimen', 'u11', 1],
  ['ficciones', 'u03', 4],
  ['veinte-poemas', 'u09', 13],
  ['veinte-poemas', 'u13', 30], // Atrasado 16 días
  ['desolacion', 'u02', 8],
  ['antipoemas', 'u07', 6],
  ['fahrenheit', 'u06', 11],
  ['fahrenheit', 'u14', 15], //  Atrasado 1 día
  ['1984', 'u04', 20], //        Atrasado 6 días
  ['fundacion', 'u08', 2],
  ['hobbit', 'u10', 5],
  ['hobbit', 'u01', 9],
  ['hobbit', 'u05', 3],
  ['interminable', 'u11', 14], // Vence hoy
  ['baskerville', 'u13', 4],
  ['orient-express', 'u09', 1],
  ['nombre-rosa', 'u12', 22], // Docente: atrasado 1 día
  ['historia-chile', 'u03', 2],
  ['principito', 'u14', 6],
  ['principito', 'u02', 10],
  ['papelucho', 'u06', 4],
  ['matilda', 'u04', 7],
];

// Préstamos YA DEVUELTOS (historial): [libro, usuario, prestado hace, devuelto hace].
const DEVUELTOS = [
  ['rayuela', 'u01', 90, 80],
  ['tunel', 'u01', 60, 50],
  ['ficciones', 'u02', 75, 63],
  ['1984', 'u03', 120, 100],
  ['sapiens', 'u03', 70, 52],
  ['quijote', 'u04', 65, 50],
  ['alicia', 'u05', 45, 33],
  ['principito', 'u05', 100, 95],
  ['mundo-feliz', 'u06', 55, 40],
  ['coronacion', 'u07', 80, 61],
  ['orgullo', 'u08', 50, 38],
  ['canto-general', 'u09', 40, 28],
  ['hobbit', 'u10', 85, 70],
  ['matilda', 'u11', 35, 24],
  ['venas-abiertas', 'u12', 95, 77],
  ['charlie', 'u13', 66, 55],
  ['cien-anos', 'u14', 58, 45],
  ['pedro-paramo', 'u15', 42, 30],
  ['nombre-rosa', 'u15', 110, 92],
  ['papelucho', 'u16', 30, 18],
  ['fahrenheit', 'u16', 75, 60],
];

const porClave = Object.fromEntries(LIBROS.map((l) => [l.clave, l]));
const usuarioPorId = Object.fromEntries(USUARIOS.map((u) => [u.id, u]));

function crearPrestamo([clave, usuarioId, prestadoHace, devueltoHace = null], indice, prefijo) {
  return {
    id: `${prefijo}${String(indice + 1).padStart(3, '0')}`,
    isbn: porClave[clave].isbn,
    usuarioId,
    prestadoHace,
    plazoDias: PLAZOS[usuarioPorId[usuarioId].tipo],
    devueltoHace,
  };
}

export const PRESTAMOS = [
  ...ACTIVOS.map((p, i) => crearPrestamo(p, i, 'p')),
  ...DEVUELTOS.map((p, i) => crearPrestamo(p, i, 'h')),
];

// Consultas que usan tanto la API REST como la GraphQL.
export const buscarLibro = (isbn) => LIBROS.find((l) => l.isbn === isbn) ?? null;
export const buscarUsuario = (id) => usuarioPorId[id] ?? null;
export const nombreGenero = (id) => GENEROS.find((g) => g.id === id)?.nombre ?? null;
export const prestamosActivos = () => PRESTAMOS.filter((p) => p.devueltoHace == null);

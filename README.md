# Lecturas para Todos — Gestión de préstamos de una biblioteca

Evaluación Final Transversal · **Desarrollo Frontend II (PFY2202)** · Semana 9 — Forma B

**Autor:** Fernando Fuentes Allende — Duoc UC

La biblioteca **"Lecturas para Todos"** creció en libros y usuarios, y llevar los préstamos a mano se volvió difícil. Esta aplicación web permite **ver el catálogo por género literario** (con las copias prestadas y disponibles de cada libro, y quién tiene cada copia) y **ver a los usuarios con los libros que tienen prestados** y sus fechas de préstamo y devolución.

![Catálogo de Lecturas para Todos](docs/capturas/01-catalogo.png)

| Capa | Tecnologías | Resultado |
|---|---|---|
| Frontend | HTML, JavaScript, CSS, **React 19**, **React Router 7**, **Redux Toolkit** (react-redux + RTK Query), **Tailwind CSS 3**, Apollo Client 4 | Catálogo por género, ficha de libro, usuarios y ficha de usuario; responsivo de teléfono a escritorio |
| Backend simulado | **MSW 2**: API **REST** (catálogo y usuarios) y API **GraphQL** (préstamos) | Sin servidor real: MSW intercepta las peticiones en el navegador, en Jest y en Cypress |
| Pruebas unitarias | **Jest 30** + **React Testing Library** + MSW | **137 pruebas** · cobertura **99,0 %** de sentencias · **96,8 %** de funciones · **99,6 %** de líneas |
| Pruebas end-to-end | **Cypress 16** + Testing Library para Cypress + Istanbul | **9 pruebas** en 5 archivos · cobertura E2E **85,7 %** de sentencias · **85,4 %** de líneas |
| Calidad | ESLint (con reglas propias) + Prettier + GitHub Actions | Todo se revisa en cada push |

---

## Índice

1. [Puesta en marcha](#1-puesta-en-marcha)
2. [Requisitos del caso y cómo se cumplen](#2-requisitos-del-caso-y-cómo-se-cumplen)
3. [Pauta de evaluación y cómo se cumple](#3-pauta-de-evaluación-y-cómo-se-cumple)
4. [Funcionalidades](#4-funcionalidades)
5. [Arquitectura](#5-arquitectura)
6. [Backend simulado: API REST y API GraphQL](#6-backend-simulado-api-rest-y-api-graphql)
7. [Estado con Redux Toolkit y navegación con React Router](#7-estado-con-redux-toolkit-y-navegación-con-react-router)
8. [Pruebas unitarias (Jest + RTL)](#8-pruebas-unitarias-jest--rtl)
9. [Pruebas end-to-end (Cypress) y su cobertura](#9-pruebas-end-to-end-cypress-y-su-cobertura)
10. [Calidad del código e integración continua](#10-calidad-del-código-e-integración-continua)
11. [Capturas de pantalla](#11-capturas-de-pantalla)

---

## 1. Puesta en marcha

**Requisitos:** Node.js 20 o superior (probado con Node 22 y 24) y npm. Cypress descarga su propio navegador la primera vez.

```bash
git clone https://github.com/Blazeman1/biblioteca-fernando-fuentes-pfy2202.git
cd biblioteca-fernando-fuentes-pfy2202
npm install
npm start               # http://localhost:5173 — la API simulada arranca sola
```

No hay inicio de sesión: la aplicación abre directo en el catálogo, como pide el caso.

### Comandos

| Comando | Qué hace |
|---|---|
| `npm start` | Levanta la aplicación en `http://localhost:5173` |
| `npm test` | Pruebas unitarias (Jest + RTL + MSW) |
| `npm test -- --coverage` | Lo mismo, con el informe de cobertura (`coverage/index.html`) |
| `npm run test:e2e` | Levanta la app instrumentada, corre las 9 pruebas de Cypress sin ventanas, la detiene y escribe la cobertura E2E (`coverage-e2e/index.html`) |
| `npm run cobertura:e2e` | Revisa que la cobertura E2E supere el 50 % |
| `npm run start:e2e` + `npm run cy:open` | Cypress con ventana (en dos terminales), midiendo también la cobertura |
| `npm run lint` / `npm run lint:fix` | ESLint / corrige lo que puede corregir solo |
| `npm run format` / `npm run format:check` | Prettier: da formato / revisa el formato |
| `npm run build` | Compila para producción en `dist/` |
| `npm run verificar` | Todo lo anterior, en orden (lo mismo que GitHub Actions) |

---

## 2. Requisitos del caso y cómo se cumplen

### Requisitos funcionales

| Requisito | Dónde se cumple |
|---|---|
| Visualizar los usuarios junto con los libros que han solicitado en préstamo | **Usuarios** (`/usuarios`): cada usuario con sus libros prestados. **Ficha de usuario** (`/usuarios/:id`): préstamos en curso e historial |
| Guardar el nombre del usuario, el detalle del libro prestado (título, autor, ISBN) y las fechas de préstamo y devolución | Cada préstamo muestra título, autor e ISBN del libro, fecha de **préstamo**, fecha de **devolución** (y, en el historial, la fecha en que se **devolvió**), con su estado: *Vigente*, *Atrasado* o *Devuelto* |
| Filtrar los libros por género literario, mostrando **un máximo de 10 libros por género** | **Catálogo** (`/`): botones por género (Novela, Cuento, Poesía, Ciencia ficción, Fantasía, Policial, Historia, Infantil y juvenil). La API REST entrega como máximo 10 libros por género; *Novela* tiene 13 y la app indica "Mostrando 10 de 13 libros (máximo 10 por género)" |
| Para cada libro: copias **prestadas y disponibles** | Barra de copias y texto ("1 disponible · 2 prestadas de 3") en cada tarjeta y en la ficha del libro |
| Para cada libro: detalles (título, autor, ISBN) | En cada tarjeta del catálogo y en la ficha del libro |
| Para cada libro: los **usuarios que tienen copias prestadas** | Sección "Prestado a" de cada tarjeta (nombre y plazo: "Vence en 9 días", "Atrasado 4 días") y "Préstamos en curso" en la ficha del libro |

### Requisitos no funcionales y alcance

| Requisito | Cumplimiento |
|---|---|
| HTML, JavaScript, CSS, React y **Tailwind CSS** | React 19 con JSX; estilos 100 % Tailwind (`tailwind.config.js` con la paleta propia y `src/index.css` con componentes `@apply`) |
| Comunicación con el backend por **REST y GraphQL**, con backend **mock** | MSW simula ambas APIs (sección 6) |
| Pruebas con **Jest, React Testing Library y Cypress** | Secciones 8 y 9 |
| Sin login: se entra directo a la página principal | La ruta `/` es el catálogo |
| Solo listar información (sin crear, modificar ni eliminar) | Solo hay consultas: `GET` en REST y `query` en GraphQL (sin *mutations*) |
| Diseño definido por el alumno | Nombre, logo (libro abierto en SVG), paleta verde biblioteca y ámbar, tipografía serif de libro para los títulos |
| Cobertura de pruebas unitarias **> 70 %** | **99,0 %** de sentencias, **96,8 %** de funciones, **99,6 %** de líneas (`jest.config.js` exige 90 %) |
| Cobertura de pruebas end-to-end **> 50 %** | **85,7 %** de sentencias y **85,4 %** de líneas del frontend, medidas con Istanbul durante las pruebas de Cypress |

---

## 3. Pauta de evaluación y cómo se cumple

| # | Criterio | Cumplimiento |
|---|---|---|
| 1 | **Configura la navegación y el estado** — React Router y React Redux (15) | **React Router 7**: 5 rutas con un layout común, parámetros (`/libros/:isbn`, `/usuarios/:id`), el género en la URL (`?genero=poesia`), ruta 404 y enlaces entre fichas. **Redux Toolkit + react-redux**: store con un *slice* propio (`filtros`) y la API REST en **RTK Query** (caché, estado de carga y errores en el store). Ver sección 7 |
| 2 | **Framework CSS** responsivo y coherente (10) | **Tailwind CSS** en todo el sitio, con paleta y tipografía propias. Diseñado para teléfono (iPhone X, 375 px), tablet y escritorio: grillas que pasan de 1 a 3 columnas, fila de géneros desplazable, tablas de fechas que se reacomodan. Una prueba E2E verifica que no haya desplazamiento lateral en un teléfono |
| 3 | **Integración con backend mock por REST y GraphQL** (15) | **REST** (RTK Query → `fetch`): cifras, géneros, libros por género con copias, ficha de libro, usuarios. **GraphQL** (Apollo Client): préstamos de varios libros o usuarios en una sola consulta, fichas con historial. Ambos con tiempo máximo, reintentos automáticos y mensajes de error claros. Ver sección 6 |
| 4 | **Pruebas unitarias con cobertura > 70 %** (15) | 137 pruebas de Jest + RTL en 15 archivos, todas pasan: **99,0 / 96,8 / 99,6 %** |
| 5 | **Pruebas end-to-end con cobertura > 50 %** (10) | 9 pruebas de Cypress sobre los flujos principales, todas pasan, con **85,7 %** de cobertura de sentencias medida con Istanbul (`npm run test:e2e`) |
| 6 | **Componente frontend que cumple el caso** (15) | Todos los requisitos funcionales de la sección 2, con estados de carga, vacío y error en cada vista |
| 7 | **Presentación en video** (10) | Video en Kaltura: sistema funcionando, integraciones REST/GraphQL, código de cada componente y ejecución de las pruebas |
| 8 | **Publicación en GitHub con documentación** (10) | Repositorio público con este README: instalación, comandos, arquitectura, APIs, pruebas y capturas |

---

## 4. Funcionalidades

| Vista | Ruta | Qué muestra | Datos |
|---|---|---|---|
| **Catálogo** | `/` · `/?genero=novela` | Cifras de la biblioteca; botones por género con su cantidad de libros; libros agrupados por género (máximo 10 cada uno) con título, autor, año, ISBN, copias prestadas/disponibles y quién tiene cada copia; búsqueda, filtro de disponibilidad y orden | REST + GraphQL |
| **Ficha de libro** | `/libros/:isbn` | Datos del libro, copias, préstamos en curso (usuario, tipo, fechas, estado y plazo) y préstamos anteriores | REST + GraphQL |
| **Usuarios** | `/usuarios` | Totales; cada usuario con tipo, correo, préstamos activos y atrasados, y sus libros prestados (título, autor, ISBN, fecha de préstamo y de devolución, estado); filtros por estado ("Con atrasos", "Sin préstamos"...), tipo y nombre | REST + GraphQL |
| **Ficha de usuario** | `/usuarios/:id` | Datos del usuario, libros prestados e historial de préstamos devueltos | REST + GraphQL |
| **404** | cualquier otra | "Esta página no está en nuestros estantes" | — |

Además:

- **Estados de cada petición:** esqueletos de carga, mensajes vacíos con una salida ("Quitar búsqueda y filtros") y errores explicados según su tipo (servidor, sin conexión, no encontrado...) con botón **Reintentar**. Si solo falla GraphQL, el resto de la página sigue funcionando.
- **Simulador de API** (esquina inferior derecha): cambia cómo responde el backend simulado (normal, lento, intermitente, error 500, sin conexión) para demostrar el manejo de errores.
- **Accesibilidad:** enlace "Saltar al contenido", foco al cambiar de página, roles y nombres accesibles (las pruebas buscan los elementos por ellos), contraste suficiente y textos alternativos.

---

## 5. Arquitectura

```
src/
├── main.jsx                 Arranque: inicia MSW y monta la app
├── App.jsx                  Provider de Redux + ApolloProvider + rutas (React Router)
├── api/
│   ├── rest.js              Cliente REST: fetch con tiempo máximo y reintentos
│   ├── graphql.js           Cliente Apollo y las 4 consultas GraphQL
│   ├── errores.js           ApiError: todo error termina con un "tipo" que la interfaz explica
│   └── transporte.js        Tiempo máximo (8 s) y respaldo si el Service Worker falla
├── store/
│   ├── index.js             configureStore: reducers + middleware de RTK Query
│   ├── bibliotecaApi.js     API REST en RTK Query (7 endpoints)
│   └── filtrosSlice.js      Slice de filtros (catálogo y usuarios) y selectores
├── pages/                   Catalogo, DetalleLibro, Usuarios, DetalleUsuario, NoEncontrado
├── components/
│   ├── libros/              TarjetaLibro, BarraCopias
│   ├── prestamos/           ListaPrestamos
│   ├── layout/              Layout (encabezado, menú, pie), PanelSimulador
│   └── ui/                  EstadoError, EstadoVacio, EstadoPrestamo, Esqueletos, Segmentado
├── hooks/useTitulo.js       Título de la pestaña por página
├── utils/                   fechas.js, texto.js (funciones puras)
└── mocks/                   Backend simulado (sección 6)
```

**Flujo de una página** (por ejemplo, la ficha de un libro): React Router entrega el ISBN de la URL → la página pide **en paralelo** la ficha por REST (`useLibroQuery`, RTK Query) y los préstamos por GraphQL (`useQuery(DETALLE_LIBRO)`, Apollo) → MSW responde ambas → cada sección muestra su propio estado (cargando, datos o error).

---

## 6. Backend simulado: API REST y API GraphQL

El backend no existe: **MSW** (Mock Service Worker) intercepta las peticiones y responde con los datos de `src/mocks/`. Los **mismos handlers** responden en el navegador (Service Worker), en Jest (`msw/node`) y en Cypress.

- `src/mocks/datos.js`: 8 géneros, **48 libros** (obras reales; ISBN ficticios con dígito verificador válido), **16 usuarios** ficticios y **54 préstamos** (33 activos y 21 devueltos). Las fechas se guardan **relativas a hoy** ("prestado hace 5 días, plazo de 14"): la demostración siempre tiene préstamos vigentes y atrasados.
- `src/mocks/biblioteca.js`: la lógica compartida (fechas, estado, copias), para que ambas APIs digan siempre lo mismo.
- `src/mocks/handlers.js` y `src/mocks/esquema.js`: las dos APIs.

### API REST — catálogo y usuarios

| Endpoint | Respuesta |
|---|---|
| `GET /api/resumen` | Cifras: títulos, copias, prestadas, disponibles, usuarios, atrasados |
| `GET /api/generos` | Géneros con su cantidad de libros |
| `GET /api/libros?genero=novela` | `{ genero, total, libros }`: **máximo 10 libros**, por título, cada uno con `copias`, `copiasPrestadas` y `copiasDisponibles`. Género inexistente → 404 |
| `GET /api/libros` | El catálogo agrupado por género (10 como máximo por género) |
| `GET /api/libros/:isbn` | Ficha de un libro (404 si no existe) |
| `GET /api/usuarios` | Usuarios con `prestamosActivos` y `prestamosAtrasados` |
| `GET /api/usuarios/:id` | Un usuario (404 si no existe) |

### API GraphQL — préstamos

GraphQL se usa para lo que es **relacional**: libro → préstamos → usuario, y usuario → préstamos → libro. La consulta pide exactamente los campos que la vista necesita, de varios libros o usuarios en **una sola petición**. El esquema se ejecuta de verdad con `graphql-js`, así que una consulta con un campo inexistente se rechaza como en un servidor real.

```graphql
type Libro    { isbn, titulo, autor, anio, genero, copias, copiasPrestadas, copiasDisponibles,
                prestamosActivos: [Prestamo!]!, historial: [Prestamo!]! }
type Usuario  { id, nombre, tipo, correo, prestamos(soloActivos: Boolean): [Prestamo!]! }
type Prestamo { id, libro: Libro!, usuario: Usuario!, fechaPrestamo, fechaDevolucion,
                fechaDevuelto, estado: EstadoPrestamo!, diasRestantes }
enum EstadoPrestamo { VIGENTE ATRASADO DEVUELTO }
type Query    { libro(isbn), libros(isbns), usuario(id), usuarios(ids) }
```

| Consulta (`src/api/graphql.js`) | Dónde | Qué pide |
|---|---|---|
| `PrestamosDeLibros($isbns)` | Catálogo | Préstamos activos de **todos** los libros listados (hasta 45) en una petición |
| `DetalleLibro($isbn)` | Ficha de libro | Préstamos en curso (usuario y tipo) e historial |
| `PrestamosDeUsuarios($ids)` | Usuarios | Libros prestados (título, autor, ISBN) de los 16 usuarios en una petición |
| `DetalleUsuario($id)` | Ficha de usuario | Todos los préstamos, con el detalle de cada libro |

Apollo guarda los datos en una **caché normalizada** (cada `Libro` por su ISBN, cada `Usuario` y `Prestamo` por su id): volver a una ficha ya vista no repite la petición.

---

## 7. Estado con Redux Toolkit y navegación con React Router

### React Router

```jsx
<Route element={<Layout />}>
  <Route index element={<Catalogo />} />                       // /
  <Route path="libros/:isbn" element={<DetalleLibro />} />     // /libros/978-956-00-0001-9
  <Route path="usuarios" element={<Usuarios />} />             // /usuarios
  <Route path="usuarios/:id" element={<DetalleUsuario />} />   // /usuarios/u07
  <Route path="*" element={<NoEncontrado />} />                // 404
</Route>
```

- El **género elegido va en la URL** (`useSearchParams`): se puede compartir, guardar en favoritos y vuelve con el botón Atrás.
- Las fichas enlazan entre sí (libro → usuario → libro) y tienen ruta de navegación ("Catálogo / Novela / Cien años de soledad").

### Redux Toolkit (react-redux)

```
store
├── filtros                      slice propio (createSlice)
│   ├── catalogo: { busqueda, disponibilidad, orden }
│   └── usuarios: { busqueda, estado, tipo }
└── bibliotecaApi                RTK Query (createApi): respuestas REST con su estado
```

- **Filtros en el store global:** si el usuario filtra "Con atrasos", entra a la ficha de un usuario y vuelve, el filtro sigue ahí. Con `useState` se perdería al desmontar la página. Las páginas los leen con `useSelector` y los cambian con `useDispatch`.
- **RTK Query** guarda cada respuesta REST en el store: dos componentes que piden lo mismo comparten una petición, volver a una página ya vista es instantáneo (5 minutos de caché) y `isLoading`, `error` y `refetch` salen del propio *hook*. Todo se ve en las **Redux DevTools** del navegador.
- Las peticiones las hace el cliente REST propio (`src/api/rest.js`, con tiempo máximo y reintentos); los errores se guardan como objetos simples, porque Redux solo guarda datos serializables.

---

## 8. Pruebas unitarias (Jest + RTL)

```bash
npm test -- --coverage
```

```
Statements   : 99%    ( 596/602 )
Branches     : 95.52% ( 363/380 )
Functions    : 96.76% ( 239/247 )
Lines        : 99.59% ( 486/488 )
Test Suites: 15 passed, 15 total
Tests:       137 passed, 137 total
```

| Archivo | Qué prueba |
|---|---|
| `src/utils/utils.test.js` | Fechas (sumar días, días entre fechas, formato chileno, texto del plazo) y búsqueda sin tildes |
| `src/mocks/mocks.test.js` | Backend simulado: estado y fechas de cada préstamo, nunca más préstamos que copias, máximo 10 por género, ISBN válidos, esquema GraphQL y sus relaciones, simulador de fallas, modo en memoria |
| `src/api/api.test.js` | Integración con ambas APIs: cada endpoint REST y cada consulta GraphQL, 404, reintentos ante 503, error 500, sin conexión, caché de Apollo |
| `src/api/bordes.test.js`, `transporte.test.js` | Casos borde: respuesta no JSON, tiempo agotado, cancelación, respaldo sin Service Worker |
| `src/store/store.test.js` | **Redux**: reducers e inmutabilidad del slice, selectores, store con estado previo, caché de RTK Query y errores serializables |
| `src/pages/Catalogo.test.jsx` | Géneros, máximo 10 por género, copias y prestatarios, una sola consulta GraphQL, género en la URL, 404 de género, búsqueda/disponibilidad/orden (en Redux), filtros que persisten al volver, error 500 y caída solo de GraphQL |
| `src/pages/DetalleLibro.test.jsx` | Ficha con préstamos en curso e historial, libro sin préstamos, ruta de navegación, 404, errores; con **`MockedProvider`** de Apollo para respuestas a medida |
| `src/pages/Usuarios.test.jsx` | Usuarios con sus libros y fechas, filtros por estado (`it.each`), tipo y nombre, persistencia de filtros, errores |
| `src/pages/DetalleUsuario.test.jsx` | Ficha con préstamos e historial, usuario sin préstamos, 404, errores; con `MockedProvider` |
| `src/components/**`, `src/App.test.jsx`, `src/main.test.jsx` | Componentes sueltos, menú, simulador, recorrido completo con `BrowserRouter` y arranque de la app (con y sin Service Worker) |

**Cómo están hechas:**

- **MSW en Node** (`jest/servidor.js`) con los mismos handlers del navegador; `onUnhandledRequest: 'error'` hace fallar una prueba si una petición no tiene respuesta simulada.
- **Fecha fija** para el backend en las pruebas (`jest/constantes.js`): las fechas de préstamo y devolución se pueden comparar exactas.
- **Consultas como un usuario** (`getByRole`, `getByLabelText`) y `userEvent` para clics y escritura; `renderizarApp` (`jest/utilidades.jsx`) monta la app completa con un store de Redux nuevo por prueba.
- `servidor.use(...)` reemplaza un handler en una prueba puntual (por ejemplo, que **solo** GraphQL responda 503).

---

## 9. Pruebas end-to-end (Cypress) y su cobertura

### Cómo ejecutarlas

En un solo comando, sin ventanas (lo que usa GitHub Actions):

```bash
npm run test:e2e        # levanta la app instrumentada, corre Cypress y escribe coverage-e2e/
npm run cobertura:e2e   # revisa que la cobertura E2E supere el 50 %
```

Con la ventana de Cypress, en dos terminales:

```bash
npm run start:e2e       # terminal 1: la app en http://127.0.0.1:5173, instrumentada
npm run cy:open         # terminal 2: E2E Testing → Chrome → elegir un archivo
```

(Con `npm start` en vez de `npm run start:e2e` las pruebas pasan igual, pero sin medir cobertura.)

### Las pruebas

| Archivo (`cypress/e2e/`) | Prueba | Acciones del usuario |
|---|---|---|
| `01-catalogo.cy.js` | Lista los libros por género (máximo 10) con copias y quién los tiene | Abre la app; ve las cifras y los 8 géneros; Novela muestra 10 de 13; elige "Poesía (6)" (queda en la URL) y revisa copias y prestatarios de *Veinte poemas de amor...* |
| | Busca, filtra por disponibilidad y conserva los filtros al volver | Elige "Sin copias disponibles", busca "TOLKIEN", entra a *El hobbit*, vuelve con Atrás (los filtros siguen: Redux), quita los filtros y ordena por "Más recientes" |
| `02-detalle-libro.cy.js` | Copias, quién tiene cada una, historial y enlace a usuarios | Desde Novela abre *Cien años de soledad*: 3 préstamos en curso con estado y plazo, préstamos anteriores; entra a la ficha de Antonia Martínez |
| | La ruta de navegación vuelve al catálogo filtrado | Desde *El hobbit* pulsa "Fantasía" y llega al catálogo con ese género |
| `03-usuarios.cy.js` | Cada usuario con sus libros prestados; filtros | Revisa título, autor, ISBN y fechas de un préstamo; filtra "Con atrasos" (7), tipo "Docente" (2) y busca "agustin" |
| | Ficha de un usuario y vuelta con los filtros intactos | Abre a Agustín Espinoza: 2 libros (uno atrasado) e historial; vuelve y "Con atrasos" sigue activo |
| `04-errores-y-navegacion.cy.js` | Mensaje claro si el servidor falla y recuperación | En el simulador elige "Error 500", va a Usuarios, ve "El servidor tuvo un problema"; vuelve a "Normal" y pulsa *Reintentar* |
| | Libro, usuario o género inexistente y ruta desconocida | Abre un ISBN, un usuario y un género que no existen (404 de la API) y una ruta desconocida; vuelve con "Ir al catálogo" |
| `05-telefono.cy.js` | El recorrido completo en un teléfono, sin desbordes | En pantalla de iPhone X: catálogo → Fantasía → *El hobbit* → Isidora Contreras, sin desplazamiento lateral |

### Cobertura E2E (> 50 %)

```
Statements   : 85.74% ( 355/414 )
Branches     : 75.66% ( 227/300 )
Functions    : 84.02% ( 142/169 )
Lines        : 85.41% ( 287/336 )
```

**Cómo se mide:**

1. `npm run start:e2e` levanta Vite en **modo `cobertura`**: el plugin `vite-plugin-istanbul` instrumenta el código de `src/` (sin las pruebas ni el backend simulado). Cada línea que se ejecuta suma en `window.__coverage__`.
2. `cypress/support/cobertura.js` guarda esos contadores en cada carga de página y, al terminar cada prueba, los envía a Node con `cy.task`.
3. `cypress/cobertura.js` (en `setupNodeEvents`) los acumula y escribe el informe en `coverage-e2e/` (`index.html` navegable, `coverage-summary.json`, `lcov.info`). Al final de `cypress run` imprime la tabla en la terminal.
4. `npm run cobertura:e2e` (`scripts/verificar-cobertura-e2e.js`) falla si la cobertura no supera el 50 %; GitHub Actions lo ejecuta en cada push.

**Buenas prácticas:** consultas de Testing Library para Cypress (`cy.findByRole`...), comandos propios (`abrirCatalogo`, `tarjetaDeLibro`, `elegirEscenario`, `sinDesbordeHorizontal`), sin esperas fijas (`cy.wait(ms)`), datos predecibles gracias a MSW, y un reintento por prueba en CI.

---

## 10. Calidad del código e integración continua

- **ESLint** (`eslint.config.js`): reglas recomendadas de JavaScript, React Hooks y Cypress, más **reglas propias** (`capitalized-comments`, `eqeqeq`, `prefer-const`, `no-var`, `object-shorthand`, `prefer-template`, `no-console`...).
- **Prettier** para el formato; `.vscode/settings.json` corrige con ESLint y da formato al guardar.
- **GitHub Actions** (`.github/workflows/pruebas.yml`), en cada push y pull request: `npm ci` → ESLint → Prettier → Jest con cobertura (umbral 90 %) → Cypress en Chrome → cobertura E2E (> 50 %). Los informes de cobertura quedan como artefactos de cada ejecución.

---

## 11. Capturas de pantalla

| | |
|---|---|
| ![Catálogo filtrado por Novela](docs/capturas/02-catalogo-novela.png) **Novela:** 10 de 13 libros, copias y prestatarios | ![Ficha de libro](docs/capturas/03-ficha-libro.png) **Ficha de libro:** préstamos en curso e historial |
| ![Usuarios](docs/capturas/04-usuarios.png) **Usuarios:** cada uno con sus libros y fechas | ![Ficha de usuario](docs/capturas/05-ficha-usuario.png) **Ficha de usuario:** préstamos e historial |
| ![Error del servidor](docs/capturas/06-error-servidor.png) **Error 500** con *Reintentar* (simulador de API) | ![En un teléfono](docs/capturas/07-telefono.png) **En un teléfono:** diseño responsivo |

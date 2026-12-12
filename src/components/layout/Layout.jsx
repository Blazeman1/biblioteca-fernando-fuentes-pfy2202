import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { MOCK_ACTIVO, estadoMock } from '../../config';
import PanelSimulador from './PanelSimulador';

const claseEnlace = ({ isActive }) =>
  `relative inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors sm:px-3.5 ${
    isActive ? 'bg-white text-marca-800' : 'text-marca-50 hover:bg-marca-700'
  }`;

export default function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const rutaAnterior = useRef(pathname);

  // Al cambiar de página: arriba y foco en el contenido nuevo (accesibilidad).
  useEffect(() => {
    if (rutaAnterior.current !== pathname) {
      window.scrollTo(0, 0);
      mainRef.current?.focus({ preventScroll: true });
    }
    rutaAnterior.current = pathname;
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenido"
        className="absolute -left-[999px] top-2 z-50 rounded bg-marca-800 px-4 py-2 text-white focus:left-4"
      >
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-30 bg-marca-800 text-white shadow">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="inline-flex items-center gap-3">
            <svg aria-hidden="true" viewBox="0 0 32 32" className="h-9 w-9 shrink-0">
              <rect width="32" height="32" rx="8" fill="#0d2921" />
              <path
                d="M16 10.5c-2.6-1.9-6-2.4-9-1.7v13c3-.7 6.4-.2 9 1.7 2.6-1.9 6-2.4 9-1.7v-13c-3-.7-6.4-.2-9 1.7Z"
                fill="#faf7f2"
              />
              <path d="M16 10.5v13" stroke="#c96d0c" strokeWidth="1.6" />
            </svg>
            <span className="leading-tight">
              <strong className="block font-display text-base leading-tight sm:text-xl">Lecturas para Todos</strong>
              <small className="hidden text-marca-100 sm:block">Biblioteca · préstamos y catálogo</small>
            </span>
          </Link>
          <nav aria-label="Principal">
            <ul className="flex items-center gap-1">
              <li>
                <NavLink to="/" end className={claseEnlace}>
                  Catálogo
                </NavLink>
              </li>
              <li>
                <NavLink to="/usuarios" className={claseEnlace}>
                  Usuarios
                </NavLink>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      {estadoMock.modo === 'memoria' && (
        <p className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
          El Service Worker de la API simulada no está disponible en esta carga (pasa en ventanas privadas y, en
          Firefox, a veces al recargar). La app sigue funcionando con la API simulada en memoria.
        </p>
      )}

      <main
        id="contenido"
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6 focus:outline-none sm:pt-8"
      >
        <Outlet />
      </main>

      <footer className="border-t border-fondo-200 px-4 pb-24 pt-6 text-center text-sm text-stone-500 sm:pb-6">
        © {new Date().getFullYear()} Lecturas para Todos · Proyecto académico PFY2202 · Catálogo y usuarios por API
        REST, préstamos por API GraphQL, simuladas con MSW
      </footer>

      {MOCK_ACTIVO && <PanelSimulador />}
    </div>
  );
}

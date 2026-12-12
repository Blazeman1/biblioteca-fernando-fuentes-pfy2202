// Utilidades compartidas por las pruebas de React Testing Library.
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { ApolloProvider } from '@apollo/client/react';
import { crearClienteGraphQL } from '../src/api/graphql';
import { crearStore } from '../src/store';
import { RutasApp } from '../src/App';

/**
 * Monta la aplicación completa en una ruta, como la ve el usuario:
 * Redux (store nuevo) + Apollo (contra MSW) + MemoryRouter + todas las rutas.
 * Devuelve las consultas de RTL, `user` (userEvent) y el `store` para revisar
 * el estado de Redux.
 */
export function renderizarApp(ruta = '/', { store = crearStore() } = {}) {
  const user = userEvent.setup();
  const resultado = render(
    <Provider store={store}>
      <ApolloProvider client={crearClienteGraphQL()}>
        <MemoryRouter initialEntries={[ruta]}>
          <RutasApp />
        </MemoryRouter>
      </ApolloProvider>
    </Provider>
  );
  return { user, store, ...resultado };
}

/** Monta un componente suelto que usa Link (necesita un router). */
export function renderizarConRouter(ui, { ruta = '/' } = {}) {
  const user = userEvent.setup();
  return { user, ...render(<MemoryRouter initialEntries={[ruta]}>{ui}</MemoryRouter>) };
}

// ISBN de algunos libros del backend simulado (ver src/mocks/datos.js).
export const ISBN = {
  cienAnos: '978-956-00-0001-9', //      Novela, 3 copias, las 3 prestadas
  ciudadPerros: '978-956-00-0005-7', //  Novela, nunca prestado
  coronacion: '978-956-00-0006-4', //    Novela, sin préstamos activos (1 devuelto)
  rayuela: '978-956-00-0003-3', //       Novela, 1 préstamo atrasado + 1 devuelto
  hobbit: '978-956-00-0031-6', //        Fantasía, 3 copias, las 3 prestadas
  noExiste: '978-956-00-9999-0',
};

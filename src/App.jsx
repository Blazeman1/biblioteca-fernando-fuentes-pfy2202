import { useState } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ApolloProvider } from '@apollo/client/react';
import { crearClienteGraphQL } from './api/graphql';
import { crearStore } from './store';
import Layout from './components/layout/Layout';
import Catalogo from './pages/Catalogo';
import DetalleLibro from './pages/DetalleLibro';
import Usuarios from './pages/Usuarios';
import DetalleUsuario from './pages/DetalleUsuario';
import NoEncontrado from './pages/NoEncontrado';

// Rutas del sitio (React Router):
//   /                 Catálogo por género (?genero=poesia)
//   /libros/:isbn     Ficha de un libro: copias y préstamos
//   /usuarios         Usuarios con sus libros prestados
//   /usuarios/:id     Ficha de un usuario: préstamos e historial
//   *                 404
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

// El árbol de rutas, separado del router: la app lo monta dentro de
// BrowserRouter y las pruebas dentro de MemoryRouter (con la ruta que quieran).
export function RutasApp() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Catalogo />} />
        <Route path="libros/:isbn" element={<DetalleLibro />} />
        <Route path="usuarios" element={<Usuarios />} />
        <Route path="usuarios/:id" element={<DetalleUsuario />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  // Un store de Redux y un cliente de Apollo por aplicación (useState: se crean una vez).
  const [store] = useState(crearStore);
  const [clienteGraphQL] = useState(crearClienteGraphQL);

  return (
    <Provider store={store}>
      <ApolloProvider client={clienteGraphQL}>
        <BrowserRouter basename={basename}>
          <RutasApp />
        </BrowserRouter>
      </ApolloProvider>
    </Provider>
  );
}

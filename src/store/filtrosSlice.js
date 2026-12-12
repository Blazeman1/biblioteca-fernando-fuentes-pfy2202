// FILTROS DE LAS LISTAS (slice de Redux Toolkit).
// Viven en el store global y no en cada página: si el usuario filtra los
// usuarios "con atrasos", entra a una ficha y vuelve, el filtro sigue ahí.
// (El género del catálogo va en la URL, ?genero=poesia, para poder compartirlo.)
import { createSlice } from '@reduxjs/toolkit';

export const estadoInicial = {
  catalogo: { busqueda: '', disponibilidad: 'todos', orden: 'titulo' },
  usuarios: { busqueda: '', estado: 'todos', tipo: 'todos' },
};

const filtrosSlice = createSlice({
  name: 'filtros',
  initialState: estadoInicial,
  reducers: {
    // Immer permite "mutar" el borrador: Redux Toolkit genera el estado nuevo.
    filtrarCatalogo(estado, { payload }) {
      Object.assign(estado.catalogo, payload);
    },
    limpiarFiltrosCatalogo(estado) {
      estado.catalogo = estadoInicial.catalogo;
    },
    filtrarUsuarios(estado, { payload }) {
      Object.assign(estado.usuarios, payload);
    },
    limpiarFiltrosUsuarios(estado) {
      estado.usuarios = estadoInicial.usuarios;
    },
  },
});

export const { filtrarCatalogo, limpiarFiltrosCatalogo, filtrarUsuarios, limpiarFiltrosUsuarios } =
  filtrosSlice.actions;
export default filtrosSlice.reducer;

// Selectores: cómo leen las páginas el estado.
export const seleccionarFiltrosCatalogo = (estado) => estado.filtros.catalogo;
export const seleccionarFiltrosUsuarios = (estado) => estado.filtros.usuarios;
export const hayFiltrosCatalogo = (estado) =>
  JSON.stringify(estado.filtros.catalogo) !== JSON.stringify(estadoInicial.catalogo);
export const hayFiltrosUsuarios = (estado) =>
  JSON.stringify(estado.filtros.usuarios) !== JSON.stringify(estadoInicial.usuarios);

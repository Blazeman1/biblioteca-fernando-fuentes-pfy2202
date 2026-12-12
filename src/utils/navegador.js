// Acciones del navegador en una función propia: en las pruebas se reemplaza
// con jest.mock (jsdom no permite simular window.location.reload).
export const recargarPagina = () => window.location.reload();

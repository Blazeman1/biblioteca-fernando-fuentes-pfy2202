import { useEffect } from 'react';

// Actualiza el título de la pestaña del navegador.
export function useTitulo(titulo) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · Lecturas para Todos` : 'Lecturas para Todos · Biblioteca';
  }, [titulo]);
}

// Normaliza para buscar sin importar tildes ni mayúsculas ("garcia" encuentra "García").
export const normalizar = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const coincide = (busqueda, ...campos) => {
  const buscado = normalizar(busqueda.trim());
  return !buscado || campos.some((campo) => normalizar(String(campo)).includes(buscado));
};

export const plural = (n, singular, varios = `${singular}s`) => `${n} ${n === 1 ? singular : varios}`;

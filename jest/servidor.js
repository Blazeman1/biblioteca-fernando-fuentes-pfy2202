// Servidor MSW para Node: los MISMOS handlers REST y GraphQL de src/mocks,
// que en el navegador atiende el Service Worker.
import { setupServer } from 'msw/node';
import { handlers } from '../src/mocks/handlers';

export const servidor = setupServer(...handlers);

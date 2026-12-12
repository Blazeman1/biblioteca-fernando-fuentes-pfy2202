// Casos borde de los clientes REST y GraphQL.
import { http, HttpResponse } from 'msw';
import { ServerParseError } from '@apollo/client';
import { servidor } from '../../jest/servidor';
import { ApiError, errorDesdeGraphQL } from './errores';
import { configurarREST, conReintentos, obtenerJSON } from './rest';
import { fetchConTiempo, usarTransporte } from './transporte';

describe('cliente REST', () => {
  afterEach(() => configurarREST({ baseUrl: '/api' }));

  it('una respuesta 200 que no es JSON es un error de formato', async () => {
    servidor.use(http.get('*/api/raro', () => HttpResponse.text('<html>no soy JSON</html>')));
    await expect(obtenerJSON('/raro')).rejects.toMatchObject({ tipo: 'formato', status: 200 });
  });

  it('un 4xx sin cuerpo JSON se informa con su código', async () => {
    servidor.use(http.get('*/api/prohibido', () => new HttpResponse(null, { status: 403 })));
    await expect(obtenerJSON('/prohibido')).rejects.toMatchObject({
      tipo: 'cliente',
      message: 'El servidor respondió con el código 403.',
    });
  });

  it('se puede apuntar a otro servidor', async () => {
    configurarREST({ baseUrl: 'http://localhost/api' });
    expect(await obtenerJSON('/generos')).toHaveLength(8);
  });

  it('conReintentos no reintenta errores que no son de la API', async () => {
    const tarea = jest.fn(() => Promise.reject(new Error('bug')));
    await expect(conReintentos(tarea)).rejects.toThrow('bug');
    expect(tarea).toHaveBeenCalledTimes(1);
  });
});

describe('transporte con tiempo máximo', () => {
  // Un servidor que nunca responde, pero que respeta la cancelación.
  const servidorMudo = (_url, { signal }) =>
    new Promise((_, rechazar) => {
      const cancelar = () => rechazar(new DOMException('cancelada', 'AbortError'));
      if (signal.aborted) cancelar(); // Como fetch: una señal ya cancelada rechaza al tiro
      signal.addEventListener('abort', cancelar);
    });

  it('corta la petición al agotarse el tiempo', async () => {
    usarTransporte(servidorMudo);
    await expect(fetchConTiempo('/api/generos', {}, 30)).rejects.toMatchObject({
      tipo: 'tiempo',
      message: 'El servidor no respondió en 0.03 segundos.',
    });
  });

  it('respeta una cancelación de quien llama (antes o durante la petición)', async () => {
    usarTransporte(servidorMudo);
    const antes = new AbortController();
    antes.abort();
    await expect(fetchConTiempo('/x', { signal: antes.signal })).rejects.toMatchObject({ name: 'AbortError' });

    const durante = new AbortController();
    const promesa = fetchConTiempo('/x', { signal: durante.signal });
    durante.abort();
    await expect(promesa).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('errores', () => {
  it('solo reintenta fallas transitorias', () => {
    expect(new ApiError('servidor', 'x').reintentable).toBe(true);
    expect(new ApiError('red', 'x').reintentable).toBe(true);
    expect(new ApiError('no-encontrado', 'x').reintentable).toBe(false);
  });

  it('traduce los errores de Apollo', () => {
    expect(errorDesdeGraphQL(null)).toBeNull();
    const propio = new ApiError('tiempo', 'x');
    expect(errorDesdeGraphQL(propio)).toBe(propio);
    const parse = new ServerParseError(new Error('JSON inválido'), {
      response: new Response('basura', { status: 200 }),
      bodyText: 'basura',
    });
    expect(errorDesdeGraphQL(parse)).toMatchObject({ tipo: 'formato' });
    expect(errorDesdeGraphQL(new Error('otra cosa'))).toMatchObject({ tipo: 'red' });
  });
});

import { describe, it, expect, afterEach, vi } from 'vitest';
import { TIPO_OFERTA } from '@buscador/shared/constants';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { PaginaDetalleTitulo } from './PaginaDetalleTitulo.jsx';
import { PlataformasPropiasContext } from '../../contexts/plataformasPropias/PlataformasPropiasContext.js';
import { RegionProvider } from '../../contexts/region/RegionProvider.jsx';
import { SessionContext } from '../../contexts/session/SessionContext.js';

const SIN_SESION = { user: null, loading: false };
const CON_SESION = { user: { id: 'u1', email: 'ana@mail.com' }, loading: false };

function plataformasPropias(ids = [], overrides = {}) {
  return { seleccionadas: new Set(ids), loading: false, error: '', ...overrides };
}

const detallePelicula = {
  tmdbId: 1,
  tipo: 'pelicula',
  nombre: 'Dune',
  sinopsis: 'En un futuro lejano...',
  posterUrl: 'https://image.tmdb.org/t/p/w500/dune.jpg',
  anio: 2021,
  puntuacion: 8.1,
};

function renderDetalle(
  path = '/titulos/pelicula/1',
  state,
  { sesion = SIN_SESION, propias = plataformasPropias() } = {},
) {
  return render(
    <SessionContext.Provider value={sesion}>
      <PlataformasPropiasContext.Provider value={propias}>
        <RegionProvider>
          <MemoryRouter initialEntries={[{ pathname: path, state }]}>
            <Routes>
              <Route path="/" element={<p>Resultados de la búsqueda</p>} />
              <Route path="/titulos/:tipo/:tmdbId" element={<PaginaDetalleTitulo />} />
            </Routes>
          </MemoryRouter>
        </RegionProvider>
      </PlataformasPropiasContext.Provider>
    </SessionContext.Provider>,
  );
}

function respuestaDisponibilidad(region = 'AR', plataformas = []) {
  return {
    region,
    ofertas: plataformas.length ? [{ tipoOferta: TIPO_OFERTA.SUSCRIPCION, plataformas }] : [],
    enlaceTmdb: null,
  };
}

function configurarFetch(
  data = detallePelicula,
  disponibilidad = respuestaDisponibilidad(),
  regionDetectada = { region: 'AR', source: 'ip' },
  { puntuaciones = null, similares = [], verificacionIncompleta = false } = {},
) {
  const fetchMock = vi.fn().mockImplementation((url) => {
    const urlStr = url.toString();
    if (urlStr.includes('/puntuaciones')) {
      return Promise.resolve({ ok: true, json: async () => ({ data: { puntuaciones } }) });
    }
    if (urlStr.includes('/similares')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: { titulos: similares, verificacionIncompleta } }),
      });
    }
    if (urlStr.includes('/api/watchlist/')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: { agregado: false } }),
      });
    }
    if (urlStr.includes('/disponibilidad')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: disponibilidad }),
      });
    }
    if (urlStr.includes('/region')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: regionDetectada }),
      });
    }
    return Promise.resolve({
      ok: true,
      json: async () => ({ data }),
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function respuestaHttp(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

function configurarFetchWatchlist({ fallarAlta = false } = {}) {
  let agregado = false;
  const fetchMock = vi.fn((input, options = {}) => {
    const url = new URL(input.toString());
    const method = options.method ?? 'GET';

    if (url.pathname === '/api/watchlist/pelicula/1') {
      if (method === 'GET') {
        return Promise.resolve(respuestaHttp({ data: { agregado } }));
      }
      if (method === 'PUT') {
        agregado = true;
        if (fallarAlta) {
          return Promise.resolve(
            respuestaHttp(
              { error: { code: 'DATABASE', message: 'No se pudo agregar el título' } },
              500,
            ),
          );
        }
        return Promise.resolve(respuestaHttp(null, 204));
      }
      if (method === 'DELETE') {
        agregado = false;
        return Promise.resolve(respuestaHttp(null, 204));
      }
    }

    if (url.pathname === '/api/region') {
      return Promise.resolve(respuestaHttp({ data: { region: 'AR', source: 'ip' } }));
    }
    if (url.pathname === '/api/titulos/pelicula/1/disponibilidad') {
      return Promise.resolve(respuestaHttp({ data: respuestaDisponibilidad() }));
    }
    if (url.pathname === '/api/titulos/pelicula/1/puntuaciones') {
      return Promise.resolve(respuestaHttp({ data: { puntuaciones: null } }));
    }
    if (url.pathname === '/api/titulos/pelicula/1') {
      return Promise.resolve(respuestaHttp({ data: detallePelicula }));
    }

    throw new Error(`Solicitud inesperada: ${method} ${url.pathname}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

function buscarListaSuscripcion() {
  return screen.findByRole('list', { name: 'Plataformas disponibles: Suscripción' });
}

async function abrirSelectorRegiones() {
  fireEvent.click(await screen.findByRole('button', { name: /Agregar región/ }));
}

describe('PaginaDetalleTitulo', () => {
  it('agrega y quita el título de la watchlist desde el detalle', async () => {
    const fetchMock = configurarFetchWatchlist();

    renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

    fireEvent.click(await screen.findByRole('button', { name: 'Agregar a mi watchlist' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Quitar de mi watchlist' }));

    expect(
      await screen.findByRole('button', { name: 'Agregar a mi watchlist' }),
    ).toBeInTheDocument();
    const solicitudesWatchlist = fetchMock.mock.calls
      .filter(([input]) => new URL(input.toString()).pathname === '/api/watchlist/pelicula/1')
      .map(([, options]) => options.method ?? 'GET');
    expect(solicitudesWatchlist).toEqual(['GET', 'PUT', 'DELETE']);
  });

  it('sin sesión, el marcador de la watchlist lleva a iniciar sesión', async () => {
    configurarFetch();

    renderDetalle();

    expect(
      await screen.findByRole('link', { name: 'Iniciá sesión para guardar este título' }),
    ).toHaveAttribute('href', '/iniciar-sesion');
    expect(screen.queryByRole('button', { name: /watchlist/ })).not.toBeInTheDocument();
  });

  it('muestra el estado persistido si falla el alta pero la API confirma que se guardó', async () => {
    const fetchMock = configurarFetchWatchlist({ fallarAlta: true });

    renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });
    fireEvent.click(await screen.findByRole('button', { name: 'Agregar a mi watchlist' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo agregar el título');
    expect(screen.getByRole('alert')).toHaveTextContent('Estado guardado: está en tu watchlist.');
    expect(screen.getByRole('button', { name: 'Quitar de mi watchlist' })).toBeInTheDocument();
    const solicitudesDeEstado = fetchMock.mock.calls.filter(
      ([input, options]) =>
        new URL(input.toString()).pathname === '/api/watchlist/pelicula/1' &&
        (options.method ?? 'GET') === 'GET',
    );
    expect(solicitudesDeEstado).toHaveLength(2);
  });

  it('muestra la información principal del título', async () => {
    const fetchMock = configurarFetch();

    renderDetalle();

    expect(await screen.findByRole('heading', { level: 1, name: 'Dune' })).toBeInTheDocument();
    expect(screen.getByText('(2021)')).toBeInTheDocument();
    expect(screen.getByText('En un futuro lejano...')).toBeInTheDocument();
    const [terminoTmdb] = screen.getAllByRole('term');
    const [puntuacionTmdb] = screen.getAllByRole('definition');
    expect(terminoTmdb).toHaveTextContent('Puntuación en TMDB');
    expect(puntuacionTmdb).toHaveTextContent('8.1/10');
    expect(screen.getByRole('img', { name: 'Póster de Dune' })).toHaveAttribute(
      'src',
      detallePelicula.posterUrl,
    );
    expect(fetchMock.mock.calls[0][0].toString()).toContain('/api/titulos/pelicula/1');
  });

  it('usa la región detectada por IP y espera a conocerla antes de consultar disponibilidad', async () => {
    let resolverRegion;
    const fetchMock = vi.fn((url) => {
      const urlStr = url.toString();
      if (urlStr.includes('/region')) {
        return new Promise((resolve) => {
          resolverRegion = resolve;
        });
      }
      if (urlStr.includes('/disponibilidad')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: respuestaDisponibilidad('BR') }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: detallePelicula }),
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    renderDetalle();

    expect(await screen.findByRole('heading', { level: 1, name: 'Dune' })).toBeInTheDocument();
    expect(screen.getByText('Detectando región...')).toHaveAttribute('role', 'status');
    expect(fetchMock.mock.calls.every(([url]) => !url.toString().includes('/disponibilidad'))).toBe(
      true,
    );

    await waitFor(() => expect(resolverRegion).toBeDefined());
    await act(async () => {
      resolverRegion({
        ok: true,
        json: async () => ({ data: { region: 'BR', source: 'ip' } }),
      });
    });

    await waitFor(() => {
      const disponibilidadRequest = fetchMock.mock.calls.find(([url]) =>
        url.toString().includes('/disponibilidad'),
      );
      expect(disponibilidadRequest).toBeDefined();
      expect(new URL(disponibilidadRequest[0]).searchParams.get('region')).toBe('BR');
    });
    expect(screen.getByLabelText('Región de disponibilidad: BR')).toBeInTheDocument();
  });

  it('avisa cuando usa la región predeterminada porque no pudo detectar la región por IP', async () => {
    configurarFetch(detallePelicula, respuestaDisponibilidad(), {
      region: 'AR',
      source: 'default',
    });

    renderDetalle();

    expect(
      await screen.findByText(
        'No pudimos detectar tu región. Mostramos la región predeterminada AR.',
      ),
    ).toBeInTheDocument();
  });

  it('muestra el estado de carga', async () => {
    let resolver;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockReturnValue(
        new Promise((resolve) => {
          resolver = resolve;
        }),
      ),
    );

    renderDetalle();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando detalle del título...');

    resolver({
      ok: true,
      json: async () => ({ data: detallePelicula }),
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Dune' })).toBeInTheDocument();
  });

  it('muestra el error de la API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          error: { code: 'EXTERNAL_SERVICE', message: 'No se pudo consultar TMDB' },
        }),
      }),
    );

    renderDetalle();

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo consultar TMDB');
  });

  it('muestra la página de no encontrado cuando la API devuelve NOT_FOUND', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url) => {
        const urlStr = url.toString();
        if (urlStr.includes('/region')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ data: { region: 'AR', source: 'ip' } }),
          });
        }
        if (urlStr.includes('/disponibilidad')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ data: respuestaDisponibilidad() }),
          });
        }
        return Promise.resolve({
          ok: false,
          json: async () => ({
            error: { code: 'NOT_FOUND', message: 'No se encontró el título solicitado' },
          }),
        });
      }),
    );

    renderDetalle('/titulos/pelicula/999');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Página no encontrada' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('muestra mensajes explícitos para los campos faltantes', async () => {
    configurarFetch({
      tmdbId: 3,
      tipo: 'pelicula',
      nombre: null,
      sinopsis: null,
      posterUrl: null,
      anio: null,
      puntuacion: null,
    });

    renderDetalle('/titulos/pelicula/3');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Título no disponible' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Sin imagen disponible')).toBeInTheDocument();
    expect(screen.getByText('Sinopsis no disponible')).toBeInTheDocument();
    expect(screen.getByText('Puntuación no disponible')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reparto y equipo/ })).not.toBeInTheDocument();
  });

  it('aborta la consulta anterior al navegar rápidamente a otro título', async () => {
    let llamada = 0;
    let resolverSegundoTitulo;
    const señales = [];
    const fetchMock = vi.fn((url, options) => {
      const urlStr = url?.toString() ?? '';
      if (urlStr.includes('/region')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: { region: 'AR', source: 'ip' } }),
        });
      }
      if (urlStr.includes('/disponibilidad')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: respuestaDisponibilidad() }),
        });
      }

      llamada += 1;
      señales.push(options?.signal);

      if (llamada === 1) {
        return new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () => {
            const error = new Error('Request abortado');
            error.name = 'AbortError';
            reject(error);
          });
        });
      }

      return new Promise((resolve) => {
        resolverSegundoTitulo = resolve;
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    function CambiarTitulo() {
      const navigate = useNavigate();
      return (
        <button type="button" onClick={() => navigate('/titulos/serie/2')}>
          Ver otro título
        </button>
      );
    }

    render(
      <SessionContext.Provider value={SIN_SESION}>
        <PlataformasPropiasContext.Provider value={plataformasPropias()}>
          <RegionProvider>
            <MemoryRouter initialEntries={['/titulos/pelicula/1']}>
              <Routes>
                <Route
                  path="/titulos/:tipo/:tmdbId"
                  element={
                    <>
                      <PaginaDetalleTitulo />
                      <CambiarTitulo />
                    </>
                  }
                />
              </Routes>
            </MemoryRouter>
          </RegionProvider>
        </PlataformasPropiasContext.Provider>
      </SessionContext.Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ver otro título' }));

    await waitFor(() => expect(llamada).toBe(2));
    expect(señales[0].aborted).toBe(true);

    resolverSegundoTitulo({
      ok: true,
      json: async () => ({
        data: { ...detallePelicula, tmdbId: 2, tipo: 'serie', nombre: 'The Office' },
      }),
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'The Office' }),
    ).toBeInTheDocument();
  });

  describe('Ficha ampliada del título', () => {
    const fichaSerie = {
      tmdbId: 2,
      tipo: 'serie',
      nombre: 'Marea alta',
      sinopsis: 'Una familia de pescadores...',
      posterUrl: null,
      anio: 2024,
      puntuacion: 8.1,
      generos: ['Drama', 'Suspenso'],
      paises: ['AR'],
      duracionMinutos: 52,
      temporadas: 3,
      episodios: 24,
      clasificacion: '16',
      equipo: [{ id: 10, nombre: 'Lucía Ferraro', funciones: ['creacion', 'direccion'] }],
      reparto: [
        { id: 20, nombre: 'Ana Ríos', personaje: 'Marina' },
        { id: 21, nombre: 'Juan Paz', personaje: null },
      ],
    };

    function similar(tmdbId, plataformas = []) {
      return {
        tmdbId,
        tipo: 'serie',
        nombre: `Serie ${tmdbId}`,
        anio: 2022,
        posterUrl: null,
        puntuacion: 7.5,
        plataformas,
      };
    }

    function solicitudes(fetchMock, fragmento) {
      return fetchMock.mock.calls.filter(([url]) => url.toString().includes(fragmento));
    }

    it('muestra géneros, clasificación, país, duración, temporadas y quién la creó', async () => {
      configurarFetch(fichaSerie);

      renderDetalle('/titulos/serie/2');

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Marea alta' }),
      ).toBeInTheDocument();
      expect(screen.getByText('Drama')).toBeInTheDocument();
      expect(screen.getByText('Suspenso')).toBeInTheDocument();
      expect(screen.getByText('Clasificación:', { exact: false }).parentElement).toHaveTextContent(
        'Clasificación: 16',
      );
      expect(screen.getByText('Argentina')).toBeInTheDocument();
      expect(screen.getByText('52 min por episodio')).toBeInTheDocument();
      expect(screen.getByText('3 temporadas')).toBeInTheDocument();
      expect(screen.getByText('24 episodios')).toBeInTheDocument();
      expect(screen.getByText('Creada por', { exact: false })).toHaveTextContent(
        'Creada por Lucía Ferraro',
      );
    });

    it('muestra las puntuaciones de IMDb y Rotten Tomatoes con su atribución', async () => {
      configurarFetch(fichaSerie, respuestaDisponibilidad(), undefined, {
        puntuaciones: [
          { fuente: 'imdb', valor: 8.3 },
          { fuente: 'rotten_tomatoes', valor: 92 },
        ],
      });

      renderDetalle('/titulos/serie/2');

      expect(await screen.findByText('Puntuación en IMDb')).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Puntuaciones' })).toBeInTheDocument();
      const definiciones = screen.getAllByRole('definition');
      expect(definiciones.map((definicion) => definicion.textContent)).toEqual([
        '8.1/10',
        '8.3/10',
        '92%',
      ]);
      expect(screen.getByText('Puntuación en Rotten Tomatoes')).toBeInTheDocument();
      expect(
        screen.getByText('Puntuaciones de IMDb y Rotten Tomatoes vía MDBList.'),
      ).toBeInTheDocument();
    });

    it('atribuye a MDBList solo las fuentes que llegaron', async () => {
      configurarFetch(fichaSerie, respuestaDisponibilidad(), undefined, {
        puntuaciones: [{ fuente: 'imdb', valor: 8.3 }],
      });

      renderDetalle('/titulos/serie/2');

      expect(await screen.findByText('Puntuaciones de IMDb vía MDBList.')).toBeInTheDocument();
      expect(screen.queryByText(/Rotten Tomatoes/)).not.toBeInTheDocument();
    });

    it('muestra solo la puntuación de TMDB si no se pudieron consultar las externas', async () => {
      configurarFetch(fichaSerie);

      renderDetalle('/titulos/serie/2');

      await screen.findByRole('heading', { level: 1, name: 'Marea alta' });
      await waitFor(() => expect(screen.getAllByRole('term')).toHaveLength(1));
      expect(screen.queryByText(/vía MDBList/)).not.toBeInTheDocument();
    });

    it('lista el reparto y el equipo con su rol al abrir la sección', async () => {
      configurarFetch(fichaSerie);

      renderDetalle('/titulos/serie/2');
      fireEvent.click(await screen.findByRole('button', { name: /Reparto y equipo/ }));

      const lista = screen.getByRole('list', { name: 'Reparto y equipo' });
      expect(within(lista).getByText('Lucía Ferraro')).toBeInTheDocument();
      expect(within(lista).getByText('Creación · Dirección')).toBeInTheDocument();
      expect(within(lista).getByText('Marina')).toBeInTheDocument();
      expect(within(lista).getByText('Reparto')).toBeInTheDocument();
    });

    it('pide los similares recién al abrir la sección y con la región detectada', async () => {
      const fetchMock = configurarFetch(fichaSerie, respuestaDisponibilidad(), undefined, {
        similares: [similar(5)],
      });

      renderDetalle('/titulos/serie/2');
      const boton = await screen.findByRole('button', { name: /Títulos similares/ });
      expect(boton).toHaveTextContent('Si te gustó Marea alta');
      expect(solicitudes(fetchMock, '/similares')).toHaveLength(0);

      fireEvent.click(boton);

      const enlace = await screen.findByRole('link', { name: 'Ver detalle de Serie 5' });
      expect(enlace).toHaveAttribute('href', '/titulos/serie/5');
      const [[url]] = solicitudes(fetchMock, '/similares');
      expect(new URL(url).searchParams.get('region')).toBe('AR');
    });

    it('marca en cada similar solo las plataformas propias', async () => {
      configurarFetch(fichaSerie, respuestaDisponibilidad(), undefined, {
        similares: [
          similar(5, [
            { id: 1, tmdbProviderId: 8, nombre: 'Netflix', logoPath: null },
            { id: 2, tmdbProviderId: 119, nombre: 'Prime Video', logoPath: null },
          ]),
        ],
      });

      renderDetalle('/titulos/serie/2', undefined, {
        sesion: CON_SESION,
        propias: plataformasPropias([1]),
      });
      fireEvent.click(await screen.findByRole('button', { name: /Títulos similares/ }));

      expect(
        await screen.findByRole('link', { name: 'Ver detalle de Serie 5, disponible en Netflix' }),
      ).toBeInTheDocument();
    });

    it('muestra el resto de los similares con «Ver más» sin volver a consultar', async () => {
      const fetchMock = configurarFetch(fichaSerie, respuestaDisponibilidad(), undefined, {
        similares: Array.from({ length: 8 }, (_, indice) => similar(100 + indice)),
      });

      renderDetalle('/titulos/serie/2');
      fireEvent.click(await screen.findByRole('button', { name: /Títulos similares/ }));

      const lista = await screen.findByRole('list', { name: 'Títulos similares' });
      expect(within(lista).getAllByRole('link')).toHaveLength(6);

      fireEvent.click(screen.getByRole('button', { name: 'Ver más (2)' }));

      expect(within(lista).getAllByRole('link')).toHaveLength(8);
      expect(screen.getByRole('button', { name: 'Ver menos' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      expect(solicitudes(fetchMock, '/similares')).toHaveLength(1);
    });

    it('no vuelve a consultar los similares al cerrar y reabrir la sección', async () => {
      const fetchMock = configurarFetch(fichaSerie, respuestaDisponibilidad(), undefined, {
        similares: [similar(5)],
      });

      renderDetalle('/titulos/serie/2');
      const boton = await screen.findByRole('button', { name: /Títulos similares/ });
      fireEvent.click(boton);
      await screen.findByRole('link', { name: 'Ver detalle de Serie 5' });

      fireEvent.click(boton);
      fireEvent.click(boton);

      expect(screen.getByRole('link', { name: 'Ver detalle de Serie 5' })).toBeInTheDocument();
      expect(solicitudes(fetchMock, '/similares')).toHaveLength(1);
    });

    it('con sesión avisa cuando no se pudieron verificar las plataformas de algunos similares', async () => {
      configurarFetch(fichaSerie, respuestaDisponibilidad(), undefined, {
        similares: [similar(5)],
        verificacionIncompleta: true,
      });

      renderDetalle('/titulos/serie/2', undefined, {
        sesion: CON_SESION,
        propias: plataformasPropias([1]),
      });
      fireEvent.click(await screen.findByRole('button', { name: /Títulos similares/ }));

      expect(
        await screen.findByText('No pudimos verificar las plataformas de algunos títulos.'),
      ).toBeInTheDocument();
    });

    it('permite reintentar cuando fallan los similares', async () => {
      let fallar = true;
      const fetchMock = configurarFetch(fichaSerie);
      const respuestaOriginal = fetchMock.getMockImplementation();
      fetchMock.mockImplementation((url) => {
        if (url.toString().includes('/similares')) {
          if (fallar) {
            fallar = false;
            return Promise.resolve({
              ok: false,
              json: async () => ({
                error: { code: 'EXTERNAL_SERVICE', message: 'No se pudo consultar TMDB' },
              }),
            });
          }
          return Promise.resolve({
            ok: true,
            json: async () => ({
              data: { titulos: [similar(7)], verificacionIncompleta: false },
            }),
          });
        }
        return respuestaOriginal(url);
      });

      renderDetalle('/titulos/serie/2');
      fireEvent.click(await screen.findByRole('button', { name: /Títulos similares/ }));

      expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo consultar TMDB');
      fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }));

      expect(
        await screen.findByRole('link', { name: 'Ver detalle de Serie 7' }),
      ).toBeInTheDocument();
    });
  });

  describe('Disponibilidad de plataformas (E1HU2)', () => {
    it('muestra una única plataforma cuando el título está disponible en ella (Escenario 1)', async () => {
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [
          {
            id: 1,
            tmdbProviderId: 8,
            nombre: 'Netflix',
            logoPath: '/netflix.jpg',
            urlHome: 'https://www.netflix.com',
          },
        ]),
      );

      renderDetalle();

      expect(
        await screen.findByRole('heading', { level: 2, name: /Plataformas disponibles/i }),
      ).toBeInTheDocument();
      expect(within(await buscarListaSuscripcion()).getByText('Netflix')).toBeInTheDocument();
      const link = screen.getByRole('link', { name: /Netflix/i });
      expect(link).toHaveAttribute('href', 'https://www.netflix.com');
      expect(screen.getByRole('img', { name: /Logo de Netflix/i })).toBeInTheDocument();
    });

    it('muestra todas las plataformas cuando el título está en varias plataformas (Escenario 2)', async () => {
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [
          {
            id: 1,
            tmdbProviderId: 8,
            nombre: 'Netflix',
            logoPath: '/netflix.jpg',
            urlHome: 'https://www.netflix.com',
          },
          {
            id: 2,
            tmdbProviderId: 119,
            nombre: 'Amazon Prime Video',
            logoPath: '/prime.jpg',
            urlHome: 'https://www.primevideo.com',
          },
        ]),
      );

      renderDetalle();

      const lista = await buscarListaSuscripcion();
      expect(within(lista).getByText('Netflix')).toBeInTheDocument();
      expect(within(lista).getByText('Amazon Prime Video')).toBeInTheDocument();
    });

    it('abre la ficha del título en la plataforma elegida cuando hay deep link', async () => {
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [
          {
            id: 1,
            tmdbProviderId: 8,
            nombre: 'Netflix',
            logoPath: '/netflix.jpg',
            urlHome: 'https://www.netflix.com',
            deepLink: 'https://www.netflix.com/title/1',
          },
          {
            id: 2,
            tmdbProviderId: 119,
            nombre: 'Amazon Prime Video',
            logoPath: '/prime.jpg',
            urlHome: 'https://www.primevideo.com',
            deepLink: 'https://www.primevideo.com/detail/1',
          },
        ]),
      );

      renderDetalle();

      const netflix = await screen.findByRole('link', { name: 'Ver Dune en Netflix' });
      expect(netflix).toHaveAttribute('href', 'https://www.netflix.com/title/1');
      expect(netflix).toHaveAttribute('target', '_blank');
      expect(netflix).toHaveAttribute('rel', 'noopener noreferrer');
      expect(screen.getByRole('link', { name: 'Ver Dune en Amazon Prime Video' })).toHaveAttribute(
        'href',
        'https://www.primevideo.com/detail/1',
      );
      expect(screen.getByRole('link', { name: 'JustWatch' })).toBeInTheDocument();
    });

    it('no muestra un nombre de respaldo en el enlace cuando el título no tiene nombre', async () => {
      configurarFetch(
        { ...detallePelicula, nombre: null },
        respuestaDisponibilidad('AR', [
          {
            id: 1,
            tmdbProviderId: 8,
            nombre: 'Netflix',
            logoPath: '/netflix.jpg',
            urlHome: 'https://www.netflix.com',
            deepLink: 'https://www.netflix.com/title/1',
          },
        ]),
      );

      renderDetalle();

      expect(await screen.findByRole('link', { name: 'Ir a Netflix' })).toHaveAttribute(
        'href',
        'https://www.netflix.com/title/1',
      );
    });

    it('usa la home de la plataforma cuando el deep link falta o no es válido', async () => {
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [
          {
            id: 1,
            tmdbProviderId: 8,
            nombre: 'Netflix',
            logoPath: '/netflix.jpg',
            urlHome: 'https://www.netflix.com',
            deepLink: null,
          },
          {
            id: 2,
            tmdbProviderId: 119,
            nombre: 'Amazon Prime Video',
            logoPath: '/prime.jpg',
            urlHome: 'https://www.primevideo.com',
            deepLink: 'javascript:alert(1)',
          },
        ]),
      );

      renderDetalle();

      expect(await screen.findByRole('link', { name: 'Ir a Netflix' })).toHaveAttribute(
        'href',
        'https://www.netflix.com',
      );
      expect(screen.getByRole('link', { name: 'Ir a Amazon Prime Video' })).toHaveAttribute(
        'href',
        'https://www.primevideo.com',
      );
    });

    it('muestra la modalidad de cada oferta y el enlace de TMDB', async () => {
      const enlaceTmdb = 'https://www.themoviedb.org/movie/1/watch';
      configurarFetch(detallePelicula, {
        region: 'AR',
        ofertas: [
          {
            tipoOferta: TIPO_OFERTA.SUSCRIPCION,
            plataformas: [
              {
                id: 1,
                tmdbProviderId: 8,
                nombre: 'Netflix',
                logoPath: '/netflix.jpg',
                urlHome: 'https://www.netflix.com',
              },
            ],
          },
          {
            tipoOferta: TIPO_OFERTA.CON_ANUNCIOS,
            plataformas: [
              {
                id: 3,
                tmdbProviderId: 337,
                nombre: 'Disney Plus',
                logoPath: '/disney.jpg',
                urlHome: 'https://www.disneyplus.com',
              },
            ],
          },
        ],
        enlaceTmdb,
      });

      renderDetalle();

      expect(
        await screen.findByRole('heading', { level: 3, name: 'Suscripción' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 3, name: 'Gratis con anuncios' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Ver disponibilidad en TMDB' })).toHaveAttribute(
        'href',
        enlaceTmdb,
      );
    });

    it('muestra un mensaje indicando que no está disponible cuando no hay plataformas en la región (Escenario 3)', async () => {
      configurarFetch(detallePelicula, respuestaDisponibilidad());

      renderDetalle();

      expect(
        await screen.findByText(
          'No encontramos disponibilidad en plataformas de streaming para tu región.',
        ),
      ).toBeInTheDocument();
    });

    it('muestra un mensaje de error y permite reintentar cuando falla la consulta de disponibilidad (Escenario 4)', async () => {
      let intento = 0;
      const fetchMock = vi.fn().mockImplementation((url) => {
        const urlStr = url.toString();
        if (urlStr.includes('/disponibilidad')) {
          intento += 1;
          if (intento === 1) {
            return Promise.resolve({
              ok: false,
              json: async () => ({
                error: {
                  code: 'EXTERNAL_SERVICE',
                  message: 'No se pudo consultar la disponibilidad',
                },
              }),
            });
          }
          return Promise.resolve({
            ok: true,
            json: async () => ({
              data: {
                region: 'AR',
                ofertas: [
                  {
                    tipoOferta: TIPO_OFERTA.SUSCRIPCION,
                    plataformas: [
                      {
                        id: 1,
                        tmdbProviderId: 8,
                        nombre: 'Netflix',
                        logoPath: '/netflix.jpg',
                        urlHome: 'https://www.netflix.com',
                      },
                    ],
                  },
                ],
                enlaceTmdb: null,
              },
            }),
          });
        }
        if (urlStr.includes('/region')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ data: { region: 'AR', source: 'ip' } }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: detallePelicula }),
        });
      });
      vi.stubGlobal('fetch', fetchMock);

      renderDetalle();

      expect(await screen.findByText('No se pudo consultar la disponibilidad')).toBeInTheDocument();
      const botonReintentar = screen.getByRole('button', { name: /Reintentar/i });

      fireEvent.click(botonReintentar);

      expect(within(await buscarListaSuscripcion()).getByText('Netflix')).toBeInTheDocument();
    });
  });

  describe('Idiomas disponibles en la ficha (HU3)', () => {
    const NETFLIX = {
      id: 1,
      tmdbProviderId: 8,
      nombre: 'Netflix',
      logoPath: '/netflix.jpg',
      urlHome: 'https://www.netflix.com',
      deepLink: 'https://www.netflix.com/title/1',
    };
    const PRIME = {
      id: 2,
      tmdbProviderId: 119,
      nombre: 'Amazon Prime Video',
      logoPath: '/prime.jpg',
      urlHome: 'https://www.primevideo.com',
      deepLink: 'https://www.primevideo.com/detail/1',
    };

    function usarIdiomasNavegador(idiomas) {
      vi.spyOn(navigator, 'languages', 'get').mockReturnValue(idiomas);
    }

    function idiomasDe(nombreLista) {
      return within(screen.getByRole('list', { name: nombreLista }))
        .getAllByRole('listitem')
        .map((item) => item.textContent);
    }

    async function abrirIdiomas() {
      fireEvent.click(await screen.findByRole('button', { name: /Idiomas disponibles/ }));
    }

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('arranca cerrado y se abre al presionar su botón', async () => {
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [{ ...NETFLIX, audios: ['es'], subtitulos: ['es'] }]),
      );

      renderDetalle();

      const boton = await screen.findByRole('button', { name: /Idiomas disponibles/ });
      expect(boton).toHaveAttribute('aria-expanded', 'false');
      expect(boton).toHaveTextContent('Audio y subtítulos de cada plataforma');

      fireEvent.click(boton);

      expect(boton).toHaveAttribute('aria-expanded', 'true');
      expect(document.getElementById(boton.getAttribute('aria-controls'))).toContainElement(
        screen.getByRole('radio', { name: 'Netflix' }),
      );
    });

    it('muestra audio y subtítulos de la plataforma elegida, con el idioma del usuario primero', async () => {
      usarIdiomasNavegador(['es-AR', 'en']);
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [
          { ...NETFLIX, audios: ['en', 'es'], subtitulos: ['pt', 'es'] },
          { ...PRIME, audios: ['en'], subtitulos: [] },
        ]),
      );

      renderDetalle();
      await abrirIdiomas();

      expect(screen.getByRole('radio', { name: 'Netflix' })).toBeChecked();
      expect(idiomasDe(/^Audio/)).toEqual(['Español (tu idioma)', 'Inglés']);
      expect(idiomasDe(/^Subtítulos/)).toEqual(['Español (tu idioma)', 'Portugués']);

      fireEvent.click(screen.getByRole('radio', { name: 'Amazon Prime Video' }));

      expect(screen.getByRole('radio', { name: 'Amazon Prime Video' })).toBeChecked();
      expect(idiomasDe(/^Audio/)).toEqual(['Inglés']);
      expect(screen.queryByRole('list', { name: /^Subtítulos/ })).not.toBeInTheDocument();
      expect(screen.getByText('No disponible')).toBeInTheDocument();
    });

    it('toma el idioma del navegador aunque no sea el de la aplicación', async () => {
      usarIdiomasNavegador(['en-US']);
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [{ ...NETFLIX, audios: ['es', 'fr', 'en'], subtitulos: [] }]),
      );

      renderDetalle();
      await abrirIdiomas();

      expect(idiomasDe(/^Audio/)).toEqual(['Inglés (tu idioma)', 'Español', 'Francés']);
    });

    it('muestra los primeros idiomas y el resto con «Ver más»', async () => {
      usarIdiomasNavegador(['es-AR']);
      const audios = ['es', 'en', 'pt', 'fr', 'it', 'de', 'ja', 'ko', 'zh', 'ru'];
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [{ ...NETFLIX, audios, subtitulos: ['es'] }]),
      );

      renderDetalle();
      await abrirIdiomas();

      const verMas = screen.getByRole('button', { name: /Ver más \(2\)/ });
      expect(verMas).toHaveAttribute('aria-expanded', 'false');
      expect(idiomasDe(/^Audio/)).toHaveLength(8);

      fireEvent.click(verMas);

      expect(screen.getByRole('button', { name: /Ver menos/ })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      expect(idiomasDe(/^Audio/)).toHaveLength(audios.length);
    });

    it('distingue las plataformas sin idiomas de las que no se pudieron consultar', async () => {
      const DISNEY = {
        id: 3,
        tmdbProviderId: 337,
        nombre: 'Disney Plus',
        logoPath: '/disney.jpg',
        urlHome: 'https://www.disneyplus.com',
        deepLink: 'https://www.disneyplus.com/movies/1',
      };
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [
          { ...NETFLIX, audios: ['es'], subtitulos: ['es'] },
          { ...PRIME, audios: null, subtitulos: null },
          { ...DISNEY, audios: [], subtitulos: [] },
        ]),
      );

      renderDetalle();
      await abrirIdiomas();

      expect(screen.getByRole('list', { name: /^Audio/ })).toBeInTheDocument();
      expect(screen.queryByText('Idioma no disponible')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('radio', { name: 'Amazon Prime Video' }));

      expect(screen.getByText('No pudimos consultar los idiomas por ahora.')).toBeInTheDocument();
      expect(screen.queryByRole('list', { name: /^Audio/ })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('radio', { name: 'Disney Plus' }));

      expect(screen.getByText('Idioma no disponible')).toBeInTheDocument();
      expect(
        screen.queryByText('No pudimos consultar los idiomas por ahora.'),
      ).not.toBeInTheDocument();
    });

    it('sigue mostrando la disponibilidad y avisa que no se pudieron consultar los idiomas cuando se alcanzó el límite diario', async () => {
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [
          {
            id: 1,
            tmdbProviderId: 8,
            nombre: 'Netflix',
            logoPath: '/netflix.jpg',
            urlHome: 'https://www.netflix.com',
            deepLink: null,
            audios: null,
            subtitulos: null,
          },
          {
            id: 2,
            tmdbProviderId: 119,
            nombre: 'Amazon Prime Video',
            logoPath: '/prime.jpg',
            urlHome: 'https://www.primevideo.com',
            deepLink: null,
            audios: null,
            subtitulos: null,
          },
        ]),
      );

      renderDetalle();

      expect(await screen.findByRole('link', { name: 'Ir a Netflix' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Ir a Amazon Prime Video' })).toBeInTheDocument();
      await abrirIdiomas();
      expect(screen.getByRole('radio', { name: 'Netflix' })).toBeChecked();
      expect(screen.getByText('No pudimos consultar los idiomas por ahora.')).toBeInTheDocument();
      expect(screen.queryByText('Idioma no disponible')).not.toBeInTheDocument();
    });

    it('avisa que no hay idiomas de la plataforma en una región donde no se consultan', async () => {
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('NZ', [{ ...NETFLIX, audios: null, subtitulos: null }]),
        { region: 'NZ', source: 'ip' },
      );

      renderDetalle();
      await abrirIdiomas();

      expect(
        screen.getByText('No tenemos los idiomas de esta plataforma en tu región.'),
      ).toBeInTheDocument();
      expect(
        screen.queryByText('No pudimos consultar los idiomas por ahora.'),
      ).not.toBeInTheDocument();
    });
  });

  describe('Plataformas propias en la disponibilidad', () => {
    const NETFLIX = {
      id: 1,
      tmdbProviderId: 8,
      nombre: 'Netflix',
      logoPath: '/netflix.jpg',
      urlHome: 'https://www.netflix.com',
    };
    const PRIME = {
      id: 2,
      tmdbProviderId: 119,
      nombre: 'Amazon Prime Video',
      logoPath: '/prime.jpg',
      urlHome: 'https://www.primevideo.com',
    };

    function configurarDisponibilidad() {
      configurarFetch(detallePelicula, respuestaDisponibilidad('AR', [NETFLIX, PRIME]));
    }

    it('sin sesión permite ir a todas las plataformas', async () => {
      configurarDisponibilidad();

      renderDetalle();

      expect(await screen.findByRole('link', { name: /Netflix/ })).toHaveAttribute(
        'href',
        NETFLIX.urlHome,
      );
      expect(screen.getByRole('link', { name: /Amazon Prime Video/ })).toHaveAttribute(
        'href',
        PRIME.urlHome,
      );
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('con sesión solo permite ir a las plataformas propias y avisa en las demás', async () => {
      configurarDisponibilidad();

      renderDetalle('/titulos/pelicula/1', undefined, {
        sesion: CON_SESION,
        propias: plataformasPropias([PRIME.id]),
      });

      expect(await screen.findByRole('link', { name: /Amazon Prime Video/ })).toHaveAttribute(
        'href',
        PRIME.urlHome,
      );
      expect(screen.queryByRole('link', { name: /Netflix/ })).not.toBeInTheDocument();
      expect(
        screen.getByRole('group', { name: 'Netflix (no está en tus plataformas)' }),
      ).toHaveAccessibleDescription('No tenés Netflix en tus plataformas');
    });

    it('si no se pudieron cargar las plataformas propias, no marca ninguna como ajena', async () => {
      configurarDisponibilidad();

      renderDetalle('/titulos/pelicula/1', undefined, {
        sesion: CON_SESION,
        propias: plataformasPropias([], { error: 'No se pudieron cargar tus plataformas' }),
      });

      expect(await screen.findByRole('link', { name: /Netflix/ })).toHaveAttribute(
        'href',
        NETFLIX.urlHome,
      );
      expect(screen.getByRole('link', { name: /Amazon Prime Video/ })).toHaveAttribute(
        'href',
        PRIME.urlHome,
      );
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(screen.queryByText('Gris: no la tenés')).not.toBeInTheDocument();
    });

    it('con sesión explica los colores de los logos y sin sesión no', async () => {
      configurarDisponibilidad();

      const { unmount } = renderDetalle('/titulos/pelicula/1', undefined, {
        sesion: CON_SESION,
        propias: plataformasPropias([PRIME.id]),
      });

      expect(await screen.findByText('A color: está en tus plataformas')).toBeInTheDocument();
      expect(screen.getByText('Gris: no la tenés')).toBeInTheDocument();

      unmount();
      renderDetalle();

      await screen.findByRole('link', { name: /Netflix/ });
      expect(screen.queryByText('Gris: no la tenés')).not.toBeInTheDocument();
    });

    it('con sesión muestra primero las plataformas propias', async () => {
      configurarDisponibilidad();

      renderDetalle('/titulos/pelicula/1', undefined, {
        sesion: CON_SESION,
        propias: plataformasPropias([PRIME.id]),
      });

      const lista = await screen.findByRole('list', {
        name: 'Plataformas disponibles: Suscripción',
      });
      const items = within(lista).getAllByRole('listitem');
      expect(items[0]).toHaveTextContent('Amazon Prime Video');
      expect(items[1]).toHaveTextContent('Netflix');
    });

    it('mientras cargan las plataformas propias no oculta ninguna', async () => {
      configurarDisponibilidad();

      renderDetalle('/titulos/pelicula/1', undefined, {
        sesion: CON_SESION,
        propias: plataformasPropias([], { loading: true }),
      });

      expect(await screen.findByRole('link', { name: /Netflix/ })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Amazon Prime Video/ })).toBeInTheDocument();
    });
  });

  describe('Atribución a fuente de datos (E6HU3)', () => {
    it('muestra de forma visible la atribución a JustWatch junto a la disponibilidad', async () => {
      configurarFetch(
        detallePelicula,
        respuestaDisponibilidad('AR', [
          {
            id: 1,
            tmdbProviderId: 8,
            nombre: 'Netflix',
            logoPath: '/netflix.jpg',
            urlHome: 'https://www.netflix.com',
          },
        ]),
      );

      renderDetalle();

      expect(within(await buscarListaSuscripcion()).getByText('Netflix')).toBeInTheDocument();
      expect(screen.getByText(/Datos de disponibilidad provistos por/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'JustWatch' })).toHaveAttribute(
        'href',
        'https://www.justwatch.com',
      );
    });
  });

  describe('Comparación de disponibilidad entre regiones (E2HU2)', () => {
    it('solicita iniciar sesión cuando la persona no está autenticada', async () => {
      configurarFetch();

      renderDetalle('/titulos/pelicula/1', undefined, { sesion: SIN_SESION });

      expect(
        await screen.findByText(/Iniciá sesión para comparar la disponibilidad en otras regiones/i),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Iniciar sesión para comparar regiones' }),
      ).toHaveAttribute('href', '/iniciar-sesion');
    });

    it('muestra las regiones y plataformas cuando el título está disponible en otra región (Escenario 1)', async () => {
      const fetchMock = vi.fn((url) => {
        const urlStr = url.toString();
        if (urlStr.includes('/api/watchlist/')) {
          return Promise.resolve(respuestaHttp({ data: { agregado: false } }));
        }
        if (urlStr.includes('/disponibilidad/comparacion')) {
          return Promise.resolve(
            respuestaHttp({
              data: {
                regiones: [
                  {
                    region: 'US',
                    enlaceTmdb: null,
                    ofertas: [
                      {
                        tipoOferta: TIPO_OFERTA.SUSCRIPCION,
                        plataformas: [
                          {
                            id: 3,
                            tmdbProviderId: 337,
                            nombre: 'Disney Plus',
                            logoPath: '/disney.jpg',
                            urlHome: 'https://www.disneyplus.com',
                            deepLink: null,
                          },
                        ],
                      },
                    ],
                  },
                ],
                regionesFallidas: [],
              },
            }),
          );
        }
        if (urlStr.includes('/disponibilidad')) {
          return Promise.resolve(respuestaHttp({ data: respuestaDisponibilidad('AR') }));
        }
        if (urlStr.includes('/region')) {
          return Promise.resolve(respuestaHttp({ data: { region: 'AR', source: 'profile' } }));
        }
        return Promise.resolve(respuestaHttp({ data: detallePelicula }));
      });
      vi.stubGlobal('fetch', fetchMock);

      renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

      await abrirSelectorRegiones();
      fireEvent.click(screen.getByRole('checkbox', { name: /Estados Unidos \(US\)/i }));
      fireEvent.click(screen.getByRole('button', { name: 'Comparar disponibilidad' }));

      const resultados = await screen.findByLabelText('Resultados de comparación por región');
      expect(within(resultados).getByText('Estados Unidos')).toBeInTheDocument();
      expect(within(resultados).getByText('Tu región')).toBeInTheDocument();
      expect(within(resultados).getByText('Disney Plus')).toBeInTheDocument();
    });

    it('informa cuando no se encontró disponibilidad en las regiones comparadas (Escenario 2)', async () => {
      const fetchMock = vi.fn((url) => {
        const urlStr = url.toString();
        if (urlStr.includes('/api/watchlist/')) {
          return Promise.resolve(respuestaHttp({ data: { agregado: false } }));
        }
        if (urlStr.includes('/disponibilidad/comparacion')) {
          return Promise.resolve(
            respuestaHttp({
              data: {
                regiones: [
                  { region: 'ES', ofertas: [], enlaceTmdb: null },
                  { region: 'MX', ofertas: [], enlaceTmdb: null },
                ],
                regionesFallidas: [],
              },
            }),
          );
        }
        if (urlStr.includes('/disponibilidad')) {
          return Promise.resolve(respuestaHttp({ data: respuestaDisponibilidad('AR') }));
        }
        if (urlStr.includes('/region')) {
          return Promise.resolve(respuestaHttp({ data: { region: 'AR', source: 'profile' } }));
        }
        return Promise.resolve(respuestaHttp({ data: detallePelicula }));
      });
      vi.stubGlobal('fetch', fetchMock);

      renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

      await abrirSelectorRegiones();
      fireEvent.click(screen.getByRole('checkbox', { name: /España \(ES\)/i }));
      fireEvent.click(screen.getByRole('checkbox', { name: /México \(MX\)/i }));
      fireEvent.click(screen.getByRole('button', { name: 'Comparar disponibilidad' }));

      expect(
        await screen.findByText(
          /No se encontró disponibilidad para este título en las regiones consultadas \(España \(ES\), México \(MX\)\)\./i,
        ),
      ).toBeInTheDocument();
    });

    it('muestra resultados confirmados e identifica la región fallida ante un fallo parcial (Escenario 5)', async () => {
      const fetchMock = vi.fn((url) => {
        const urlStr = url.toString();
        if (urlStr.includes('/api/watchlist/')) {
          return Promise.resolve(respuestaHttp({ data: { agregado: false } }));
        }
        if (urlStr.includes('/disponibilidad/comparacion')) {
          return Promise.resolve(
            respuestaHttp({
              data: {
                regiones: [
                  {
                    region: 'US',
                    enlaceTmdb: null,
                    ofertas: [
                      {
                        tipoOferta: TIPO_OFERTA.SUSCRIPCION,
                        plataformas: [
                          {
                            id: 1,
                            tmdbProviderId: 8,
                            nombre: 'Netflix',
                            logoPath: '/netflix.jpg',
                            urlHome: 'https://www.netflix.com',
                            deepLink: null,
                          },
                        ],
                      },
                    ],
                  },
                ],
                regionesFallidas: ['BR'],
              },
            }),
          );
        }
        if (urlStr.includes('/disponibilidad')) {
          return Promise.resolve(respuestaHttp({ data: respuestaDisponibilidad('AR') }));
        }
        if (urlStr.includes('/region')) {
          return Promise.resolve(respuestaHttp({ data: { region: 'AR', source: 'profile' } }));
        }
        return Promise.resolve(respuestaHttp({ data: detallePelicula }));
      });
      vi.stubGlobal('fetch', fetchMock);

      renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

      await abrirSelectorRegiones();
      fireEvent.click(screen.getByRole('checkbox', { name: /Estados Unidos \(US\)/i }));
      fireEvent.click(screen.getByRole('checkbox', { name: /Brasil \(BR\)/i }));
      fireEvent.click(screen.getByRole('button', { name: 'Comparar disponibilidad' }));

      expect(
        await screen.findByText(/No se pudo obtener la disponibilidad para: Brasil \(BR\)\./i),
      ).toBeInTheDocument();
      const resultados = screen.getByLabelText('Resultados de comparación por región');
      expect(within(resultados).getByText('Netflix')).toBeInTheDocument();
    });

    it('abre el acordeón de comparación al presionar su botón', async () => {
      configurarFetch();

      renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

      const botonAcordeon = await screen.findByRole('button', { name: /^Comparar regiones/ });
      expect(botonAcordeon).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(botonAcordeon);
      expect(botonAcordeon).toHaveAttribute('aria-expanded', 'true');
    });

    it('permite marcar varias regiones seguidas sin cerrar la lista', async () => {
      configurarFetch();

      renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

      await abrirSelectorRegiones();
      fireEvent.click(screen.getByRole('checkbox', { name: /Brasil \(BR\)/i }));
      fireEvent.click(screen.getByRole('checkbox', { name: /Chile \(CL\)/i }));
      fireEvent.click(screen.getByRole('checkbox', { name: /Uruguay \(UY\)/i }));

      expect(screen.getByRole('button', { name: /Agregar región 3\/5/ })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      expect(screen.getByRole('button', { name: 'Quitar Brasil' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Quitar Chile' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Quitar Uruguay' })).toBeInTheDocument();
    });

    it('cierra la lista de regiones con Escape', async () => {
      configurarFetch();

      renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

      await abrirSelectorRegiones();
      const boton = screen.getByRole('button', { name: /Agregar región/ });
      expect(boton).toHaveAttribute('aria-expanded', 'true');

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(boton).toHaveAttribute('aria-expanded', 'false');
      expect(boton).toHaveFocus();
    });

    describe('resultados junto a la región actual', () => {
      const DISNEY = {
        id: 3,
        tmdbProviderId: 337,
        nombre: 'Disney Plus',
        logoPath: null,
        urlHome: 'https://www.disneyplus.com',
        deepLink: null,
      };

      function configurarComparacion({ fallaDisponibilidad = false } = {}) {
        vi.stubGlobal(
          'fetch',
          vi.fn((url) => {
            const urlStr = url.toString();
            if (urlStr.includes('/api/watchlist/')) {
              return Promise.resolve(respuestaHttp({ data: { agregado: false } }));
            }
            if (urlStr.includes('/disponibilidad/comparacion')) {
              return Promise.resolve(
                respuestaHttp({
                  data: {
                    regiones: [respuestaDisponibilidad('US', [DISNEY])],
                    regionesFallidas: [],
                  },
                }),
              );
            }
            if (urlStr.includes('/disponibilidad')) {
              return Promise.resolve(
                fallaDisponibilidad
                  ? respuestaHttp(
                      { error: { code: 'EXTERNAL_SERVICE', message: 'No se pudo consultar' } },
                      502,
                    )
                  : respuestaHttp({ data: respuestaDisponibilidad('AR') }),
              );
            }
            if (urlStr.includes('/region')) {
              return Promise.resolve(respuestaHttp({ data: { region: 'AR', source: 'profile' } }));
            }
            return Promise.resolve(respuestaHttp({ data: detallePelicula }));
          }),
        );
      }

      async function compararConEstadosUnidos() {
        await abrirSelectorRegiones();
        fireEvent.click(screen.getByRole('checkbox', { name: /Estados Unidos \(US\)/i }));
        fireEvent.click(screen.getByRole('button', { name: 'Comparar disponibilidad' }));
        return screen.findByLabelText('Resultados de comparación por región');
      }

      it('resume en cuántas regiones se puede ver con las plataformas propias', async () => {
        configurarComparacion();

        renderDetalle('/titulos/pelicula/1', undefined, {
          sesion: CON_SESION,
          propias: plataformasPropias([DISNEY.id]),
        });

        await compararConEstadosUnidos();

        expect(
          screen.getByText('Lo podés ver con tus plataformas en 1 de 2 regiones.'),
        ).toBeInTheDocument();
      });

      it('no muestra el resumen si ninguna región tiene plataformas propias', async () => {
        configurarComparacion();

        renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

        await compararConEstadosUnidos();

        expect(screen.queryByText(/Lo podés ver con tus plataformas/)).not.toBeInTheDocument();
      });

      it('omite la región actual si falló su disponibilidad', async () => {
        configurarComparacion({ fallaDisponibilidad: true });

        renderDetalle('/titulos/pelicula/1', undefined, {
          sesion: CON_SESION,
          propias: plataformasPropias([DISNEY.id]),
        });

        const resultados = await compararConEstadosUnidos();

        expect(within(resultados).getByText('Estados Unidos')).toBeInTheDocument();
        expect(within(resultados).queryByText('Tu región')).not.toBeInTheDocument();
        expect(
          screen.getByText('Lo podés ver con tus plataformas en 1 de 1 región.'),
        ).toBeInTheDocument();
      });
    });

    it('deshabilita las demás regiones al seleccionar el máximo de 5 regiones', async () => {
      configurarFetch();

      renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

      const regionesASeleccionar = [
        /Brasil \(BR\)/i,
        /Chile \(CL\)/i,
        /Colombia \(CO\)/i,
        /México \(MX\)/i,
        /Estados Unidos \(US\)/i,
      ];

      await abrirSelectorRegiones();
      for (const patron of regionesASeleccionar) {
        fireEvent.click(screen.getByRole('checkbox', { name: patron }));
      }

      expect(screen.getByRole('checkbox', { name: /España \(ES\)/i })).toBeDisabled();
      expect(screen.getByRole('checkbox', { name: /Estados Unidos \(US\)/i })).toBeEnabled();
      expect(screen.getByRole('button', { name: /Agregar región 5\/5/ })).toBeInTheDocument();
    });

    it('muestra el error total (502) y permite reintentar la comparación', async () => {
      let intento = 0;
      const fetchMock = vi.fn((url) => {
        const urlStr = url.toString();
        if (urlStr.includes('/api/watchlist/')) {
          return Promise.resolve(respuestaHttp({ data: { agregado: false } }));
        }
        if (urlStr.includes('/disponibilidad/comparacion')) {
          intento += 1;
          if (intento === 1) {
            return Promise.resolve(
              respuestaHttp(
                {
                  error: {
                    code: 'EXTERNAL_SERVICE',
                    message: 'No se pudo consultar TMDB',
                  },
                },
                502,
              ),
            );
          }
          return Promise.resolve(
            respuestaHttp({
              data: {
                regiones: [{ region: 'US', ofertas: [], enlaceTmdb: null }],
                regionesFallidas: [],
              },
            }),
          );
        }
        if (urlStr.includes('/disponibilidad')) {
          return Promise.resolve(respuestaHttp({ data: respuestaDisponibilidad('AR') }));
        }
        if (urlStr.includes('/region')) {
          return Promise.resolve(respuestaHttp({ data: { region: 'AR', source: 'profile' } }));
        }
        return Promise.resolve(respuestaHttp({ data: detallePelicula }));
      });
      vi.stubGlobal('fetch', fetchMock);

      renderDetalle('/titulos/pelicula/1', undefined, { sesion: CON_SESION });

      await abrirSelectorRegiones();
      fireEvent.click(screen.getByRole('checkbox', { name: /Estados Unidos \(US\)/i }));
      fireEvent.click(screen.getByRole('button', { name: 'Comparar disponibilidad' }));

      expect(await screen.findByText('No se pudo consultar TMDB')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

      expect(
        await screen.findByText(
          /No se encontró disponibilidad para este título en las regiones consultadas \(Estados Unidos \(US\)\)\./i,
        ),
      ).toBeInTheDocument();
    });
  });
});

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

Las convenciones, el stack y las reglas de capas están en `AGENTS.md` (importado arriba) y mandan sobre este archivo. Acá va solo lo que complementa.

## Comandos que no están en AGENTS.md

- Un solo archivo de test: `npm test -w apps/api -- src/routes/busqueda.routes.test.js` (igual con `apps/web`). Agregar `-t "<descripción>"` para un solo caso.
- `npm run check` no compila. El CI además corre `npm run build` y valida los mensajes de commit con commitlint; correr `npm run build` si se tocó el front o `packages/shared`.
- Los jobs disponibles para `npm run job -w apps/api -- <nombre>` son `syncAvailability` y `sendNotifications` (registrados en `apps/api/src/jobs/index.js`).
- Hooks de husky: `pre-commit` corre prettier sobre lo staged (lint-staged) y `commit-msg` corre commitlint (tipos `feat|fix|chore|refactor|docs|test`, encabezado de hasta 150 caracteres).

## Cómo encaja todo

- **Front ↔ API**: Vite hace proxy de `/api` a `http://localhost:3000`, así las cookies de sesión son del mismo origen. `request()` de `apps/web/src/services/api.service.js` devuelve `data` o lanza `ApiError` con `status`, `code` y `message` (`code: 'NETWORK'` si no hubo respuesta). Las pantallas deciden según `error.code`.
- **Sesión**: `loadSession` deja `req.user` (`{ id, email }` o `null`) sin cortar el request y, si el access token venció, lo renueva con el refresh token y reescribe las cookies. Para exigir sesión, montar `requireSession` después de `loadSession` en la ruta.
- **Región**: `detectRegion` se monta solo en las rutas que la necesitan (`/api/region` y la búsqueda en plataformas propias), después de `loadSession`. `regionService.obtenerRegion` detecta la región por IP con `geoip.integration.js`, haya sesión o no; con sesión, la guarda en el perfil si cambió (los avisos de la watchlist usan `perfil.region`). Si no puede detectarla, usa la del perfil si hay sesión y, si no, `env.DEFAULT_REGION`. Deja `req.region` y `req.regionSource`.
- **Providers del front**: `Theme → Session → Region → PlataformasPropias → Router`, en ese orden en `main.jsx`. Un provider nuevo se agrega también en `apps/web/src/test/renderRoute.jsx`.
- **Rutas del front**: los paths salen de `RUTAS` en `apps/web/src/app/rutas.js`. El buscador está en `/buscar`; `/` es `RedireccionInicio`, que manda al login sin sesión y a `/buscar` con sesión (si la URL trae query, como `?q=`, va directo a `/buscar` con esa query). Las pantallas que exigen sesión van como hijas del `SoloConSesion` de `app/router.js`, como `/mis-plataformas` y `/perfil`. Las del panel van como hijas de `SoloAdmin`, que exige sesión sin mostrar la pantalla de carga, para no dejar ver nada antes de saber si la cuenta es admin. Las de ingreso van dentro de `AuthLayout` (pantalla completa, siempre en oscuro, con pósters de fondo): login, registro y recuperar contraseña, además, dentro de `SoloSinSesion`.
- **Carga diferida y errores de rutas**: el panel de administración se carga con `lazy` en forma de función (`lazy: async () => ({ Component })`). No usar la forma de objeto: React Router la modifica al resolverla, y los tests que arman varios routers con el mismo `routes` dejan de encontrar la ruta. Los hijos de `MainLayout` y de `AuthLayout` cuelgan de una ruta sin path con `ErrorBoundary: ErrorPage` (`app/ErrorPage.jsx`). Así, si falla una pantalla o la descarga de un chunk, se ve «Algo salió mal» con «Recargar la página» y el layout sigue visible. Una ruta nueva va dentro de ese grupo.
- **Rutas de la API en el front**: cada `features/<x>/<x>.api.js` toma su base de una constante `RUTA_API_*` de `<x>.constants.js` (`RUTA_API_TITULOS`, `RUTA_API_WATCHLIST`). Las rutas `/<base>/:tipo/:tmdbId` se arman con `rutaRecursoTitulo` de `utils/rutaRecursoTitulo.js`, que codifica los parámetros.
- **Imágenes de TMDB**: la API arma las URLs completas (pósters, fotos, pósters destacados) a partir de `TMDB_IMAGE_BASE_URL` de `packages/shared` y los tamaños de `config/tmdb.config.js`. Las valida con `tmdbImageUrlSchema` de `models/tmdb.model.js`, que acepta solo http(s) bajo esa base. La web no arma URLs de imágenes, salvo los logos (`TMDB_LOGO_BASE_URL`).
- **Idiomas por plataforma**: Streaming Availability devuelve los audios y subtítulos de cada oferta. La API los guarda en `disponibilidad` como códigos ISO 639 y la web los traduce con `Intl.DisplayNames` (`features/detalle/idiomas.js`). En cada plataforma, `audios`/`subtitulos` son `null` si no se pudieron consultar (cupo agotado, error o datos guardados incompletos) y `[]` si se consultaron y no hay. Solo se consultan en `CODIGOS_REGION_SOPORTADOS`; en las demás regiones, el detalle muestra un mensaje propio.
- **Ficha del título**: `tmdbIntegration.obtenerFicha` trae créditos y clasificaciones en un solo pedido (`append_to_response`) y deja cargado el caché de `obtenerDetalle`, que usa la watchlist. La clasificación sale de `PAISES_CLASIFICACION` (AR y, si no hay, US) y no depende de la región del usuario.
- **Puntuaciones externas**: las de IMDb y Rotten Tomatoes salen de MDBList (`mdblist.integration.js` y `puntuacion.service.js`). El cupo diario (`utils/dailyBudget.js`), la pausa tras un 429 o un 5xx y el caché viven en memoria de cada proceso; el cupo se gasta solo cuando de verdad se consulta MDBList. `puntuaciones` es `null` si no se consultó y `[]` si MDBList no conoce el título. La ruta tiene dos límites por IP: por minuto y por día.
- **Filtro de persona**: la búsqueda tiene un único filtro `persona`: títulos en los que la persona actúa o que dirigió. `/api/busqueda/personas` busca entre quienes actúan o dirigen.
- **Plataformas por título**: `plataformaService.obtenerPlataformasPorTitulo` consulta las ofertas de varios títulos y devuelve, por título, las plataformas con oferta incluida en la región y `verificado`. La usan la búsqueda en plataformas propias y los similares (que responden `{ titulos, verificacionIncompleta }`).
- **Pantallas de ancho completo**: una ruta con `handle: { anchoCompleto: true }` (la búsqueda y el detalle) hace que `MainLayout` no envuelva el contenido en `Container`. La pantalla arma su franja superior con `HeroBand` y usa `Container` para el resto.
- **Secciones plegables del detalle**: usan `SeccionPlegable` con `variante="divisor"`. Con `cargaDiferida`, el contenido se monta la primera vez que se abre la sección y queda montado, así no vuelve a pedir datos al reabrirla (lo usan los similares).
- **Header**: el avatar (`app/MenuUsuario.jsx`, armado con `DropdownMenu` y `DropdownMenuItem` de `components/ui/`) es el único lugar con «Cerrar sesión». Los links de la nav y del menú hamburguesa salen de `ENLACES` en `MainLayout.jsx`. En los tests, la sesión iniciada se reconoce por el botón «Menú de la cuenta de {mail}».
- **Plataformas propias**: el listado editable es `features/plataformas/ListaPlataformas.jsx` y lo usan `/mis-plataformas` y el perfil. No duplicarlo: el estado vive en `PlataformasPropiasProvider` y los cambios se ven en todas las pantallas.
- **Perfil**: no tiene endpoint propio. El mail sale de `useSession()` y la región de `useRegion()`. Las acciones de cuenta están en `ACCIONES_CUENTA` de `features/perfil/perfil.constants.js` y llevan a cada sección de `/perfil/cuenta` (`rutaSeccionCuenta` de `app/rutas.js`).
- **Cuenta (#50)**: los endpoints están en `auth.routes.js` y la lógica en `cuenta.service.js`. Los tokens de los enlaces los genera y verifica Supabase (`generateLink` / `verifyOtp`); los mails los arma `email.service.js` con las plantillas de `emails/`. Los enlaces llevan el token en el fragmento (`#token=`) y la web lo lee con `useLinkToken`; las pantallas que usan el token apenas se abren (confirmar mail, activar cuenta) lo hacen con `useLinkAction`. El registro también vive en `cuenta.service.js`: crea la cuenta sin activar con `generateLink` de tipo `signup` y manda el enlace de activación; registrarse de nuevo con un mail sin activar reenvía el enlace sin cambiar la contraseña. Eliminar la cuenta es un borrado físico: las tablas del usuario se borran en cascada desde `auth.users`. En el proyecto de Supabase, «Email OTP Expiration» tiene que coincidir con `MINUTOS_VENCIMIENTO_ENLACE`, «Secure email change» tiene que estar apagado y «Confirm email» tiene que estar encendido (sin eso, una cuenta sin activar puede iniciar sesión).

## Marca y assets del front

- El nombre de la app sale de `APP_NAME` en `apps/web/src/config/app.config.js`; no escribir "Streamly" a mano (las mayúsculas van con la clase `uppercase`). La única excepción es el `<title>` de `apps/web/index.html`, que es HTML estático.
- Los íconos se importan solo desde `components/ui/icons.jsx`, que adapta los de `lucide-react` (decorativos, `size-5` por defecto). Para sumar uno, agregar ahí un `createIcon(...)`; no importar `lucide-react` directo.
- Los botones de acción usan `components/ui/Button.jsx` con `variant`, `size` y `fullWidth`; los que son solo un ícono, `IconButton.jsx` (`variant` `ghost` u `outline`), o `IconButtonLink.jsx` si navegan; y los que se ven como enlace dentro de un texto, `TextButton.jsx`. Los enlaces con flecha para ir o volver usan `ArrowLink.jsx` (`BackLink` es el de volver); `as="button"` solo para una acción que tiene que verse igual que esos enlaces. No repetir clases de botón en `features/`. Para cambiar ancho o padding, usar esas props y no clases en `className`, porque dos clases de Tailwind que se contradicen no se pisan.
- `Button` también tiene `variant="soft"`, `size="pillIconOnMobile"` (solo el ícono en celular y con texto desde `sm`) y `fullWidth="mobile"` (ancho completo solo en celular).
- Para el ancho de página usar `Container` (o `CONTAINER_CLASS_NAME`) de `components/ui/`. Otros componentes genéricos de ahí: `HeroBand` (franja superior con fondo), `BackgroundGlow`, `Carousel` (carrusel en celular y grilla desde `sm`), `InlineList` (elementos separados por «·») y `CountBadge`.
- Los logos de plataformas de una tarjeta van con `features/plataformas/LogosPlataformas.jsx` (muestra hasta `max` y un «+N»). Lo común a los títulos (`ETIQUETAS_TIPO_TITULO_SINGULAR`, `MAX_LOGOS_POR_CARD`, `obtenerEtiquetaEnlace`) está en `features/titulos/`, no en `busqueda`.
- El logo es `components/ui/Logo.jsx` (ícono `src/assets/logo-s.svg` + nombre). Para enlazarlo al inicio usar `components/ui/LogoInicio.jsx` y pasarle el anillo de foco por `className`.
- `apps/web/public/` es para archivos que se sirven tal cual, como `favicon.ico` (tamaños de 16, 32 y 48 px). Las imágenes que importa el código van en `src/assets/` y las del README, en `docs/`. Antes de subirlas, achicarlas y comprimirlas.

## Helpers de test existentes

- API: `apps/api/src/test/queryBuilderMock.js` (`mockearConsulta`, `SIN_DATOS`, `FALLO`) simula el query builder de supabase-js para los tests de repositories; `apps/api/src/test/fixtures.js` tiene datos de ejemplo. Los tests de rutas usan `createApp()` con supertest y mockean repositories o integrations.
- Web: `renderRoute(path)` de `apps/web/src/test/renderRoute.jsx` renderiza la app completa en una ruta con todos los providers; `fetch` se mockea en cada test con `vi.stubGlobal('fetch', ...)`. Los tests de rutas con `lazy` precargan los módulos en `beforeAll` (como los del panel de administración), para que la primera importación no se pase del tiempo de espera de `findBy…` cuando corre toda la suite.

## Flujo de trabajo

- Las guías del equipo están en `docs/`: [flujo de trabajo con git](docs/flujo-de-trabajo-git/README.md) (ramas, PRs, revisión, CI y migraciones) y [guía de commits](docs/guia-de-commits/README.md).
- Cada PR lo revisa una sola persona. Esa persona aprueba y mergea apenas el CI está en verde y la rama está al día con `main`. GitHub borra la rama sola al mergear.
- La versión la maneja release-please (`.github/workflows/release.yml`, `release-please-config.json` y `.release-please-manifest.json`): después de cada merge a `main` con el CI en verde, el workflow mergea solo el PR de release y publica el tag. No editar a mano `version` en `package.json`, el manifest ni el `CHANGELOG.md`.

## Entorno local

- `apps/api/.env` se arma copiando `apps/api/.env.example`; `TMDB_API_KEY` es necesaria para la búsqueda y el detalle. La API la carga sola con `--env-file-if-exists`.
- El repo se trabaja en Windows: usar rutas con `/` en los comandos y no depender de herramientas que solo existen en Unix dentro de los scripts de npm.

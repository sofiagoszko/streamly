# apps/api

Backend: Express 5 con capas modelo / repositorio / servicio / controlador / middleware.

Las convenciones están en [AGENTS.md](../../AGENTS.md).

## Jobs

La API registra la sincronización de disponibilidad todos los días a las 03:00, hora de
Argentina, solo cuando `NODE_CRON_RUN=true`. Por defecto queda deshabilitada. En el despliegue,
habilitarla en una sola instancia dedicada. Para ejecutarla manualmente desde la raíz, usar
`npm run job -w apps/api -- syncAvailability`.

El job requiere `STREAMING_AVAILABILITY_API_KEY`, consulta como máximo 100 combinaciones de
título y región por día UTC y guarda los snapshots en disponibilidad. Si hay más
combinaciones, las reparte entre ejecuciones para respetar el límite del proveedor.
Las búsquedas del catálogo consultan TMDB; el detalle puede consultar Streaming Availability
cuando necesita obtener un deep link. Las consultas del job y del detalle comparten el cupo
diario de 100 requests y reservan cada llamada antes de contactar al proveedor. Los deep links
guardados en la base o en caché no consumen requests adicionales. La comparación de regiones no
consulta Streaming Availability: usa solo los deep links guardados y vigentes, y donde no hay,
la tarjeta lleva a la home de la plataforma.

Cuando un título de la watchlist pasa de no estar disponible a estar disponible en la región
del usuario, la sincronización deja un aviso pendiente por plataforma. El job
`sendNotifications` corre cada hora (en el minuto 30, con la misma condición de
`NODE_CRON_RUN`) y manda un mail por usuario y título con todas las plataformas nuevas. Sale por
SMTP con la misma cuenta que los mails de la cuenta (`SMTP_*` y `MAIL_FROM`). Si un envío falla
se reintenta en las ejecuciones siguientes, hasta 3 veces. Cada ejecución manda como mucho
`MAX_ENVIOS_POR_EJECUCION` mails (`config/notificaciones.config.js`), para no agotar el cupo
diario de Gmail que también usan los mails de la cuenta; si se llega a ese tope o Gmail avisa que
se llegó al límite de envíos, los mails que faltan quedan para la próxima hora. Entre envío y
envío espera `ESPERA_ENTRE_ENVIOS_MS`, para que Gmail no los tome como spam. SMTP no tiene clave
de idempotencia: si la conexión se corta después de que Gmail aceptó el mail, o si falla
`marcarEnviadas`, el aviso se reintenta y puede llegar duplicado. Para ejecutarlo
manualmente: `npm run job -w apps/api -- sendNotifications`.

El registro manda un mail por pedido (activación o «ya tenés cuenta»). Para que nadie lo use para
agotar el cupo diario de Gmail, tiene dos límites por IP (`RATE_LIMIT_REGISTRO` y
`RATE_LIMIT_REGISTRO_DIARIO`) y un cupo diario de `MAX_MAILS_REGISTRO_POR_DIA` mails por proceso
(`config/cuenta.config.js`); pasado el cupo responde 429. El job `deleteInactiveAccounts` corre
todos los días a las 04:00 y borra las cuentas que pasan `ANTIGUEDAD_CUENTA_SIN_ACTIVAR_MS` sin
activarse; su perfil se borra en cascada. Para ejecutarlo manualmente:
`npm run job -w apps/api -- deleteInactiveAccounts`.

## Seguridad

- **Sesión**: en cada request con sesión se verifica la firma del access token y se consulta a
  Supabase Auth si la sesión sigue abierta. Cerrar sesión, cambiar la contraseña o borrar la cuenta
  invalida el token enseguida.
- **Enlaces de los mails**: elegir la contraseña exige la cookie `link_proof`, una firma que la API
  solo entrega al abrir el enlace (`utils/linkProof.js`). Una sesión común no alcanza.
- **Límites de Supabase Auth**: las llamadas hechas en nombre de un usuario llevan su IP en
  `Sb-Forwarded-For`, para que cada uno tenga su propio límite. La IP sale solo de `req.ip`. Requiere
  una clave `sb_secret_...` y tener activado «Enable IP address forwarding» en Authentication → Rate
  Limits.
- **Privacidad**: la IP del usuario se envía a Supabase Auth para limitar abusos, y Supabase la guarda
  en los datos de la sesión. También se envía a `country.is` para detectar la región. La API no la
  escribe en sus logs ni en nuestras tablas. Si se publica una política de privacidad, tiene que
  mencionarlo.
- **Caché**: todas las respuestas llevan `Cache-Control: no-store`, salvo las rutas públicas que usan
  `cacheControl`.
- **Eventos**: los ingresos fallidos, los cambios de la cuenta, los bloqueos, los límites superados,
  los accesos sin permiso y los enlaces inválidos se registran en una línea JSON con
  `"type":"security"` (`utils/securityLog.js`), sin mails, IPs ni tokens.
- **Errores en los logs**: el repo es público, así que los logs de los jobs en GitHub Actions también.
  Los errores que pueden traer el mail de un usuario se registran con `describeError`
  (`utils/describeError.js`), que lo reemplaza por `[mail]`. Los jobs imprimen solo los totales: el
  detalle queda en la base, en `notificacion.ultimo_error` y `sincronizacion.error`.

## Despliegue en Vercel

La web y la API van en un mismo proyecto de Vercel, con la raíz del repo como Root Directory.
`vercel.json` compila la web y manda `/api/*` a la función `api/index.js`, que exporta
`createApp()` sin levantar el servidor ni registrar los crons. Como la web y la API comparten
dominio, las cookies de sesión funcionan igual que con el proxy de Vite.

Variables de entorno del proyecto: las de `.env.example`, con `NODE_ENV=production`,
`FRONTEND_URL` con el dominio de Vercel y `CLIENT_IP_HEADER=x-real-ip`. Sin esta última, la
API ve la IP del proxy de Vercel: no detecta la región del usuario y todos comparten el
límite de solicitudes por IP. `NODE_CRON_RUN` no se usa.

En Vercel no corre `node-cron`. Los jobs los ejecuta el workflow `.github/workflows/jobs.yml`
(`syncAvailability` a las 06:00 UTC, `deleteInactiveAccounts` a las 07:00 UTC y
`sendNotifications` en el minuto 30 de cada hora), que
también se puede lanzar a mano desde la pestaña Actions. Corre solo si la variable del repo
`JOBS_HABILITADOS` es `true`, y toma las claves de los secrets `SUPABASE_URL`,
`SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`,
`STREAMING_AVAILABILITY_API_KEY`, `SMTP_USER` y `SMTP_PASSWORD`, y de las variables
`FRONTEND_URL`, `MAIL_FROM`, `DEFAULT_REGION` y, si no se usa Gmail, `SMTP_HOST` y `SMTP_PORT`.

Vercel puede congelar la función apenas responde. Lo que sigue después de responder (el mail de
recuperación de contraseña y el registro de búsquedas) se lanza con `runInBackground` de
`utils/runInBackground.js`, que usa `waitUntil` de `@vercel/functions` para que la función
espere a que termine. Fuera de Vercel no hace nada distinto.

Con `NODE_ENV=production` la API no arranca si `FRONTEND_URL` falta o no empieza con `https://`.
Vale también para los despliegues de Preview.

Las cabeceras de seguridad de la web (CSP y las que evitan que se muestre en un iframe) están en
`vercel.json`; las de la API las pone `helmet`. Si la web empieza a cargar algo de otro dominio,
hay que sumarlo a la CSP. Si cambia el script del tema de `apps/web/index.html`, hay que actualizar
su hash: `securityHeaders.test.js` falla y muestra el nuevo.

El cupo diario de MDBList, el de los mails de registro, los cachés y el límite de solicitudes
por IP viven en la memoria de cada instancia de la función, así que se reinician cuando Vercel
la recicla.

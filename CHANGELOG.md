# Changelog

## [1.5.0](https://github.com/sofiagoszko/streamly/compare/v1.4.2...v1.5.0) (2026-12-15)


### Funcionalidades

* **auth:** envía la IP del usuario a Supabase Auth para que cada uno tenga su propio límite ([ab5219e](https://github.com/sofiagoszko/streamly/commit/ab5219e1c79d6f9490e3875cc2d0440f1cf58898))
* **auth:** envía la IP del usuario a Supabase Auth para que cada uno… ([a83a442](https://github.com/sofiagoszko/streamly/commit/a83a442b458fb52e19c619d85c0bbb0ac098bfc7))

## [1.4.2](https://github.com/sofiagoszko/streamly/compare/v1.4.1...v1.4.2) (2026-12-15)


### Correcciones

* **api:** refuerza la sesión, los enlaces de la cuenta y el manejo de errores ([22dd251](https://github.com/sofiagoszko/streamly/commit/22dd251b14b7b186de7aa712a7841b2173e5026c))
* evita mails en los logs, limita consultas por IP y ajusta los workflows ([4540731](https://github.com/sofiagoszko/streamly/commit/45407311ce14dfb3f845f43a0ad76e5eb02c8171))
* refuerza la seguridad de la API, la web y los workflows ([fd5ac4c](https://github.com/sofiagoszko/streamly/commit/fd5ac4cecd0e6b4cda329cfb7978d5778f0f1517))
* **web:** agrega la CSP y las cabeceras de seguridad ([c3fb49e](https://github.com/sofiagoszko/streamly/commit/c3fb49e83a0425ededa60dc12e2488aa5f5465eb))

## [1.4.1](https://github.com/sofiagoszko/streamly/compare/v1.4.0...v1.4.1) (2026-12-15)


### Correcciones

* **busqueda:** corrige los botones de la barra en celular y muestra los filtros activos con el panel abierto ([c716885](https://github.com/sofiagoszko/streamly/commit/c716885f14af75fcbb92b390115f313ffe2af481))
* **busqueda:** oculta los filtros activos vacíos con el panel abierto y nombra la categoría al quitar un filtro ([29df06c](https://github.com/sofiagoszko/streamly/commit/29df06cb99114d20cded88df33224e579fdf0ab0))

## [1.4.0](https://github.com/sofiagoszko/streamly/compare/v1.3.1...v1.4.0) (2026-12-14)


### Funcionalidades

* **auth:** agrega la activación de cuenta por mail, manda los avisos por Gmail y corrige el restablecimiento de contraseña ([f55d89b](https://github.com/sofiagoszko/streamly/commit/f55d89b310e91328a69f7b82565345256c27a8b4))
* **auth:** registra las cuentas inactivas y las activa con un enlace por mail ([867b3c2](https://github.com/sofiagoszko/streamly/commit/867b3c285136392737d8f4ecfba3eae48bd1900a))
* **notificaciones:** manda los avisos de disponibilidad por Gmail SMTP y elimina Resend ([581a047](https://github.com/sofiagoszko/streamly/commit/581a047aa0b01a042b868809a12cd270e082bd6d))


### Correcciones

* **api:** espera en Vercel el trabajo que sigue después de responder ([d782de0](https://github.com/sofiagoszko/streamly/commit/d782de0dd90e0c1933a3e84fcce632e771abb2a9))
* **auth:** permite reintentar el restablecimiento si Supabase rechaza la contraseña ([366c383](https://github.com/sofiagoszko/streamly/commit/366c3839a4581f3194d0b1e9b663c35c98968161))
* **auth:** pide la contraseña al activar la cuenta, abre los enlaces al cargar y limita los mails del registro ([2907009](https://github.com/sofiagoszko/streamly/commit/2907009358973fb1a6f67b8c403f64a349cdc280))

## [1.3.1](https://github.com/sofiagoszko/streamly/compare/v1.3.0...v1.3.1) (2026-12-10)


### Correcciones

* corrige el rewrite de la API en Vercel para que no agregue el parámetro path ([e77e4c5](https://github.com/sofiagoszko/streamly/commit/e77e4c503121301888b01560b108be04773ad43c))

## [1.3.0](https://github.com/sofiagoszko/streamly/compare/v1.2.0...v1.3.0) (2026-12-10)


### Funcionalidades

* **api:** prepara despliegue en vercel ([b6cd0c5](https://github.com/sofiagoszko/streamly/commit/b6cd0c5165bbec435fdfe55983715199e69a7833))
* **api:** toma la IP del cliente de CLIENT_IP_HEADER y agrega la configuración de Vercel y el workflow de los jobs ([a5f19cb](https://github.com/sofiagoszko/streamly/commit/a5f19cbf4ea05a548d1a55fff09b8d8d1a2f0ef2))

## [1.2.0](https://github.com/sofiagoszko/streamly/compare/v1.1.0...v1.2.0) (2026-12-10)


### Funcionalidades

* **busqueda:** rediseña el buscador y unifica el filtro de actor y director ([cbbf137](https://github.com/sofiagoszko/streamly/commit/cbbf13787a92078448e655a143e061adfeaef80c))
* **detalle:** rediseña el detalle con puntuaciones de MDBList, reparto y títulos similares ([95ca618](https://github.com/sofiagoszko/streamly/commit/95ca61832db765cb70ce5a457a0f2aeb362c928f))
* **detalle:** rediseña el detalle y el buscador con puntuaciones de MDBList, reparto y títulos similares ([9188695](https://github.com/sofiagoszko/streamly/commit/91886954d8a35c0a4130ac707bce2ad9a9e9e733))


### Correcciones

* **api:** limita el cupo de MDBList por IP y mueve las plataformas por título a plataformaService ([feda546](https://github.com/sofiagoszko/streamly/commit/feda546f7be74391dabed162d9125995b7f90561))
* **detalle:** no vuelve a pedir los similares al reabrir la sección y avisa la verificación incompleta ([a05df83](https://github.com/sofiagoszko/streamly/commit/a05df83846349c2c47130425a8a80e482c7e48a2))

## [1.1.0](https://github.com/sofiagoszko/streamly/compare/v1.0.0...v1.1.0) (2026-12-10)


### Funcionalidades

* **auth:** rediseña las pantallas de ingreso con pósters de fondo y muestra el login como entrada ([0a736c4](https://github.com/sofiagoszko/streamly/commit/0a736c4692cae67d5b05b2f45ff48899b05af844))
* **detalle:** guarda los idiomas por plataforma y rediseña el detalle del título ([a598c4a](https://github.com/sofiagoszko/streamly/commit/a598c4ac76a727837c1f604a9709fc4333013088))
* rediseña las pantallas de ingreso y muestra los idiomas por plataforma en el detalle ([a382350](https://github.com/sofiagoszko/streamly/commit/a382350a397ac65b5b4089fbdb93b7e51ab91ab9))
* **web:** carga el panel de administración bajo demanda y muestra una página de error si falla una pantalla ([5f0b25a](https://github.com/sofiagoszko/streamly/commit/5f0b25a15cf52e55a0183b708b9240e1691c7498))


### Correcciones

* **auth:** evita que los pósters del fondo se superpongan ([1e7e060](https://github.com/sofiagoszko/streamly/commit/1e7e0606d0aca8b6b3f5d0533a8192072918a85b))
* **detalle:** distingue los idiomas que no se pudieron consultar de los que no hay y avisa en las regiones sin idiomas ([8403046](https://github.com/sofiagoszko/streamly/commit/8403046b178ef24b0390875a5be151afb7052e36))
* **disponibilidad:** normaliza las ofertas de Streaming Availability y devuelve idiomas vacíos en las plataformas sin deep link ([6516a5d](https://github.com/sofiagoszko/streamly/commit/6516a5dcc8819f56a43789afa9b0e25b4cd620c6))
* **titulos:** arma en la API las URLs de los pósters destacados y valida que las imágenes sean de TMDB ([7d2ac45](https://github.com/sofiagoszko/streamly/commit/7d2ac45f891032925d7884856dc06f9615de3b40))

## 1.0.0 (2026-12-09)


### Funcionalidades

* **admin:** agrega el acceso al panel de administración ([5dfc6f6](https://github.com/sofiagoszko/streamly/commit/5dfc6f604422013d7676a8210b90c9ea2f80dc9b))
* **admin:** agrega el endpoint de métricas de uso ([b23cdf6](https://github.com/sofiagoszko/streamly/commit/b23cdf6c65eadedc9c5ed1260fe59d642667d639))
* **admin:** agrega el listado de usuarios del panel de administración ([908fce6](https://github.com/sofiagoszko/streamly/commit/908fce6ae4bcfb5931d7e3172e35eb103eea2c75))
* **admin:** agrega el panel de administración y el enlace en la nav para admins ([22a98bb](https://github.com/sofiagoszko/streamly/commit/22a98bbb4b061740b021cc86cae2b5e84fea2842))
* **admin:** agrega endpoint de listado de usuarios con filtros y paginación ([c06d1b1](https://github.com/sofiagoszko/streamly/commit/c06d1b1407a9d8b86041ad3120e078edae6cd1e6))
* **admin:** agrega la pestaña de métricas al panel de administración ([521a3a2](https://github.com/sofiagoszko/streamly/commit/521a3a2756be86d987977b8b1a21f209b11dcb5f))
* **admin:** agrega la pestaña de usuarios y oculta la carga del panel hasta confirmar el rol ([5369454](https://github.com/sofiagoszko/streamly/commit/53694541c3110205fc741f9f8c479d00aa9f0dba))
* **admin:** agrega las métricas de uso y registra las búsquedas ([e3cd039](https://github.com/sofiagoszko/streamly/commit/e3cd039fdbf4ebdb3907abcf7150054198a67e16))
* **admin:** protege las rutas del panel con requireAdmin y sin caché ([3675b60](https://github.com/sofiagoszko/streamly/commit/3675b6086cda922fe10a62e76dd5f03152a94e47))
* agrega Cooltura y amplía las ciudades con cobertura de cine ([5e07307](https://github.com/sofiagoszko/streamly/commit/5e0730792157349a8f6a1d6d5844ee1cc27e1879))
* **api:** agrega el envío de mails por SMTP con plantilla de Streamly ([6122300](https://github.com/sofiagoszko/streamly/commit/6122300a361309e1b21b9e37c42145504494fb82))
* **api:** agrega endpoints de plataformas propias ([7768de3](https://github.com/sofiagoszko/streamly/commit/7768de3a10decff0725ea9b3800dacfb861caa54))
* **api:** agrega modelo y repositorios de plataformas ([9ccf388](https://github.com/sofiagoszko/streamly/commit/9ccf388674df41f1729f74e360f544eb685869c7))
* **api:** agrega registro, inicio y cierre de sesión con mail y contraseña ([341aa88](https://github.com/sofiagoszko/streamly/commit/341aa88a20e2347f8ec34a255b9a1d68aed92001))
* **auth:** agrega esAdmin al usuario de la sesión ([741ce26](https://github.com/sofiagoszko/streamly/commit/741ce2616553b8b7dc49e21934f010fecbef6a4c))
* **auth:** agrega esquemas y constantes para gestionar la cuenta ([5fcfd90](https://github.com/sofiagoszko/streamly/commit/5fcfd90e6edb72bb3891ab144634d471aba5e7bc))
* **auth:** agrega recuperar y cambiar contraseña, cambiar mail y eliminar cuenta ([3f230c4](https://github.com/sofiagoszko/streamly/commit/3f230c4ce73448352ddcb6a397ddb0d15d10410d))
* **busqueda:** agrega búsqueda por estado de ánimo ([b555748](https://github.com/sofiagoszko/streamly/commit/b555748ff2939cc38569888535131d8acf7d2392))
* **busqueda:** agrega búsqueda por estado de ánimo ([b4b39b2](https://github.com/sofiagoszko/streamly/commit/b4b39b2c0a6863d24638520c9321e4bd4f4f2755))
* **busqueda:** agrega endpoint de búsqueda con filtros ([6eefa83](https://github.com/sofiagoszko/streamly/commit/6eefa839f9e761cfd72ff238171003cefe8f4102))
* **busqueda:** agrega endpoint de búsqueda en plataformas propias ([08d5271](https://github.com/sofiagoszko/streamly/commit/08d5271cc263150e2f4b2635fe60a3f9c54e6f6c))
* **busqueda:** agrega filtro de resultados por plataformas propias ([2576479](https://github.com/sofiagoszko/streamly/commit/25764791cc4516f13455e0fe1c0ba6d0be231b50))
* **busqueda:** agrega filtro por plataformas propias en la búsqueda ([e85dc75](https://github.com/sofiagoszko/streamly/commit/e85dc75c484e9f76eab2c050aab476852a6c5713))
* **busqueda:** agrega filtros avanzados en la API ([9cb035c](https://github.com/sofiagoszko/streamly/commit/9cb035c7de689e8c3b7fb10bb799c3f2389e651c))
* **busqueda:** agrega filtros por género, actor y director ([e94653f](https://github.com/sofiagoszko/streamly/commit/e94653f287e5f806aeb68188b9d86c2f2ba373c4))
* **busqueda:** agrega filtros por tipo y año ([b924f86](https://github.com/sofiagoszko/streamly/commit/b924f8695428e314622d56757ada0d466e8a7508))
* **busqueda:** agrega validacion y paginacion ([3343af3](https://github.com/sofiagoszko/streamly/commit/3343af39ef2b2f69f127b8d42628eab7008cbe99))
* **busqueda:** define contrato de filtros ([1afd028](https://github.com/sofiagoszko/streamly/commit/1afd028755db6480b682c58642e5b98abb6a009e))
* **busqueda:** incorpora filtros avanzados en la web ([be4ef0a](https://github.com/sofiagoszko/streamly/commit/be4ef0aec259bf321aa04fe7affa6ac0696d3c56))
* **busqueda:** registra cada búsqueda y cachea la región por IP ([79ed76f](https://github.com/sofiagoszko/streamly/commit/79ed76f1e06b7ffc971ff25dfd45f0d4f394a889))
* **busqueda:** registra también las búsquedas en plataformas propias ([26d228f](https://github.com/sofiagoszko/streamly/commit/26d228f49e812c91c4be62f7b2a38800092347f2))
* **cartelera:** agrega consulta de cartelera argentina ([10673a0](https://github.com/sofiagoszko/streamly/commit/10673a0aa25019429e65caa18ed538b906831062))
* **cartelera:** agrega consulta pública de cines y funciones ([#75](https://github.com/sofiagoszko/streamly/issues/75)) ([a1acefa](https://github.com/sofiagoszko/streamly/commit/a1acefad3906123b300a8c473d02fe064c3fbd74))
* **cartelera:** agrega estrenos, funciones de cine y eventos de La Plata ([a5301e7](https://github.com/sofiagoszko/streamly/commit/a5301e76108880536d50f0801aaf0f53c4c3ae14))
* **cartelera:** agrega página pública con paginación ([1e718c2](https://github.com/sofiagoszko/streamly/commit/1e718c2c11ff2b837dd1a64cad1b5f1591f8e14d))
* **cartelera:** agrega próximos estrenos argentinos ([#73](https://github.com/sofiagoszko/streamly/issues/73)) ([313d954](https://github.com/sofiagoszko/streamly/commit/313d95436c24e99bf11d0819be00fdfd071c5fd5))
* **cartelera:** agrega selección y persistencia de ciudad ([707ddff](https://github.com/sofiagoszko/streamly/commit/707ddffefb8765da673d120106cc8f8c5247db5b))
* **cartelera:** conecta selección de ciudad y documenta cobertura ([#74](https://github.com/sofiagoszko/streamly/issues/74)) ([bb82fee](https://github.com/sofiagoszko/streamly/commit/bb82fee29a3edf43d0d588f7ce36b58f068f1d43))
* **cartelera:** define contrato de películas en cartelera ([7112b66](https://github.com/sofiagoszko/streamly/commit/7112b66645938dd30f84446cccf0338fefd20812))
* **cartelera:** expone cartelera argentina desde la API ([614c7ae](https://github.com/sofiagoszko/streamly/commit/614c7ae0e83316ff11831379e66c708b7bfa3898))
* **cartelera:** filtra funciones por fecha local y cine ([#76](https://github.com/sofiagoszko/streamly/issues/76)) ([736a629](https://github.com/sofiagoszko/streamly/commit/736a6293ed38de1e42f978e2d8adec301912d7b0))
* **cartelera:** valida enlaces y agrega acceso seguro al cine ([#77](https://github.com/sofiagoszko/streamly/issues/77)) ([232ff5d](https://github.com/sofiagoszko/streamly/commit/232ff5d0d7469e2a032bf5471244d84972fe97ed))
* **ciudad-cine:** agrega contrato y API del directorio ([0a4b6b0](https://github.com/sofiagoszko/streamly/commit/0a4b6b0e0eba2b4c3ef8a6007ca914b2f6cabdbc))
* **cuenta:** agrega las pantallas de recuperación, cuenta y confirmación de mail ([1e46d9f](https://github.com/sofiagoszko/streamly/commit/1e46d9fb4e4c19588755746f2aa5fbc62ea8d87e))
* **cuenta:** crud de usuario ([7301bf8](https://github.com/sofiagoszko/streamly/commit/7301bf829b3ecb6176a72f203e0dbd97bed01de5))
* **detalle:** abre el deep link de la plataforma elegida ([b3a9235](https://github.com/sofiagoszko/streamly/commit/b3a9235f99153d46f8d09cc6505e38484aed2f59))
* **detalle:** agrega atribución a fuentes de datos en la disponibilidad ([8b48770](https://github.com/sofiagoszko/streamly/commit/8b48770c4d52bdd02300ce086bd38080bfd7e855))
* **detalle:** agrega atribución a fuentes de datos en la disponibilidad ([2063892](https://github.com/sofiagoszko/streamly/commit/2063892bf542c4ea7eb3dc8c010b13d9fe327a96)), closes [#28](https://github.com/sofiagoszko/streamly/issues/28)
* **detalle:** agrega atribución de disponibilidad ([74012a1](https://github.com/sofiagoszko/streamly/commit/74012a121e2fce42bd2a9407355f9e452d51ed4b))
* **detalle:** agrega ficha detallada de películas y series ([af6f854](https://github.com/sofiagoszko/streamly/commit/af6f854ba00c7cfcb1fdd62aeb844105a9505f60))
* **detalle:** agrega idiomas de audio y subtitulos en la ficha ([bdfefa2](https://github.com/sofiagoszko/streamly/commit/bdfefa2496e6b3858311dc5f605743933777bc5a))
* **detalle:** agrega idiomas de audio y subtitulos en la ficha ([93694b2](https://github.com/sofiagoszko/streamly/commit/93694b260ab192ad25f22c2fe87670f0087abd72)), closes [#99](https://github.com/sofiagoszko/streamly/issues/99)
* **detalle:** agrega pantalla de detalle ([de8b376](https://github.com/sofiagoszko/streamly/commit/de8b376517e307634f8e33354ddff74a0884249a))
* **detalle:** destaca las plataformas propias en la disponibilidad del título ([74f9637](https://github.com/sofiagoszko/streamly/commit/74f9637d3df88873db02ff7ef1ccff2043b11528))
* **disponibilidad:** agrega comparacion de disponibilidad entre regiones ([b461d0b](https://github.com/sofiagoszko/streamly/commit/b461d0b1a100e336cdfe03f42f73713cee3e0f87))
* **disponibilidad:** agrega comparacion de disponibilidad entre regiones ([d008f56](https://github.com/sofiagoszko/streamly/commit/d008f56ddfdf7f4edf5ab04475b40dc9cf358f5e))
* **disponibilidad:** integra deep links y reserva cuota compartida ([d15ccdf](https://github.com/sofiagoszko/streamly/commit/d15ccdf03a516e577b70de84a7815d70e3c6fb0b))
* **disponibilidad:** sincroniza títulos de la watchlist diariamente ([ddc930e](https://github.com/sofiagoszko/streamly/commit/ddc930eb42e794a155aa5196975705fdac3aaea3))
* **disponibilidad:** sincroniza títulos de watchlist cada día ([6db4002](https://github.com/sofiagoszko/streamly/commit/6db4002c2cd2c5957087540e4192b4d984dd21d2))
* **eventos:** agrega especial de Cooltura y corrige consultas de cine ([dd7c3f3](https://github.com/sofiagoszko/streamly/commit/dd7c3f30c2b7d73e5cc5d52c8650ebfa9310ffa2))
* **notificaciones:** envía por mail los avisos de disponibilidad ([cb82862](https://github.com/sofiagoszko/streamly/commit/cb82862de88e2c4210dc6775359451dbd8b6d2d4))
* **notificaciones:** envía por mail los avisos de disponibilidad ([a230810](https://github.com/sofiagoszko/streamly/commit/a230810d5640d6790cf9d9f6a1d2bd291691c66c)), closes [#17](https://github.com/sofiagoszko/streamly/issues/17)
* **perfil:** agrega la pantalla de perfil y el menú de la cuenta en el avatar ([420ac75](https://github.com/sofiagoszko/streamly/commit/420ac75ec7516b530ed33d706a930d85a1d7f167))
* **perfil:** agrega la pantalla de perfil y la gestión de mis plataformas ([f88b1b2](https://github.com/sofiagoszko/streamly/commit/f88b1b2281b8c4db8e98e0e6a3aa28ce191f021f))
* **region:** agrega detección por IP y disponibilidad regional ([6bcf0ab](https://github.com/sofiagoszko/streamly/commit/6bcf0abeaa929b0d7c4487d8c899414e9a474590))
* **region:** agrega detección por IP y disponibilidad regional ([16fbe3a](https://github.com/sofiagoszko/streamly/commit/16fbe3a8ca57a9371a6e27a95a02c1552174d851))
* registro e inicio de sesión con mail y contraseña (E4HU2) ([4dc1e71](https://github.com/sofiagoszko/streamly/commit/4dc1e71c471554307fb35379144836f9f81de6f5))
* **titulo:** agrega deep links de Streaming Availability a la disponibilidad ([d6bcd82](https://github.com/sofiagoszko/streamly/commit/d6bcd825aff50994f80ad1242a12ac4c9ee7e448))
* **titulo:** agrega la redirección vía deep link ([1302b9e](https://github.com/sofiagoszko/streamly/commit/1302b9ebf6eb7dd6c522be3a61bcc746e263f744))
* **titulos:** agrega endpoint de detalle ([9792b77](https://github.com/sofiagoszko/streamly/commit/9792b773591462601962b8eeac2984d1e2cf1d8e))
* **titulos:** agrega plataformas disponibles para el título seleccionado ([3891b45](https://github.com/sofiagoszko/streamly/commit/3891b45761d81d19f1e8548501abfdbabcb9160a))
* **titulos:** agrega plataformas disponibles para el título seleccionado ([10a38cc](https://github.com/sofiagoszko/streamly/commit/10a38cc7eb7fd0719bbb5cb54df0a6e22ad8a898))
* **watchlist:** agrega gestión de watchlist personal ([e585d38](https://github.com/sofiagoszko/streamly/commit/e585d382df3b977f9af1151cca04c0d9abcaace2))
* **watchlist:** agrega paginación a la lista personal ([76e289e](https://github.com/sofiagoszko/streamly/commit/76e289e615054ca9ba9f6463e5373de62b629675))
* **watchlist:** guarda los géneros de TMDB de cada título agregado ([7c215d4](https://github.com/sofiagoszko/streamly/commit/7c215d4acca857f85622677a01c78d7ca53ffbac))
* **watchlist:** implementa la watchlist individual ([9ad8497](https://github.com/sofiagoszko/streamly/commit/9ad8497f136697e879e8b8636c787d991d5f5eba))
* **web:** agrega Avatar y DropdownMenu accesible con cierre por Escape y click afuera ([023efcc](https://github.com/sofiagoszko/streamly/commit/023efcc1de587967f9c86bb41428ad11df80cc29))
* **web:** agrega contexto de plataformas propias y estado de guardado por plataforma ([a876c11](https://github.com/sofiagoszko/streamly/commit/a876c11d2a6113f5e1c626ffb7c490f3ea63fdc1))
* **web:** agrega diálogo, variantes de botón y hooks para formularios ([0576b08](https://github.com/sofiagoszko/streamly/commit/0576b087c7834270df5d8e7aa7407e1e316113e8))
* **web:** agrega invitación a Plan B en Cartelera y Cooltura ([106a4d8](https://github.com/sofiagoszko/streamly/commit/106a4d81ad5457426289dac371c32f217ce6d881))
* **web:** agrega invitación a Plan B en Cartelera y Cooltura ([b3133ea](https://github.com/sofiagoszko/streamly/commit/b3133ea127fea5c2bc75332f6f7f41b583eb3e0e))
* **web:** agrega pantalla de búsqueda con filtros ([729e351](https://github.com/sofiagoszko/streamly/commit/729e3516bf65c8ea9ce1653239c02672399ec361))
* **web:** agrega pantalla de mis plataformas y menú hamgurguesa para celular ([9a16e45](https://github.com/sofiagoszko/streamly/commit/9a16e450d33a64f2258971101fc82bac0e7bc3cd))
* **web:** agrega pantallas de registro e inicio de sesión ([595af6a](https://github.com/sofiagoszko/streamly/commit/595af6aa081bb89b3c0fb461782840b25ccffc36))
* **web:** agrega switch y logo de plataformas con su paleta de colores ([08f2f42](https://github.com/sofiagoszko/streamly/commit/08f2f42b0c266f1b745080245b1789f24aa6b71d))


### Correcciones

* **admin:** aclara en la nota de métricas el mínimo de búsquedas por texto ([f80aea9](https://github.com/sofiagoszko/streamly/commit/f80aea946b2690e07bf784043266eee092e950d1))
* **admin:** corrige la región sin detectar, valida filtros por campo y espera solo en el mail ([5446ba9](https://github.com/sofiagoszko/streamly/commit/5446ba914961f2d4aa7b4a627af54ba2d027986d))
* **admin:** limita el filtro a regiones soportadas y muestra las plataformas sin catálogo ([818dd4a](https://github.com/sofiagoszko/streamly/commit/818dd4a8fa19c6c0cc726c6aec631616b3e94687))
* agrega límites de requests, cachea el detalle de TMDB y oculta los errores que no vienen de la API ([ae07261](https://github.com/sofiagoszko/streamly/commit/ae072616b96fd294cf5ef0018f942b59ad3043dc))
* **api:** amplía el límite de búsqueda de personas ([961a0b4](https://github.com/sofiagoszko/streamly/commit/961a0b4f36175d38056a428aa288eb6c41ee8083))
* **api:** corrige renovación y cierre de sesión según la review ([6f5de07](https://github.com/sofiagoszko/streamly/commit/6f5de07ebb404548f252c3cf8b1511bac0d7e4f3))
* **api:** corrige resultados parciales, cuota y caché de eventos ([21bedb9](https://github.com/sofiagoszko/streamly/commit/21bedb9b93fadd0fc85c7126e125538b318eb14b))
* **api:** excluye plataformas inactivas de las propias y limita el id de plataforma ([7a639d9](https://github.com/sofiagoszko/streamly/commit/7a639d9c3b0b75b58799370fe1615492a03f7d3e))
* **api:** reserva cupo de Streaming Availability para la sincronización y valida los deep links del job ([88dec16](https://github.com/sofiagoszko/streamly/commit/88dec1652b00c9ee61e261a36a6b13cd495ccce7))
* **api:** simplifica errores de rutas inexistentes ([830a3e3](https://github.com/sofiagoszko/streamly/commit/830a3e3fa510ff073adb91aa7897a44d57b776b9))
* **auth:** mantiene la sesión si falla la consulta del rol ([176c4e9](https://github.com/sofiagoszko/streamly/commit/176c4e9b51946205a15fa1c3a9d38ce68e365d05))
* **busqueda:** agrupa filtros activos en chips ([aa9790a](https://github.com/sofiagoszko/streamly/commit/aa9790a82f435eb8bdafba3fc7d84e77181b1179))
* **busqueda:** combina filtros con plataformas propias ([7073207](https://github.com/sofiagoszko/streamly/commit/7073207f5a941b6f5fa7cb80de696ff7216432bb))
* **busqueda:** conserva estado y desplazamiento al volver ([eec5a21](https://github.com/sofiagoszko/streamly/commit/eec5a2162ec90e11f8227c7a28a198b3b96fbdab))
* **busqueda:** conserva filtros al iniciar una búsqueda ([5975982](https://github.com/sofiagoszko/streamly/commit/5975982d997e41841c5abe720722ad2609a0e068))
* **busqueda:** corrige carga al volver del detalle ([837ad73](https://github.com/sofiagoszko/streamly/commit/837ad73df30400566b3b97c88f7f55332f82bc65))
* **busqueda:** corrige filtro de año y errores de TMDB ([e900ec6](https://github.com/sofiagoszko/streamly/commit/e900ec68747b039601d1c52ac4f4055e51a3628e))
* **busqueda:** corrige los puntos de la revisión del filtro por plataformas propias ([116e9b4](https://github.com/sofiagoszko/streamly/commit/116e9b4ad7c4e3b74429c0ddc3a4cdf82a5a7009))
* **busqueda:** declara dependencias directas ([d430a67](https://github.com/sofiagoszko/streamly/commit/d430a67e937ec0b3a5b52edbadbb3ca428256728))
* **busqueda:** evita consultas con año incompleto ([17830cf](https://github.com/sofiagoszko/streamly/commit/17830cfdcb6cba3900c84624b33c46a0082689da))
* **busqueda:** limpia resultados al quitar el último filtro ([cb81f1f](https://github.com/sofiagoszko/streamly/commit/cb81f1f94f788e96ddcf3faf753186e494933075))
* **busqueda:** no registra la misma búsqueda desde la misma IP durante media hora ([ab5fd9c](https://github.com/sofiagoszko/streamly/commit/ab5fd9cdb1e8a2b4c3de098843f287512bfdecf5))
* **busqueda:** ordena los filtros en grupos ([2c6fb29](https://github.com/sofiagoszko/streamly/commit/2c6fb299761bb5f04231e8b9aba19023179da137))
* **busqueda:** permite buscar sin título con filtros ([1954969](https://github.com/sofiagoszko/streamly/commit/195496905141d9808ee3008371e109db90c67abc))
* **busqueda:** registra la búsqueda sin esperar la región y ajusta las métricas ([b41001c](https://github.com/sofiagoszko/streamly/commit/b41001c76439e34e66f340d7d6a5fc63495e5a03))
* **busqueda:** reinicia filtros al cambiar el título ([fe08337](https://github.com/sofiagoszko/streamly/commit/fe08337cca0035e8df17b9f8459bff09dc46df61))
* **busqueda:** responde 404 si no existe la persona ([646552e](https://github.com/sofiagoszko/streamly/commit/646552eec001736bb907422db4693b32414e014d))
* **busqueda:** restaura páginas al volver del detalle ([b633471](https://github.com/sofiagoszko/streamly/commit/b6334711051ce0b7b7835a671c5e6ec810115664))
* **busqueda:** resuelve observaciones de la revisión ([87969f7](https://github.com/sofiagoszko/streamly/commit/87969f7190dfabc319c04c20cbc7acce7c68f797))
* **busqueda:** usa la clave v3 de TMDB ([ad06f14](https://github.com/sofiagoszko/streamly/commit/ad06f14f0c87c8c6e770bb7647b618474450ce9e))
* **cartelera:** agrega vencimiento al estado del historial ([ac2d06a](https://github.com/sofiagoszko/streamly/commit/ac2d06a4ff338b53db11bbb856cfd7d5a8f49580))
* **cartelera:** comparte vencimiento de caché con el historial ([b6a6f50](https://github.com/sofiagoszko/streamly/commit/b6a6f50109e4c4cea35b68b1fd4d15a17197e154))
* **cartelera:** consolida sesiones y actualiza portada de Cooltura ([40954ba](https://github.com/sofiagoszko/streamly/commit/40954ba3c6e999383181ad87d652b006081e9de9))
* **cartelera:** corrige cache de respuestas invalidas de TMDB ([eedb409](https://github.com/sofiagoszko/streamly/commit/eedb40985c192e31cf5d8964ab4ddd9d82167196))
* **cartelera:** corrige capas, consultas y cuota de eventos ([9a23dea](https://github.com/sofiagoszko/streamly/commit/9a23dead891e059733f4f926dde06f63344f5fa1))
* **cartelera:** corrige el año original y restaura las páginas al volver ([6a19f75](https://github.com/sofiagoszko/streamly/commit/6a19f75371c5d1a03f5603137ea15231c078e287))
* **cartelera:** habilita consultas en cuatro ciudades argentinas ([c2eccb6](https://github.com/sofiagoszko/streamly/commit/c2eccb63cf159efd4756a54fb0e11054e339ed22))
* **cartelera:** habilita horarios reales de Cinemark en CABA y Córdoba ([d3a326a](https://github.com/sofiagoszko/streamly/commit/d3a326afe3705f5f7c3cbaee432da3eb6012f2a5))
* **cartelera:** normaliza fechas de estreno de TMDB ([f58aef6](https://github.com/sofiagoszko/streamly/commit/f58aef6e059dc4da89b8dfdbc6a76a283562ed30))
* **cartelera:** permite reutilizar fuentes de datos ([88bb958](https://github.com/sofiagoszko/streamly/commit/88bb95865d7909f1bd4cca71b821b2f3648b3cd6))
* **cartelera:** resuelve conflictos del merge con main ([a6c039d](https://github.com/sofiagoszko/streamly/commit/a6c039de17cf067510c5c939e43e18c999f5fe1e))
* **cines:** corrige estado de películas ausentes en Cinemark ([343ca24](https://github.com/sofiagoszko/streamly/commit/343ca24efcb8e272d308768064f30724af76b80d))
* **cuenta:** corrige el cierre de sesiones y limita la recuperación por IP ([cde1cf2](https://github.com/sofiagoszko/streamly/commit/cde1cf2e60d27d31ede9841faa90e4d667f5d1db))
* **db:** vuelve a avisar cuando un título regresa después de avisos fallidos ([456fec2](https://github.com/sofiagoszko/streamly/commit/456fec2954a26d2e45a4356747752a03f4f932d3))
* **detalle:** conserva idiomas en memoria y limita consultas de idiomas ([ec7c9f4](https://github.com/sofiagoszko/streamly/commit/ec7c9f46cd81571b3c8de09c0a2295e84aa68f22))
* **detalle:** corrige errores y conserva la búsqueda ([50d726f](https://github.com/sofiagoszko/streamly/commit/50d726f95d4998400c2c12a9d3aa3d7bfb215dc2))
* **detalle:** usa atribucion corta junto a disponibilidad para no duplicar el pie ([105a562](https://github.com/sofiagoszko/streamly/commit/105a562dbcf59a5e570add0d95716e93b28b77c8))
* **detalle:** usa solo los deep links guardados en la comparación de regiones ([56e8646](https://github.com/sofiagoszko/streamly/commit/56e8646745e6ab7a1f0a78cfcff5a902c5cf696e))
* **detalle:** valida el enlace a TMDB antes de mostrarlo ([9e9f008](https://github.com/sofiagoszko/streamly/commit/9e9f008b863760408ae48cb05176c902850c5fa7))
* **disponibilidad:** alinea contrato y muestra modalidades ([024bd5f](https://github.com/sofiagoszko/streamly/commit/024bd5f4d6f3cbceaa776dfa94ddc0913d347e44))
* **disponibilidad:** aplica correcciones de la revision en comparacion de regiones ([1c7ac2f](https://github.com/sofiagoszko/streamly/commit/1c7ac2f7043217123fa6b65c8409374451d73d71))
* **disponibilidad:** corrige autenticación de Streaming Availability ([2007035](https://github.com/sofiagoszko/streamly/commit/20070353151d6599331151fe18260b879fde121f))
* **disponibilidad:** desactiva el job programado por defecto ([039ff96](https://github.com/sofiagoszko/streamly/commit/039ff964d9d6c97bc46fed2a9c86084f3ba50c4a))
* **disponibilidad:** persiste snapshots en una operación ([c824213](https://github.com/sofiagoszko/streamly/commit/c82421362fc6e49a109eeab166fed03713dad2ea))
* **disponibilidad:** prioriza títulos pendientes en la sincronización ([c7e50a7](https://github.com/sofiagoszko/streamly/commit/c7e50a795cda0871eb5bf68bee94e372dddb6cc1))
* **disponibilidad:** propaga los errores de base de datos ([c8aed3b](https://github.com/sofiagoszko/streamly/commit/c8aed3bb90f5f348bdd0c6ea4e7ba20f9e95fc5d))
* **disponibilidad:** reserva el cupo diario antes de consultar ([57ec637](https://github.com/sofiagoszko/streamly/commit/57ec6379faab323674410d4cf28984dcdc1ee7da))
* **disponibilidad:** respeta la región predeterminada ([a373239](https://github.com/sofiagoszko/streamly/commit/a37323963161ba3a2d33a8905f6d30221325a860))
* **docs:** modifica la cantidad necesaria de revisores y quién debe mergear los cambios aprobados ([0ea6b87](https://github.com/sofiagoszko/streamly/commit/0ea6b87827b59adc1108390c3a97a96d6d0979a7))
* **docs:** unifica quien aprueba y mergea en la guia de flujo ([8d703b3](https://github.com/sofiagoszko/streamly/commit/8d703b3899a72bafade318c87b8bb663889b57fd))
* **eventos:** agrega imagen de Plaza Moreno para eventos sin poster ([c5dae83](https://github.com/sofiagoszko/streamly/commit/c5dae83019797ddb32effbf564e52ae34c4921ef))
* **jobs:** configura el coordinador distribuido ([482522c](https://github.com/sofiagoszko/streamly/commit/482522c4145ad95e55ba5e756353c100c877a24a))
* **notificaciones:** arma la clave de idempotencia con el lote de avisos ([ec51fce](https://github.com/sofiagoszko/streamly/commit/ec51fceb2d8375b9d34d89f00d179cb885e8a56c))
* **notificaciones:** usa la misma clave de idempotencia en los reintentos ([d1e04ad](https://github.com/sofiagoszko/streamly/commit/d1e04adc13dabeca9b6d565d46d7380778a2613f))
* **plan-b:** centraliza la URL y separa las pruebas de la invitación ([b283c39](https://github.com/sofiagoszko/streamly/commit/b283c394f5c2f8493d6c15eb63b1f3afc08f04fc))
* **region:** conserva fallback ante fallos del perfil ([5da0cd1](https://github.com/sofiagoszko/streamly/commit/5da0cd1498b79dcc59bb9da63a823ac1d00614b3))
* **region:** corrige integración regional y pruebas ([3c7d2b7](https://github.com/sofiagoszko/streamly/commit/3c7d2b79b2904020ad2241802263e4e36adb55f8))
* **region:** corrige IPs, ofertas y logos según la revisión ([79d1063](https://github.com/sofiagoszko/streamly/commit/79d106310db530d61b45fe5e656825ea5cbbe6b6))
* **region:** corrige revisión y estabiliza pruebas ([7fcef57](https://github.com/sofiagoszko/streamly/commit/7fcef5791f14358507df92a2e40866a9204ff493))
* **region:** usa la región de la IP también con sesión ([b79fc9d](https://github.com/sofiagoszko/streamly/commit/b79fc9d0ecf47594ad59f2a551460ba48c6f43f9))
* **region:** usa la región de la IP también con sesión y deploy via ngrok ([94b4976](https://github.com/sofiagoszko/streamly/commit/94b497665341b51b0724744ccb5cafe804899a63))
* **titulo:** descarta los add-ons de Streaming Availability al normalizar ([e033d64](https://github.com/sofiagoszko/streamly/commit/e033d649bec5dcff1eb7ed492c618d86c27ede5c))
* **titulo:** usa solo el deep link del mismo tipo de oferta ([90a1707](https://github.com/sofiagoszko/streamly/commit/90a1707a99999f89c8a9921cbd96fbbdbb2a3880))
* **watchlist:** ajusta vista responsive ([c2f57a1](https://github.com/sofiagoszko/streamly/commit/c2f57a1de01b7c5c250da97e9dc6c476ee77a35e))
* **watchlist:** corrige paginación y actualización de la lista ([2858caf](https://github.com/sofiagoszko/streamly/commit/2858caff6bd8ed3fa6729144c03a3b5bc1e97136))
* **watchlist:** deriva la carga del estado consultado ([79c9078](https://github.com/sofiagoszko/streamly/commit/79c907845b071c144e5ee1a998175355615a5e71))
* **watchlist:** pagina los títulos con avisos activos ([05bbf99](https://github.com/sofiagoszko/streamly/commit/05bbf99f18ebc51092e4f23f55f3e69cd8e43e88))
* **watchlist:** restaura títulos para sincronización ([379de25](https://github.com/sofiagoszko/streamly/commit/379de25b0042af8ed90bff8b5dad18c52d7b4d93))
* **watchlist:** serializa cambios de la lista ([008845f](https://github.com/sofiagoszko/streamly/commit/008845f4f1740efdf9ae0327224acc3c4fb00230))
* **web:** agranda el botón del avatar y quita aria-disabled de las acciones de cuenta ([4498ee0](https://github.com/sofiagoszko/streamly/commit/4498ee03b8d7bd7941906faaa83fb2a42b697546))
* **web:** alinea paleta y accesibilidad ([47fee03](https://github.com/sofiagoszko/streamly/commit/47fee038b627b53e61af2a0c0fcb329b742912a5))
* **web:** elimina layout duplicado y píldora de búsqueda + botón cargar más ([fc9238f](https://github.com/sofiagoszko/streamly/commit/fc9238f265a2ca6d59932ed446618ab4c922f45d))
* **web:** ignora guardados pendientes de otra sesión al cambiar de usuario ([efc8be0](https://github.com/sofiagoszko/streamly/commit/efc8be0970554e7af21abd77e0f0210c8b59a918))
* **web:** muestra Última región detectada cuando la región sale del perfil ([d82d453](https://github.com/sofiagoszko/streamly/commit/d82d453c8609f51cec51cbb189c50c4891ef7d20))
* **web:** reintenta cargar las plataformas propias si falló la carga ([1003e57](https://github.com/sofiagoszko/streamly/commit/1003e575f353b34f26adf9a0680bef478cc7e285))

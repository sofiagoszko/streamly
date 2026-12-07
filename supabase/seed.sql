-- Datos iniciales. Idempotente: se puede correr más de una vez.
-- Lo aplica el CI en la base temporal. La base del proyecto ya tiene estos datos: si se
-- agregan datos nuevos, van también en una migración para que lleguen a la base.

insert into public.fuente_datos (nombre, url, texto_atribucion) values
  ('TMDB', 'https://www.themoviedb.org',
   'Este producto usa la API de TMDB pero no está avalado ni certificado por TMDB.'),
  ('JustWatch', 'https://www.justwatch.com',
   'Datos de disponibilidad provistos por JustWatch.'),
  ('Streaming Availability', 'https://www.movieofthenight.com/about/api',
   'Enlaces provistos por Streaming Availability API (Movie of the Night).')
on conflict (nombre) do nothing;

-- tmdb_provider_id: verificar contra GET /watch/providers/movie?watch_region=AR
-- url_busqueda queda en null hasta completar el relevamiento de deep links por plataforma.
insert into public.plataforma (tmdb_provider_id, nombre, url_home, logo_path) values
  (8,    'Netflix',            'https://www.netflix.com',       '/rK1KljqmbvO9HQa1PBFLILWah72.png'),
  (119,  'Amazon Prime Video', 'https://www.primevideo.com',    '/gMZdpavHmxFNnLpMHwVxfqeux2g.png'),
  (337,  'Disney Plus',        'https://www.disneyplus.com',    '/5eZ872CghnHFLB1j8grszbrx0dx.png'),
  (1899, 'HBO Max',            'https://www.hbomax.com',        '/skypuy7SXuugIQeYg0IglmzoKaS.png'),
  (350,  'Apple TV+',          'https://tv.apple.com',          '/9icYBfYFcwgCbky5VdGUIKJ4C5i.png'),
  (531,  'Paramount Plus',     'https://www.paramountplus.com', '/pkx3klJlwW5JdtaulvDx6hDNtch.png'),
  (283,  'Crunchyroll',        'https://www.crunchyroll.com',   '/uFL3c4Cq8M6WoLymlC5Y8bmGytV.png'),
  (11,   'MUBI',               'https://mubi.com',              '/k7iSlvgWzZuO4zU5PcBjhABMuia.png')
on conflict (tmdb_provider_id) do nothing;

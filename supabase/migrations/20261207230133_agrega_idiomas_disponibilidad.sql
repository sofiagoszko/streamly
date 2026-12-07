-- Idiomas de audio y subtítulos de cada oferta, con los códigos ISO 639 que informa
-- Streaming Availability (por ejemplo 'es', 'spa', 'eng'). La API los traduce al mostrarlos.
-- Nullable: null es que todavía no se consultaron (las filas anteriores a esta migración y
-- las que agrega la sincronización diaria); '{}' es que se consultaron y no hay datos.

alter table public.disponibilidad
  add column audios text[]
    check (array_to_string(audios, ',') ~ '^([a-z]{2,3}(,[a-z]{2,3})*)?$'),
  add column subtitulos text[]
    check (array_to_string(subtitulos, ',') ~ '^([a-z]{2,3}(,[a-z]{2,3})*)?$');

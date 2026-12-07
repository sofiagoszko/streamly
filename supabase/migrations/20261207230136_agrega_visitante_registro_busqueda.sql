-- «Textos más buscados» cuenta personas distintas en lugar de búsquedas registradas, para
-- que el mínimo de MIN_CANTIDAD_TEXTO_BUSCADO signifique «al menos esa cantidad de personas».
-- visitante es un HMAC-SHA256 en hexadecimal del id de usuario o de la IP, calculado por la
-- API con una clave que nunca llega a la base: no permite volver a la IP ni al usuario.
-- Nullable: las búsquedas anteriores a esta migración o registradas sin la clave no lo tienen.

alter table public.registro_busqueda
  add column visitante char(64) check (visitante ~ '^[0-9a-f]{64}$');

-- Igual que en 20261113215341_agrega_datos_metricas.sql, salvo el ranking de textos: cuenta
-- visitantes distintos y cada búsqueda sin visitante como una persona distinta, así los
-- totales del historial no cambian de golpe.
create or replace function public.obtener_metricas_admin(p_desde timestamptz, p_generos jsonb)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with
  items_periodo as (
    select wi.usuario_id, wi.titulo_id
    from public.watchlist_item as wi
    where p_desde is null or wi.agregado_en >= p_desde
  ),
  busquedas_periodo as (
    select rb.id, rb.texto, rb.tipo, rb.genero, rb.region, rb.visitante
    from public.registro_busqueda as rb
    where p_desde is null or rb.creada_en >= p_desde
  ),
  generos_app as (
    select
      g.key as genero,
      array(select jsonb_array_elements_text(g.value)::integer) as tmdb_ids
    from jsonb_each(coalesce(p_generos, '{}'::jsonb)) as g
  )
  select jsonb_build_object(
    'totales', jsonb_build_object(
      'usuarios', (select count(*) from public.perfil),
      'usuariosNuevos', (
        select count(*) from public.perfil as p
        where p_desde is null or p.creado_en >= p_desde
      ),
      'titulosWatchlist', (select count(*) from public.watchlist_item),
      'titulosWatchlistNuevos', (select count(*) from items_periodo),
      'regionesActivas', (select count(distinct p.region) from public.perfil as p),
      'plataformasElegidas', (
        select count(distinct up.plataforma_id) from public.usuario_plataforma as up
      )
    ),
    'watchlist', jsonb_build_object(
      'generos', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object('genero', r.genero, 'cantidad', r.cantidad)
            order by r.cantidad desc, r.genero
          ),
          '[]'::jsonb
        )
        from (
          select ga.genero, count(*) as cantidad
          from items_periodo as i
          join public.titulo as t on t.id = i.titulo_id
          join generos_app as ga on t.generos_tmdb && ga.tmdb_ids
          group by ga.genero
        ) as r
      ),
      'tipos', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object('tipo', r.tipo, 'cantidad', r.cantidad)
            order by r.cantidad desc, r.tipo
          ),
          '[]'::jsonb
        )
        from (
          select t.tipo, count(*) as cantidad
          from items_periodo as i
          join public.titulo as t on t.id = i.titulo_id
          group by t.tipo
        ) as r
      ),
      -- Usuarios distintos que agregaron algo en el período, por región del perfil
      'regiones', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object('region', r.region, 'cantidad', r.cantidad)
            order by r.cantidad desc, r.region
          ),
          '[]'::jsonb
        )
        from (
          select p.region, count(distinct i.usuario_id) as cantidad
          from items_periodo as i
          join public.perfil as p on p.id = i.usuario_id
          where p.region is not null
          group by p.region
        ) as r
      )
    ),
    'busquedas', jsonb_build_object(
      'textos', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object('texto', r.texto, 'cantidad', r.cantidad)
            order by r.cantidad desc, r.texto
          ),
          '[]'::jsonb
        )
        from (
          select b.texto, count(distinct coalesce(b.visitante, b.id::text)) as cantidad
          from busquedas_periodo as b
          where b.texto is not null
          group by b.texto
          order by cantidad desc, b.texto
          limit 10
        ) as r
      ),
      'generos', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object('genero', r.genero, 'cantidad', r.cantidad)
            order by r.cantidad desc, r.genero
          ),
          '[]'::jsonb
        )
        from (
          select b.genero, count(*) as cantidad
          from busquedas_periodo as b
          where b.genero is not null
          group by b.genero
        ) as r
      ),
      'tipos', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object('tipo', r.tipo, 'cantidad', r.cantidad)
            order by r.cantidad desc, r.tipo
          ),
          '[]'::jsonb
        )
        from (
          select b.tipo, count(*) as cantidad
          from busquedas_periodo as b
          where b.tipo is not null
          group by b.tipo
        ) as r
      ),
      'regiones', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object('region', r.region, 'cantidad', r.cantidad)
            order by r.cantidad desc, r.region
          ),
          '[]'::jsonb
        )
        from (
          select b.region, count(*) as cantidad
          from busquedas_periodo as b
          where b.region is not null
          group by b.region
        ) as r
      )
    ),
    'plataformas', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('plataformaId', r.plataforma_id, 'cantidad', r.cantidad)
          order by r.cantidad desc, r.plataforma_id
        ),
        '[]'::jsonb
      )
      from (
        select up.plataforma_id, count(*) as cantidad
        from public.usuario_plataforma as up
        where p_desde is null or up.agregada_en >= p_desde
        group by up.plataforma_id
      ) as r
    )
  );
$$;

revoke execute on function public.obtener_metricas_admin(timestamptz, jsonb)
  from public, anon, authenticated;
grant execute on function public.obtener_metricas_admin(timestamptz, jsonb)
  to service_role;

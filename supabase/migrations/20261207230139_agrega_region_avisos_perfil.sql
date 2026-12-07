-- Región en la que se avisa a cada usuario cuando llega un título de su watchlist.
-- Hasta ahora los avisos usaban perfil.region, que es la última región detectada por IP:
-- una sola visita con VPN o desde otro país cambiaba la región de los avisos.
-- Nullable: null sigue usando la región detectada, así que nada cambia para quien no elige.

alter table public.perfil
  add column region_avisos char(2) check (region_avisos ~ '^[A-Z]{2}$');

-- Igual que en 20261021200000_reavisa_tras_avisos_fallidos.sql, salvo la región del usuario:
-- la de los avisos si la eligió, si no la detectada y, si no hay ninguna, la predeterminada.
create or replace function public.registrar_verificacion_disponibilidad(
  p_titulo_id bigint,
  p_region char(2),
  p_region_predeterminada char(2)
)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_disponible_antes boolean;
  v_disponible boolean;
  v_avisos integer := 0;
begin
  -- Bloquea la verificación anterior para que dos ejecuciones simultáneas
  -- no generen el mismo aviso.
  select disponible
  into v_disponible_antes
  from public.verificacion_disponibilidad
  where titulo_id = p_titulo_id
    and region = p_region
  for update;

  v_disponible := exists (
    select 1
    from public.disponibilidad
    where titulo_id = p_titulo_id
      and region = p_region
      and vigente
  );

  -- v_disponible_antes es null en la primera consulta: no se avisa.
  if v_disponible_antes = false and v_disponible then
    -- Los avisos que fallaron son de la llegada anterior: se reemplazan por los de esta.
    delete from public.notificacion
    where titulo_id = p_titulo_id
      and region = p_region
      and estado = 'fallida';

    insert into public.notificacion (usuario_id, titulo_id, plataforma_id, region)
    select distinct w.usuario_id, w.titulo_id, d.plataforma_id, d.region
    from public.watchlist_item as w
    join public.perfil as p on p.id = w.usuario_id
    join public.disponibilidad as d on d.titulo_id = w.titulo_id
    where w.titulo_id = p_titulo_id
      and w.aviso_activo
      and coalesce(p.region_avisos, p.region, p_region_predeterminada) = p_region
      and d.region = p_region
      and d.vigente
    on conflict do nothing;

    get diagnostics v_avisos = row_count;
  end if;

  insert into public.verificacion_disponibilidad (titulo_id, region, disponible, verificada_en)
  values (p_titulo_id, p_region, v_disponible, now())
  on conflict (titulo_id, region) do update
    set disponible = excluded.disponible,
        verificada_en = excluded.verificada_en;

  return v_avisos;
end;
$$;

revoke execute on function public.registrar_verificacion_disponibilidad(bigint, char, char)
  from public, anon, authenticated;
grant execute on function public.registrar_verificacion_disponibilidad(bigint, char, char)
  to service_role;

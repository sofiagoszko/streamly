do $$
declare
  tablas_sin_rls text;
  funciones_expuestas text;
  vistas_expuestas text;
  politicas text;
begin
  select string_agg(c.relname, ', ' order by c.relname)
    into tablas_sin_rls
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
    and not c.relrowsecurity;

  select string_agg(p.oid::regprocedure::text, ', ' order by p.oid::regprocedure::text)
    into funciones_expuestas
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and not exists (
      select 1 from pg_depend d
      where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
    )
    and (
      has_function_privilege('anon', p.oid, 'execute')
      or has_function_privilege('authenticated', p.oid, 'execute')
    );

  select string_agg(c.relname, ', ' order by c.relname)
    into vistas_expuestas
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('v', 'm')
    and not coalesce(c.reloptions && array['security_invoker=true', 'security_invoker=on'], false)
    and (
      has_table_privilege('anon', c.oid, 'select')
      or has_table_privilege('authenticated', c.oid, 'select')
    );

  select string_agg(format('%s (%s)', policyname, tablename), ', ' order by tablename, policyname)
    into politicas
  from pg_policies
  where schemaname = 'public';

  if tablas_sin_rls is not null then
    raise warning 'Tablas de public sin row level security: %', tablas_sin_rls;
  end if;
  if funciones_expuestas is not null then
    raise warning 'Funciones de public que anon o authenticated pueden ejecutar: %', funciones_expuestas;
  end if;
  if vistas_expuestas is not null then
    raise warning 'Vistas de public que anon o authenticated pueden leer salteando RLS: %', vistas_expuestas;
  end if;
  if politicas is not null then
    raise warning 'Políticas de RLS en public, donde no tiene que haber ninguna: %', politicas;
  end if;

  if coalesce(tablas_sin_rls, funciones_expuestas, vistas_expuestas, politicas) is not null then
    raise exception 'La base no cumple las reglas de seguridad de AGENTS.md';
  end if;
end
$$;

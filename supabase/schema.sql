-- =============================================================
-- Levantamiento CAPEX Campamentos – Base de datos en Supabase
-- Ejecutar completo en: Supabase → SQL Editor → New query → Run
-- Se puede volver a ejecutar sin perder datos (es idempotente).
-- =============================================================

-- 1) PERFILES: quién es cada usuario y qué puede hacer
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  correo text,
  nombre text,
  encargado text,                       -- Christian, Daniel, Franklin, Hellen, Jean (vacío para Jefatura)
  rol text not null default 'encargado' check (rol in ('encargado', 'jefatura')),
  creado timestamptz not null default now()
);

-- Crea el perfil automáticamente cuando se agrega un usuario
create or replace function public.crear_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, correo) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
for each row execute function public.crear_perfil();

-- Perfiles de usuarios que ya existían antes de este script
insert into public.perfiles (id, correo)
select id, email from auth.users
on conflict (id) do nothing;

-- ¿El usuario que hace la consulta puede editar?
create or replace function public.puede_editar()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'encargado');
$$;

-- 2) DATOS GENERALES (una fila por campamento)
create table if not exists public.campamentos (
  id text primary key,                  -- nombre del campamento (p. ej. GRANMAR)
  datos jsonb not null,                 -- campos con las mismas letras del Excel (A, B, C…)
  u bigint not null default 0,          -- momento de la última edición en el celular (ms)
  editado_por uuid references auth.users (id),
  servidor timestamptz not null default now()   -- momento en que llegó al servidor
);

-- 3) FICHAS (dormitorios, cocina, bodegas, talleres, baterías, agua, aguas negras)
create table if not exists public.fichas (
  id text primary key,                  -- código de ficha (p. ej. DOR-D001)
  hoja text not null,                   -- DOR, COC, BOD, TAL, SSH, AGU, ANE
  campamento text not null,
  datos jsonb not null,
  u bigint not null default 0,
  borrada boolean not null default false,   -- las fichas eliminadas se marcan, no se borran
  editado_por uuid references auth.users (id),
  servidor timestamptz not null default now()
);
create index if not exists fichas_servidor_idx on public.fichas (servidor);
create index if not exists campamentos_servidor_idx on public.campamentos (servidor);

-- 4) REGLAS AL GUARDAR: gana la versión más reciente y se registra quién editó
create or replace function public.al_guardar()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.u < old.u then
    return old;                         -- llegó una versión más antigua: se ignora
  end if;
  new.editado_por := auth.uid();
  new.servidor := clock_timestamp();
  return new;
end $$;

drop trigger if exists antes_guardar on public.campamentos;
create trigger antes_guardar before insert or update on public.campamentos
for each row execute function public.al_guardar();

drop trigger if exists antes_guardar on public.fichas;
create trigger antes_guardar before insert or update on public.fichas
for each row execute function public.al_guardar();

-- 5) SEGURIDAD (RLS): sin iniciar sesión no se puede leer ni escribir nada
alter table public.perfiles enable row level security;
alter table public.campamentos enable row level security;
alter table public.fichas enable row level security;

drop policy if exists "ver mi perfil" on public.perfiles;
create policy "ver mi perfil" on public.perfiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "leer campamentos" on public.campamentos;
create policy "leer campamentos" on public.campamentos
  for select to authenticated using (true);
drop policy if exists "crear campamentos" on public.campamentos;
create policy "crear campamentos" on public.campamentos
  for insert to authenticated with check (public.puede_editar());
drop policy if exists "editar campamentos" on public.campamentos;
create policy "editar campamentos" on public.campamentos
  for update to authenticated using (public.puede_editar()) with check (public.puede_editar());

drop policy if exists "leer fichas" on public.fichas;
create policy "leer fichas" on public.fichas
  for select to authenticated using (true);
drop policy if exists "crear fichas" on public.fichas;
create policy "crear fichas" on public.fichas
  for insert to authenticated with check (public.puede_editar());
drop policy if exists "editar fichas" on public.fichas;
create policy "editar fichas" on public.fichas
  for update to authenticated using (public.puede_editar()) with check (public.puede_editar());

-- Nadie puede borrar filas desde la app (solo se marcan como borradas)
revoke delete on public.campamentos, public.fichas, public.perfiles from anon, authenticated;
revoke all on public.campamentos, public.fichas, public.perfiles from anon;
grant select, insert, update on public.campamentos, public.fichas to authenticated;
grant select on public.perfiles to authenticated;


-- 6) INICIO DE SESIÓN CON USUARIO (además del correo)
alter table public.perfiles add column if not exists usuario text;
create unique index if not exists perfiles_usuario_idx on public.perfiles (lower(usuario));

-- Devuelve el correo de un usuario exacto (no permite listar usuarios)
create or replace function public.correo_de_usuario(u text)
returns text language sql stable security definer set search_path = public as $$
  select correo from public.perfiles where lower(usuario) = lower(trim(u)) limit 1;
$$;
revoke all on function public.correo_de_usuario(text) from public;
grant execute on function public.correo_de_usuario(text) to anon, authenticated;

-- =============================================================
-- ADMINISTRACIÓN (ejecutar aparte cuando se agregue un usuario)
-- Asignar nombre, encargado y rol a un usuario por su correo:
--
-- update public.perfiles set nombre = 'Daniel Vargas', usuario = 'basesiso27', encargado = 'Daniel', rol = 'encargado'
-- where correo = 'correo@ejemplo.com';
--
-- Usuario de Jefatura (solo lectura):
-- update public.perfiles set nombre = 'Jefatura', encargado = null, rol = 'jefatura'
-- where correo = 'correo@ejemplo.com';
-- =============================================================

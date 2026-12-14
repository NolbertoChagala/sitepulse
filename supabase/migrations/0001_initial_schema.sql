-- ============================================================================
-- SitePulse - Esquema Inicial de Base de Datos (PostgreSQL / Supabase)
-- ============================================================================

-- 1. EXTENSIONES
create extension if not exists "pgcrypto";

-- 2. FUNCIÓN GENÉRICA PARA UPDATED_AT
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- TABLA: profiles (Perfil operativo del ingeniero)
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  short_name text not null,
  company text not null default 'SAFETI',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger on_profiles_updated
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Trigger automático: crea el perfil cuando se registra un usuario en Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  raw_name text;
begin
  raw_name := upper(coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  insert into public.profiles (id, full_name, short_name, company)
  values (
    new.id,
    raw_name,
    upper(coalesce(new.raw_user_meta_data->>'short_name', raw_name)),
    upper(coalesce(new.raw_user_meta_data->>'company', 'SAFETI'))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- TABLA: branches (Catálogo Inteligente de Sucursales / CR + Google Maps)
-- ============================================================================
create table public.branches (
  id uuid primary key default gen_random_uuid(),
  cr_code text not null unique,
  name text not null,
  client text not null default 'BBVA',
  city text not null default 'CANCÚN',
  maps_url text not null,
  access_notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_branches_cr_code on public.branches(cr_code);
create index idx_branches_client_city on public.branches(client, city);

create trigger on_branches_updated
  before update on public.branches
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- TABLA: report_templates (Catálogo de Plantillas Dinámicas de Reporte)
-- ============================================================================
create table public.report_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  client_filter text default 'GENERAL',
  body_template text not null,
  force_uppercase boolean not null default true,
  is_default boolean not null default false,
  is_shared boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_templates_user_id on public.report_templates(user_id);

create trigger on_report_templates_updated
  before update on public.report_templates
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- TABLA: service_tickets (Bitácora Diaria, SLA 30 min y Control de Horas)
-- ============================================================================
create table public.service_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  project text not null default 'RT26 TH B1',
  folio text not null,
  cr_raw text not null,
  activity text,
  equipment_meta jsonb not null default '{}'::jsonb,
  current_status text not null default '',
  status_history jsonb not null default '[]'::jsonb,
  sla_timer_started_at timestamptz,
  transit_started_at timestamptz,
  arrived_at timestamptz,
  closed_at timestamptz,
  waiting_minutes integer not null default 0 check (waiting_minutes >= 0),
  service_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_tickets_user_date on public.service_tickets(user_id, service_date desc);
create index idx_tickets_folio on public.service_tickets(folio);

create trigger on_service_tickets_updated
  before update on public.service_tickets
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- SEGURIDAD: ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.branches enable row level security;
alter table public.report_templates enable row level security;
alter table public.service_tickets enable row level security;

-- 1. Políticas de profiles: cada ingeniero ve y edita su propio perfil
create policy "Usuarios ven su propio perfil"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Usuarios actualizan su propio perfil"
  on public.profiles for update
  using (auth.uid() = id);

-- 2. Políticas de branches: catálogo colaborativo entre técnicos autenticados
create policy "Usuarios autenticados consultan sucursales"
  on public.branches for select
  to authenticated
  using (true);

create policy "Usuarios autenticados registran sucursales"
  on public.branches for insert
  to authenticated
  with check (auth.uid() = created_by);

create policy "Usuarios autenticados editan sucursales"
  on public.branches for update
  to authenticated
  using (true);

-- 3. Políticas de report_templates: ven plantillas compartidas o propias
create policy "Usuarios ven plantillas propias o compartidas"
  on public.report_templates for select
  to authenticated
  using (is_shared = true or auth.uid() = user_id);

create policy "Usuarios crean sus propias plantillas"
  on public.report_templates for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Usuarios editan sus propias plantillas"
  on public.report_templates for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Usuarios eliminan sus propias plantillas"
  on public.report_templates for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4. Políticas de service_tickets: bitácora estrictamente privada por técnico
create policy "Usuarios gestionan solo sus propios tickets"
  on public.service_tickets for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- DATOS SEMILLA INICIALES (Plantillas base compartidas)
-- ============================================================================
insert into public.report_templates (name, client_filter, body_template, force_uppercase, is_default, is_shared)
values
(
  'Seguimiento Estándar (Grupo)',
  'GENERAL',
  E'PROYECTO: {{PROYECTO}}\nFECHA: {{FECHA}}\nFOLIO: {{FOLIO}}\nCR: {{CR}}\nINGENIERO: {{INGENIERO}}\nESTATUS: {{ESTATUS}}\nACTIVIDAD: {{ACTIVIDAD}}',
  true,
  true,
  true
),
(
  'Cierre Técnico con Equipo',
  'BBVA',
  E'PROYECTO: {{PROYECTO}}\nFECHA: {{FECHA}}\nFOLIO: {{FOLIO}}\nCR: {{CR}}\nINGENIERO: {{INGENIERO}}\nEQUIPO / SERIE: {{SERIE}}\nSIAF: {{SIAF}}\nESTATUS: {{ESTATUS}}',
  true,
  false,
  true
),
(
  'Solicitud de Correo / Acceso',
  'BBVA',
  E'APOYO CON CORREO DE ACCESO PARA SUCURSAL:\nCR: {{CR}}\nFOLIO: {{FOLIO}}\nINGENIERO: {{INGENIERO}}\nACTIVIDAD: {{ACTIVIDAD}}',
  true,
  false,
  true
);
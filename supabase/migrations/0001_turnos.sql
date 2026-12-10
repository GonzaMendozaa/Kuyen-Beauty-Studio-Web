-- Küyen Beauty Studio: esquema de turnos para Supabase (Postgres)
create extension if not exists btree_gist;

create table categorias (
  id text primary key,
  nombre text not null,
  orden int not null default 0
);

create table servicios (
  id text primary key,
  categoria_id text not null references categorias(id),
  nombre text not null,
  detalle text,
  duracion_min int not null check (duracion_min > 0),
  precio numeric(10,2) not null,
  precio_desde boolean not null default false,
  activo boolean not null default true
);

create table profesionales (
  id text primary key,
  nombre text not null,
  rol text,
  foto_url text,
  activo boolean not null default true
);

create table profesional_categorias (
  profesional_id text references profesionales(id) on delete cascade,
  categoria_id text references categorias(id) on delete cascade,
  primary key (profesional_id, categoria_id)
);

-- 0 = domingo … 6 = sábado
create table horarios (
  dia_semana int primary key check (dia_semana between 0 and 6),
  abre time,
  cierra time
);

create table clientas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text not null unique,
  email text,
  creado_en timestamptz not null default now()
);

create type estado_turno as enum ('confirmado', 'cancelado', 'realizado', 'ausente');

create table turnos (
  id uuid primary key default gen_random_uuid(),
  clienta_id uuid not null references clientas(id),
  servicio_id text not null references servicios(id),
  profesional_id text not null references profesionales(id),
  inicio timestamptz not null,
  fin timestamptz not null,
  estado estado_turno not null default 'confirmado',
  notas text,
  recordatorio_24h_enviado boolean not null default false,
  recordatorio_2h_enviado boolean not null default false,
  creado_en timestamptz not null default now(),
  check (fin > inicio),
  -- impide turnos superpuestos para la misma profesional
  constraint sin_superposicion exclude using gist (
    profesional_id with =,
    tstzrange(inicio, fin) with &&
  ) where (estado = 'confirmado')
);

create index turnos_inicio_idx on turnos (inicio);

-- Bloqueos manuales (vacaciones, feriados, horario tomado por fuera del sistema)
create table bloqueos (
  id uuid primary key default gen_random_uuid(),
  profesional_id text references profesionales(id), -- null = todo el estudio
  inicio timestamptz not null,
  fin timestamptz not null,
  motivo text
);

-- RLS: el público solo lee el catálogo; las reservas entran por Server Action con service role.
alter table categorias enable row level security;
alter table servicios enable row level security;
alter table profesionales enable row level security;
alter table profesional_categorias enable row level security;
alter table horarios enable row level security;
alter table clientas enable row level security;
alter table turnos enable row level security;
alter table bloqueos enable row level security;

create policy "catalogo publico" on categorias for select using (true);
create policy "catalogo publico" on servicios for select using (activo);
create policy "catalogo publico" on profesionales for select using (activo);
create policy "catalogo publico" on profesional_categorias for select using (true);
create policy "catalogo publico" on horarios for select using (true);

-- El equipo del estudio (usuarios autenticados) gestiona todo
create policy "equipo" on clientas for all to authenticated using (true) with check (true);
create policy "equipo" on turnos for all to authenticated using (true) with check (true);
create policy "equipo" on bloqueos for all to authenticated using (true) with check (true);

-- Realtime para el panel del estudio
alter publication supabase_realtime add table turnos;

-- Recordatorios: pg_cron llama cada 15 minutos a la Edge Function que envía por WhatsApp.
-- Activar cuando existan la función y las credenciales de Twilio:
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
-- select cron.schedule('recordatorios-turnos', '*/15 * * * *', $$
--   select net.http_post(
--     url := 'https://<proyecto>.supabase.co/functions/v1/enviar-recordatorios',
--     headers := jsonb_build_object('Authorization', 'Bearer ' || current_setting('app.service_key'))
--   );
-- $$);

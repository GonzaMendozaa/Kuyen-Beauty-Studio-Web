-- Küyen: caja, comisiones, cierre del día y roles del panel

alter table profesionales add column comision numeric(5,2) not null default 40 check (comision between 0 and 100);
alter table profesionales add column dias_trabajo int[] not null default '{1,2,3,4,5,6}';

create type medio_pago as enum ('efectivo', 'transferencia', 'debito', 'credito');

-- un cobro por turno (monto del servicio + propina, que va entera a la profesional)
create table cobros (
  turno_id uuid primary key references turnos(id) on delete cascade,
  monto numeric(10,2) not null check (monto > 0),
  propina numeric(10,2) not null default 0,
  medio medio_pago not null,
  -- la comisión se guarda al cobrar, así un cambio de % no altera días ya cerrados
  comision_pct numeric(5,2) not null,
  cobrado_por uuid references auth.users(id),
  creado_en timestamptz not null default now()
);

create table cierres (
  fecha date primary key,
  cerrado_por uuid references auth.users(id),
  cerrado_en timestamptz not null default now(),
  total numeric(12,2) not null,
  comisiones numeric(12,2) not null,
  propinas numeric(12,2) not null
);

-- usuarios del panel y su rol
create type rol_panel as enum ('duena', 'profesional');
create table usuarios_panel (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rol rol_panel not null,
  profesional_id text references profesionales(id)
);

alter table cobros enable row level security;
alter table cierres enable row level security;
alter table usuarios_panel enable row level security;

create or replace function es_duena() returns boolean language sql stable as $$
  select exists (select 1 from usuarios_panel where user_id = auth.uid() and rol = 'duena')
$$;

create policy "duena gestiona caja" on cobros for all to authenticated using (es_duena()) with check (es_duena());
create policy "duena gestiona cierres" on cierres for all to authenticated using (es_duena()) with check (es_duena());
create policy "cada uno ve su usuario" on usuarios_panel for select to authenticated using (user_id = auth.uid() or es_duena());

-- una profesional solo ve sus propios turnos (reemplaza la política "equipo" de 0001)
drop policy "equipo" on turnos;
create policy "duena ve todo" on turnos for all to authenticated using (es_duena()) with check (es_duena());
create policy "profesional ve lo suyo" on turnos for select to authenticated
  using (profesional_id = (select profesional_id from usuarios_panel where user_id = auth.uid()));

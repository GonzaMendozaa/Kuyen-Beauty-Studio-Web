-- Küyen: catálogo editable desde el panel, extras cobrados durante el turno y medios de pago reales.

-- Categorías con descripción, foto, pausa y extras frecuentes (se ofrecen al cobrar)
alter table categorias add column bajada text;
alter table categorias add column foto_url text;
alter table categorias add column activa boolean not null default true;

create table extras_frecuentes (
  id uuid primary key default gen_random_uuid(),
  categoria_id text not null references categorias(id) on delete cascade,
  descripcion text not null,
  monto numeric(10,2) not null check (monto > 0)
);

-- Lo que se sumó durante el turno, con su precio en el momento del cobro
create table cobro_extras (
  id uuid primary key default gen_random_uuid(),
  turno_id uuid not null references cobros(turno_id) on delete cascade,
  descripcion text not null,
  monto numeric(10,2) not null check (monto > 0)
);

-- Medios de pago: el estudio cobra en efectivo o transferencia; "otro" para casos aislados.
alter type medio_pago add value if not exists 'otro';
-- débito y crédito quedan en el enum por compatibilidad, pero el panel ya no los ofrece.

-- Totales del cierre separados por medio, para el historial y la exportación
alter table cierres add column efectivo numeric(12,2) not null default 0;
alter table cierres add column transferencia numeric(12,2) not null default 0;
alter table cierres add column otro numeric(12,2) not null default 0;
alter table cierres add column extras numeric(12,2) not null default 0;

alter table extras_frecuentes enable row level security;
alter table cobro_extras enable row level security;
-- lectura pública de extras (no son sensibles); escritura solo administración
create policy extras_lectura on extras_frecuentes for select using (true);
create policy extras_admin on extras_frecuentes for all using (es_duena()) with check (es_duena());
create policy cobro_extras_admin on cobro_extras for all using (es_duena()) with check (es_duena());
-- catálogo: escritura solo administración
create policy categorias_admin on categorias for all using (es_duena()) with check (es_duena());
create policy servicios_admin on servicios for all using (es_duena()) with check (es_duena());

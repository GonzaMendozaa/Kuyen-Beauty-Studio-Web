-- Küyen: puestos del equipo. Además de profesionales y dueña, hay personal de recepción y caja
-- que trabaja en el local pero no atiende servicios (no aparece en la reserva ni en la agenda).
create type puesto_equipo as enum ('profesional', 'duena', 'recepcion');
alter table profesionales add column puesto puesto_equipo not null default 'profesional';
update profesionales set puesto = 'duena' where es_duena;

alter type rol_panel add value if not exists 'recepcion';

-- recepción puede leer la agenda completa y registrar cobros y cierres, pero no editar catálogo ni equipo
create or replace function puede_caja() returns boolean language sql stable as $$
  select exists (select 1 from usuarios_panel where user_id = auth.uid() and rol in ('duena', 'recepcion'))
$$;
create policy cobros_caja on cobros for all using (puede_caja()) with check (puede_caja());
create policy cierres_caja on cierres for all using (puede_caja()) with check (puede_caja());

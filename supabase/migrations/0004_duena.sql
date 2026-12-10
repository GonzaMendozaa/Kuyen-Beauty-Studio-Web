-- Küyen: la dueña también atiende. Es una profesional más en la agenda y la reserva,
-- con acceso completo al panel; lo que cobra no lleva comisión.
alter table profesionales add column es_duena boolean not null default false;

-- vincula cada usuario del panel con su ficha de profesional (la dueña y el equipo)
alter table usuarios_panel add column if not exists profesional_id text references profesionales(id);

-- coherencia: una dueña no tiene comisión
alter table profesionales add constraint duena_sin_comision check (not es_duena or comision = 0);

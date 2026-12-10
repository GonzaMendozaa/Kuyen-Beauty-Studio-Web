# Stack recomendado para producción

Sale del video de referencia "Base del proyecto y Tecnologías a Utilizar" (Stack 1, producción directa). Se leyó de la pantalla; el audio no se pudo transcribir desde el entorno.

| Capa | Tecnología | Para qué |
| --- | --- | --- |
| Interfaz y lógica | **Next.js (App Router) + Server Actions** | Web de clientas y panel del estudio; las reservas se guardan con Server Actions, sin API aparte |
| Datos | **Supabase**: Postgres, Auth, Realtime, Edge Functions | Agenda compartida, login del estudio, panel que se actualiza en vivo |
| Reloj | **pg_cron** (nativo de Supabase) | Dispara recordatorios 24 h y 2 h antes del turno |
| Mensajería | **Twilio WhatsApp API** (o la API oficial de WhatsApp Business) | Confirmaciones y recordatorios por WhatsApp |
| Email | **Resend** (o Brevo) | Comprobantes y confirmaciones por mail |
| Hosting | **Vercel** | Deploy de Next.js |

Capas del sistema según la referencia: **clientas** (reservan desde el celular), **administradoras** (ven la agenda del día en vivo) y **recordatorios automáticos**.

## Dos aplicaciones, dos links

- **Web de clientas** (por ejemplo `kuyen.com.ar`): landing, reserva y "mis turnos". Sin login ni gestión.
- **Panel del estudio** (por ejemplo `panel.kuyen.com.ar`): login con Supabase Auth; el rol (`duena` o `profesional`) sale de `usuarios_panel` y las políticas RLS limitan qué ve cada una. Ver `supabase/migrations/0002_caja_y_roles.sql`.

En Vercel se publican como dos proyectos que apuntan al mismo repo (`VITE_APP=panel` para el panel), o como dos rutas de una app Next.js con middleware por subdominio.

## Estado actual del repo

La v2 es un prototipo en React + Vite que ya replica toda la experiencia de la clienta. La lógica está aislada para migrar sin rehacer pantallas:

- `src/agenda.ts`: cálculo de disponibilidad y guardado. Hoy usa `localStorage`; en producción pasa a consultas a Supabase y a una Server Action `reservarTurno`.
- `src/data.ts`: servicios, profesionales y horarios. En producción salen de las tablas de `supabase/migrations/0001_turnos.sql`.
- Las pantallas (`src/pages`) pasan a componentes `'use client'` de Next.js sin cambios de diseño.

## Plan de migración

1. Crear el proyecto de Supabase y correr `supabase/migrations/0001_turnos.sql`.
2. Pasar el front a Next.js App Router (las pantallas se mueven tal cual).
3. Server Action `reservarTurno`: inserta en `turnos`. La restricción de exclusión de la base impide dos turnos superpuestos para la misma profesional, aunque dos clientas confirmen al mismo tiempo.
4. Panel `/admin` con Supabase Auth y Realtime: agenda del día por profesional, cancelar, bloquear horarios.
5. Edge Function `enviar-recordatorios` + job de pg_cron cada 15 minutos (ya incluido en la migración, comentado hasta tener las credenciales).
6. Plantillas de WhatsApp aprobadas en Twilio y dominio verificado en Resend.

## Lo que se necesita del estudio

- Número de WhatsApp del estudio y cuenta de Twilio (o Meta Business).
- Lista real de servicios, precios, duraciones y profesionales.
- Fotos reales del local y del equipo.
- Dominio para la web.

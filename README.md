# Küyen Beauty Studio · Web con reserva de turnos

Sitio del centro de estética Küyen (Villa Luzuriaga, Buenos Aires) con sistema de reserva de turnos online.

## Qué hace

- **Inicio**: héroe con el espacio del estudio, aviso en vivo del próximo turno libre, servicios y precios por categoría, galería del local, horarios y preguntas frecuentes.
- **Reservar** (`#reservar`): experiencia tipo app en 4 pantallas (servicio, profesional, cuándo, revisar y confirmar), con intro de marca, carrusel de profesionales que se desliza, transiciones a pantalla completa ("¡Vamos con Lucía!", "¡Turno agendado!") y cierre "¡Listo, Martina!".
- **Mis turnos** (`#mis-turnos`): turnos próximos, cancelación con confirmación e historial.
- Al terminar de reservar, la clienta puede **volver a WhatsApp** o ir a la **web de Küyen** (landing).

### Vista del estudio (`#admin`, link "Acceso equipo" en el pie)

- **Agenda**: día por día, una columna por profesional con cada turno (clienta, servicio, horario), línea de "ahora", resumen del día (turnos, facturación estimada, próximo turno) y detalle del turno con WhatsApp de la clienta y cancelación.
- **Disponibilidad de la semana**: cuánto de su jornada tiene ocupada cada profesional, día por día.
- **Equipo (ABM)**: alta, edición y baja de profesionales con foto, especialidad, servicios que hace y días que trabaja. Lo que se cambia acá se refleja al instante en la reserva.

Hoy no tiene login (prototipo); en producción va con Supabase Auth.

La disponibilidad se calcula según el horario de atención y la duración de cada servicio, sin superponer turnos.

## Stack

| Capa | Elección |
| --- | --- |
| Framework | React 19 + TypeScript, empaquetado con Vite |
| Estilos | Tailwind CSS v4 (tokens de marca en `src/index.css`) |
| Animación | Motion (`motion/react`): transiciones entre pasos, `layoutId`, revelado al scroll |
| Íconos | Phosphor Icons |
| Tipografía | Cormorant Garamond (títulos) + Outfit (texto), servidas localmente con Fontsource |
| Datos | `localStorage` por ahora (ver "Próximos pasos") |

## Desarrollo

```bash
npm install
npm run dev          # servidor local en http://localhost:5173
npm run build        # build de producción en dist/
SINGLE=1 npx vite build --outDir dist-single   # un único index.html autocontenido (preview)
```

## Dónde se edita cada cosa

- `src/data.ts`: servicios, precios, duraciones, horarios, preguntas frecuentes, número de WhatsApp.
- `src/agenda.ts`: almacén de turnos y equipo, disponibilidad por profesional y agenda de ejemplo.
- `src/pages/`: Inicio, Reservar, MisTurnos y Admin (panel del estudio).
- `src/components/`: navegación, pie, marca (isotipo y logotipo en SVG).
- `src/assets/img/`: fotos recortadas del moodboard de marca (provisorias).

## Próximos pasos

- Backend real para la agenda (por ejemplo Supabase o Firebase) para que los turnos sean compartidos entre clientas y el estudio.
- Panel del estudio: login, bloquear horarios, cargar turnos a mano y editar servicios y precios.
- Recordatorio automático por WhatsApp o email.
- Reemplazar fotos provisorias por fotos reales del local y precios reales.

Más detalle en [`docs/`](docs/): análisis de las referencias y [stack recomendado para producción](docs/stack-recomendado.md) (Next.js + Supabase + pg_cron + Twilio WhatsApp + Resend). Esquema de base en `supabase/migrations/`.

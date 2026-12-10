# Küyen Beauty Studio · Web con reserva de turnos

Sitio del centro de estética Küyen (Villa Luzuriaga, Buenos Aires) con sistema de reserva de turnos online.

## Qué hace

- **Inicio**: héroe con el espacio del estudio, aviso en vivo del próximo turno libre, servicios y precios por categoría, galería del local, horarios y preguntas frecuentes.
- **Reservar** (`#reservar`): experiencia tipo app en 4 pantallas (servicio, profesional, cuándo, revisar y confirmar), con intro de marca, carrusel de profesionales que se desliza, transiciones a pantalla completa ("¡Vamos con Lucía!", "¡Turno agendado!") y cierre "¡Listo, Martina!".
- **Mis turnos** (`#mis-turnos`): turnos próximos, cancelación con confirmación e historial.
- Al terminar de reservar, la clienta puede **volver a WhatsApp** o ir a la **web de Küyen** (landing).

### Panel del estudio (aplicación aparte)

La web de clientas y el panel son **dos aplicaciones con links distintos** que comparten el mismo código y datos. La landing no muestra nada de gestión.

- **Ingreso con cuenta propia** (email y contraseña). El rol de la cuenta define qué se ve: la dueña ve Agenda, Caja, Servicios y Equipo; recepción ve Agenda y Caja; una profesional, solo su agenda.
- **Alta de personal desde Equipo**: la administración carga a la profesional y el panel le genera el usuario (a partir del nombre) y una contraseña; se muestran una sola vez con un botón para copiar el mensaje y enviárselo. Desde Editar se puede restablecer la contraseña.
- **Dueña**: en la ficha de la profesional se marca "Es la dueña del estudio". Atiende turnos como el resto (aparece en la reserva y tiene su agenda), entra con su cuenta a todo el panel y cierra la caja. Lo que cobra no lleva comisión: queda en el estudio; sus propinas se muestran aparte.
- **Recepción y caja**: puesto para quien trabaja en el local sin atender servicios. Ve la agenda de todo el equipo, cobra y cierra la caja; no entra a Servicios ni Equipo y no aparece en la reserva.
- Cuentas de prueba: `carolina@kuyen.com` (dueña, nombre de ejemplo), `julieta@kuyen.com` (recepción y caja), `admin@kuyen.com` (cuenta del estudio), `lucia@kuyen.com` (y sofia, valentina, camila). Contraseña: `kuyen2026`.

- **Agenda**: día por día, una columna por profesional con cada turno (clienta, servicio, horario), línea de "ahora", resumen del día (turnos, facturación estimada, próximo turno) y detalle del turno con WhatsApp de la clienta y cancelación.
- **Disponibilidad de la semana**: cuánto de su jornada tiene ocupada cada profesional, día por día.
- **Caja**: cobro en un toque con el servicio que eligió la clienta. Si durante el turno se sumó algo, se agrega con los extras frecuentes de la categoría o uno libre, y se puede ajustar el precio. Botones grandes de Efectivo y Transferencia (y "otro medio"), propina opcional, "no vino". Totales por medio de pago, liquidación con la comisión de cada profesional y neto del estudio.
- **Cierre de caja**: animación de "Caja cerrada", exportación a CSV (abre en Excel o Google Sheets) y resumen para copiar.
- **Historial de caja**: cajas cerradas por mes, con recaudado, comisiones, neto, promedio diario, efectivo y transferencia; exportación del mes completo.
- **Servicios**: categorías (uñas, faciales, peluquería, podología…) y servicios editables: nombre, foto, descripción, duración, precio, precio "desde" y extras frecuentes. Pausar oculta de la web sin borrar el historial.
- **Pensado para el celular**: pestañas abajo, agenda en lista, formularios como hojas que se deslizan desde abajo.
- **Equipo (ABM)**: alta, edición y baja de profesionales con foto, especialidad, servicios que hace, días que trabaja y % de comisión. Lo que se cambia acá se refleja al instante en la reserva.

El ingreso es simulado en el navegador (prototipo); en producción va con Supabase Auth.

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
npm run dev            # web de clientas en http://localhost:5173
npm run dev:panel      # panel del estudio en http://localhost:5174
npm run build          # producción: dist/web y dist/panel
npm run preview:single # un index.html autocontenido por app (previews)
```

## Dónde se edita cada cosa

- `src/data.ts`: catálogo inicial (luego se edita desde el panel), horarios, preguntas frecuentes, número de WhatsApp.
- `src/agenda.ts`: almacén de turnos y equipo, disponibilidad por profesional y agenda de ejemplo.
- `src/pages/`: web de clientas (Inicio, Reservar, MisTurnos).
- `src/panel/`: panel del estudio (ingreso por rol, Agenda, Caja con historial, Servicios, Equipo).
- `src/components/`: navegación, pie, marca (isotipo y logotipo en SVG).
- `src/assets/img/`: fotos recortadas del moodboard de marca (provisorias).

## Próximos pasos

- Backend real para la agenda (por ejemplo Supabase o Firebase) para que los turnos sean compartidos entre clientas y el estudio.
- Panel del estudio: bloquear horarios y cargar turnos a mano.
- Recordatorio automático por WhatsApp o email.
- Reemplazar fotos provisorias por fotos reales del local y precios reales.

Más detalle en [`docs/`](docs/): análisis de las referencias y [stack recomendado para producción](docs/stack-recomendado.md) (Next.js + Supabase + pg_cron + Twilio WhatsApp + Resend). Esquema de base en `supabase/migrations/`.

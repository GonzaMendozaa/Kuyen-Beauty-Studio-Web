# Análisis de la referencia y decisiones

## Referencias

1. **Base del proyecto y tecnologías** (video subido al proyecto): sistema de turnos con recordatorios automáticos. Stack: Next.js App Router, Supabase, pg_cron, Twilio WhatsApp, Resend, Vercel. Ver [stack-recomendado.md](stack-recomendado.md).
2. **Interacción con la clienta** (video subido al proyecto): reserva mobile-first que arranca desde WhatsApp. Splash de marca, elegir profesional con nombre gigante vertical y números para pasar, transición a pantalla completa "¡Vamos con …!", elegir servicio (el elegido se expande con foto), "¿Cuándo venís?" con tira horizontal de días y horarios de mañana y tarde, "Revisá tu cita" con la hora enorme, botón "Confirmando…", pantalla "¡Cita agendada!", "¡Listo, Andrés!" y vuelta a WhatsApp con la confirmación. Una decisión por pantalla, barra "PASO n/4", contexto de lo elegido arriba y botón fijo abajo con el total.
3. **Prototipo de turnos para uñas** (video de WhatsApp, 40 s, sin audio), con este recorrido:

1. Inicio con héroe verde, galería de diseños, servicios y precios, horarios y mapa.
2. Reservar, paso 1: elegir servicio en tarjetas con precio y marca de "Elegido".
3. Paso 2: calendario mensual (lunes primero) con días disponibles y grilla de horarios.
4. Paso 3: datos (nombre, teléfono/WhatsApp, email) con resumen del turno al costado; el botón se habilita al completar.
5. Pantalla "¡Turno reservado!" con resumen y botón "Ver mis turnos".
6. Mis turnos: lista con opción de cancelar.

Tecnologías inferidas por lo visual (sin narración que lo confirme): SPA en React con estado en el navegador (localStorage), serif tipo Cormorant Garamond para títulos y una sans redondeada para el texto, transiciones suaves entre pasos. Se replicó esa lógica con React + Vite + Tailwind + Motion.

## Cómo se tradujo a Küyen (v2)

Se tomó la estructura de interacción de la referencia 2 con la identidad de Küyen: verde terciopelo en vez de naranja, serif Cormorant en vez de display en mayúsculas, arcos y fotos del local. Orden: servicio, profesional (solo las que hacen ese servicio, más "Cualquiera"), cuándo, revisar y confirmar. En escritorio, una foto amplia del local acompaña y se desplaza con cada paso.

## Mejoras sobre la referencia

- Los horarios dependen de la duración de cada servicio y nunca se superponen.
- Días sin lugar y días cerrados marcados en el calendario; preselección del primer día con lugar.
- Revalidación del horario al confirmar.
- Validación inline con mensajes claros; los datos de la clienta se recuerdan para la próxima reserva.
- Aviso en vivo del próximo turno libre en el inicio.
- Historial de turnos (realizados y cancelados).

## Identidad visual

Tomada del moodboard e Instagram de Küyen: verde terciopelo, beige, blanco hueso, madera y dorado; luna creciente con ramas de olivo; arcos (el nicho de esmaltes del local) como recurso gráfico; listones de madera como textura.

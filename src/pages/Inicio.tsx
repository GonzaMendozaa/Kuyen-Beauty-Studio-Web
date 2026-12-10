import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react'
import { ArrowRight, CalendarCheck, Clock, HandHeart, MapPin, Minus, Plus, Sparkle } from '@phosphor-icons/react'
import { categoriasActivas, serviciosDe, duracionTxt, ESTUDIO, faqs, horarios, img, precio, servicios, type CategoriaId } from '../data'
import { fechaLarga, isoLocal, proximoLibre, useTurnos } from '../agenda'
import { Isotipo } from '../components/Marca'
import { FotoViva, Marquesina, TextoRevelado } from '../components/Vida'
import { FotoQueCrece, GaleriaHorizontal, TextoQueSeIlumina } from '../components/Cinematico'
import { Revelar } from '../components/Revelar'

export function Inicio({ onReservar }: { onReservar: (id: string) => void }) {
  return (
    <>
      <Heroe />
      <Banda />
      <Manifiesto />
      <Servicios onReservar={onReservar} />
      <ComoReservar />
      <Espacio />
      <Contacto />
      <BarraReservaMovil />
    </>
  )
}

/* Celular: cuando el botón del héroe sale de pantalla, aparece una barra fija para reservar con el pulgar. */
function BarraReservaMovil() {
  const [ver, setVer] = useState(false)
  useEffect(() => {
    const f = () => setVer(window.scrollY > window.innerHeight * 0.7)
    f()
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  return (
    <AnimatePresence>
      {ver && (
        <motion.div
          initial={{ y: 90 }}
          animate={{ y: 0 }}
          exit={{ y: 90 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-papel/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md md:hidden"
        >
          <a href="#reservar" className="btn-primario min-h-[52px] w-full text-[16px]">
            Reservar turno <ArrowRight size={18} weight="bold" />
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ---------------- Héroe ---------------- */
function Heroe() {
  const { turnos } = useTurnos()
  // el servicio más pedido (o el primero disponible) para el aviso de próximo turno libre
  const ref = servicios.find((s) => s.id === 'semipermanente' && s.activo) ?? servicios.find((s) => s.activo)
  const prox = useMemo(() => (ref ? proximoLibre(ref) : null), [turnos, ref])
  const hoyIso = isoLocal(new Date())
  const cuando = prox
    ? prox.fecha === hoyIso
      ? 'Hoy'
      : prox.fecha === isoLocal(new Date(Date.now() + 864e5))
        ? 'Mañana'
        : fechaLarga(prox.fecha).replace(/ de [a-z]+$/, '')
    : null

  return (
    <section id="inicio" className="relative mx-auto max-w-[1240px] px-5 pb-16 pt-6 md:px-8 md:pb-24 md:pt-10">
      <div className="grid items-center gap-10 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-6 md:pr-4 lg:col-span-5">
          <Revelar>
            <p className="eyebrow flex items-center gap-2">
              <MapPin size={15} weight="bold" /> {ESTUDIO.zona}
            </p>
            <h1 className="mt-5 font-serif text-[44px] font-normal leading-[1.04] tracking-[-0.02em] md:text-[52px] xl:text-[64px]" aria-label="Belleza en armonía con tu esencia">
              <TextoRevelado como="span" className="block sm:whitespace-nowrap">Belleza en armonía</TextoRevelado>
              <TextoRevelado como="span" className="block italic" delay={0.2}>con tu esencia</TextoRevelado>
            </h1>
            <p className="mt-6 max-w-[42ch] text-[17px] text-gris">
              Tratamientos faciales, uñas, cejas, pestañas y depilación en un espacio cálido y natural. Elegí tu servicio y
              reservá tu turno en menos de un minuto.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <motion.a href="#reservar" className="btn-primario group" whileTap={{ scale: 0.97 }}>
                Reservar turno <ArrowRight size={18} weight="bold" className="transition-transform duration-300 group-hover:translate-x-1" />
              </motion.a>
              <a href="#servicios" className="btn-borde">
                Ver servicios y precios
              </a>
            </div>
          </Revelar>
        </div>

        <div className="relative md:col-span-6 lg:col-span-7">
          <div className="relative ml-auto grid max-w-[640px] grid-cols-[1fr_0.7fr] items-end gap-4 md:gap-5">
            <FotoViva src={img.recepcion} alt="Recepción de Küyen con pared verde y mostrador de madera" className="arco aspect-[4/5]" delay={0.15} rango={0} alMontar />
            <FotoViva src={img.salita} alt="Salita de espera con sillones claros y plantas" className="arco mb-12 aspect-[3/4]" delay={0.35} rango={0} alMontar />
          </div>
          {/* próximo turno libre: una franja debajo de las fotos, sin taparlas */}
          {prox && (
            <motion.a
              href="#reservar"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1, type: 'spring', stiffness: 120, damping: 18 }}
              className="group relative ml-auto mt-5 flex max-w-[640px] items-center justify-between gap-4 rounded-xl border border-linea bg-papel px-4 py-3 shadow-[0_18px_40px_-28px_rgba(35,41,31,0.35)] transition-colors hover:border-verde"
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-[13px] text-salvia-tx">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-salvia-tx/40" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-salvia-tx" />
                  </span>
                  Próximo turno libre
                </span>
                <span className="mt-0.5 block truncate">
                  <span className="font-serif text-[22px] leading-tight">{cuando}, {prox.hora} h</span>
                  <span className="ml-2 text-[13px] text-gris">{ref?.nombre}</span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-[14px] font-medium text-verde">
                Tomarlo <ArrowRight size={14} weight="bold" className="transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </motion.a>
          )}
        </div>
      </div>
    </section>
  )
}

/* ---------------- Banda con los rubros, en movimiento ---------------- */
function Banda() {
  const nombres = categoriasActivas().map((c) => c.nombre)
  if (!nombres.length) return null
  return (
    <div className="border-y border-linea bg-verde py-5 font-serif text-[26px] italic text-papel md:py-6 md:text-[34px]">
      <Marquesina items={[...nombres, ...nombres]} separador={<Isotipo className="h-6 w-6 shrink-0 text-dorado md:h-7 md:w-7" />} />
    </div>
  )
}

/* ---------------- Manifiesto: el texto se enciende mientras bajás ---------------- */
function Manifiesto() {
  return (
    <TextoQueSeIlumina
      texto="Küyen significa luna. Como ella, creemos en los ciclos: en frenar, cuidarte y volver a brillar. Por eso cada turno es un ritual tranquilo, con tiempo para vos, manos expertas y un espacio pensado para que salgas sintiéndote en armonía."
      destacadas={['luna', 'brillar', 'ritual', 'armonía']}
      arriba={<p className="eyebrow flex items-center gap-2"><Isotipo className="h-5 w-5 text-dorado" /> Nuestra esencia</p>}
    />
  )
}

/* ---------------- Cómo reservar: tres pasos con una línea que se dibuja al bajar ---------------- */
const PASOS = [
  { Icono: Sparkle, t: 'Elegí tu servicio', d: 'Con precio y duración a la vista, sin sorpresas.' },
  { Icono: CalendarCheck, t: 'Elegí con quién y cuándo', d: 'Ves los horarios libres reales de cada profesional.' },
  { Icono: HandHeart, t: 'Listo, te esperamos', d: 'Te queda el turno guardado y lo podés cancelar en un toque.' },
]

function ComoReservar() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 60%'] })
  const largo = useTransform(scrollYProgress, [0, 1], [0, 1])
  return (
    <section className="relative overflow-hidden py-20 md:py-28">
      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        <Revelar>
          <p className="eyebrow">Reservar es simple</p>
          <TextoRevelado como="h2" className="mt-3 max-w-[18ch] font-serif text-[38px] leading-[1.05] tracking-[-0.01em] md:text-[48px]">
            Tu turno en menos de un minuto
          </TextoRevelado>
        </Revelar>
        <div ref={ref} className="relative mt-14">
          {/* línea que une los pasos: horizontal en escritorio, vertical en celular */}
          <svg className="absolute left-[27px] top-0 h-full w-px md:hidden" preserveAspectRatio="none" viewBox="0 0 2 100" aria-hidden="true">
            <line x1="1" y1="0" x2="1" y2="100" stroke="#e4ddd1" strokeWidth="2" />
            <motion.line x1="1" y1="0" x2="1" y2="100" stroke="#b8955c" strokeWidth="2" style={{ pathLength: largo }} />
          </svg>
          <svg className="absolute left-[56px] right-[calc(33%-28px)] top-[27px] hidden h-px md:block" preserveAspectRatio="none" viewBox="0 0 100 2" aria-hidden="true">
            <line x1="0" y1="1" x2="100" y2="1" stroke="#e4ddd1" strokeWidth="2" />
            <motion.line x1="0" y1="1" x2="100" y2="1" stroke="#b8955c" strokeWidth="2" style={{ pathLength: largo }} />
          </svg>
          <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
            {PASOS.map(({ Icono, t, d }, i) => (
              <motion.li
                key={t}
                className="grid grid-cols-[56px_1fr] gap-5 md:grid-cols-1"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: i * 0.15, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              >
                <motion.span
                  className="relative grid h-14 w-14 place-items-center rounded-full border border-linea bg-papel text-verde"
                  whileInView={{ scale: [0.6, 1.08, 1] }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 + i * 0.15, duration: 0.6 }}
                >
                  <Icono size={24} weight="duotone" />
                  <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-verde text-[12px] text-papel">{i + 1}</span>
                </motion.span>
                <div>
                  <p className="font-serif text-[26px] leading-tight">{t}</p>
                  <p className="mt-1 max-w-[32ch] text-gris">{d}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
        <Revelar delay={0.2}>
          <motion.a href="#reservar" className="btn-primario group mt-12 inline-flex" whileTap={{ scale: 0.97 }}>
            Empezar ahora <ArrowRight size={18} weight="bold" className="transition-transform duration-300 group-hover:translate-x-1" />
          </motion.a>
        </Revelar>
      </div>
    </section>
  )
}

/* ---------------- Servicios ---------------- */
function Servicios({ onReservar }: { onReservar: (id: string) => void }) {
  const activas = categoriasActivas()
  const [elegida, setCat] = useState<CategoriaId>('unas')
  const actual = activas.find((c) => c.id === elegida) ?? activas[0]
  const cat = actual?.id
  const lista = cat ? serviciosDe(cat) : []
  if (!actual) return null

  return (
    <section id="servicios" className="border-y border-linea bg-papel">
      <div className="mx-auto max-w-[1240px] px-5 py-20 md:px-8 md:py-28">
        <Revelar>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Servicios y precios</p>
              <TextoRevelado como="h2" className="mt-3 font-serif text-[38px] leading-[1.05] tracking-[-0.01em] md:text-[48px]">Rituales que realzan tu esencia</TextoRevelado>
            </div>
            <p className="max-w-[40ch] text-gris">Cada servicio muestra su duración, así sabés cuánto tiempo reservarte.</p>
          </div>
        </Revelar>

        <div className="no-scrollbar -mx-5 mt-10 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="tablist" aria-label="Categorías">
          {activas.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={cat === c.id}
              onClick={() => setCat(c.id)}
              className={`relative shrink-0 rounded-md px-4 py-2.5 text-[15px] transition-colors ${cat === c.id ? 'text-papel' : 'text-gris hover:text-tinta'}`}
            >
              {cat === c.id && (
                <motion.span layoutId="tab-cat" className="absolute inset-0 rounded-md bg-verde" transition={{ type: 'spring', stiffness: 260, damping: 28 }} />
              )}
              <span className="relative">{c.nombre}</span>
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-4">
            <AnimatePresence mode="wait">
              <motion.figure
                key={actual.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                className="md:sticky md:top-28"
              >
                <motion.div
                  className="arco aspect-[4/5] max-h-[420px] w-full overflow-hidden bg-beige"
                  initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
                  animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                >
                  <motion.img src={actual.foto} alt={actual.nombre} className="h-full w-full object-cover" initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} />
                </motion.div>
                <motion.figcaption className="mt-4 text-gris" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>{actual.bajada}</motion.figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
          <ul className="md:col-span-8">
            <AnimatePresence mode="popLayout" initial={false}>
              {lista.map((s, i) => (
                <motion.li
                  key={s.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}
                  exit={{ opacity: 0 }}
                  className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-b border-linea py-6 first:pt-2"
                >
                  <div>
                    <h3 className="font-serif text-[26px] leading-tight transition-transform duration-500 group-hover:translate-x-1.5">{s.nombre}</h3>
                    <p className="mt-1 text-[15px] text-gris">
                      {s.detalle}
                      <span className="mx-2 text-beige">·</span>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <Clock size={14} weight="bold" /> {duracionTxt(s.duracion)}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-5">
                    <p className="whitespace-nowrap font-serif text-[24px]">
                      {s.desde && <span className="mr-1 font-sans text-[13px] text-gris">desde</span>}
                      {precio(s.precio)}
                    </p>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onReservar(s.id)}
                      className="btn-borde min-h-[40px] gap-1 px-4 text-[14px] transition-colors group-hover:border-verde group-hover:bg-verde group-hover:text-papel"
                    >
                      Reservar
                      <ArrowRight size={14} weight="bold" className="-ml-1 w-0 opacity-0 transition-all duration-300 group-hover:ml-0 group-hover:w-[14px] group-hover:opacity-100" />
                    </motion.button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
            <p className="mt-6 text-[13px] text-gris">Precios de referencia en pesos argentinos.</p>
          </ul>
        </div>
      </div>
    </section>
  )
}

/* ---------------- El espacio ---------------- */
const fotosEspacio = [
  { src: img.salita, t: 'Salita de espera', d: 'Un sillón curvo, luz cálida y un té mientras esperás.' },
  { src: img.manicura, t: 'Mesas de manicura', d: 'Tres puestos con el muro de esmaltes en arco.' },
  { src: img.pedicura, t: 'Área de pedicura', d: 'Sillones de terciopelo verde y bachas de piedra.' },
  { src: img.recepcion, t: 'Recepción', d: 'Madera listonada y nuestra marca en verde.' },
  { src: img.salida, t: 'Abierto a la calle', d: 'Un frente luminoso, con plantas a la entrada.' },
  { src: img.general, t: 'Vista general', d: 'Todo el estudio en un solo ambiente.' },
]

function Espacio() {
  return (
    <section id="espacio" className="relative">
      {/* la foto del local crece desde un arco hasta ocupar toda la pantalla */}
      <FotoQueCrece src={img.interior} alt="Interior de Küyen con mesas de manicura y muro de esmaltes en arco">
        <div className="mx-auto w-full max-w-[1240px] px-5 pb-28 text-papel md:px-8 md:pb-20">
          <p className="text-[13px] tracking-[0.18em] text-[#cbb27f]">EL ESPACIO</p>
          <h2 className="mt-3 max-w-[16ch] font-serif text-[44px] leading-[1.02] tracking-[-0.01em] md:text-[72px]">Un lugar cálido, natural y elegante</h2>
          <p className="mt-4 max-w-[46ch] text-papel/80">Madera clara, detalles dorados, terciopelo verde y luz cálida. Lo pensamos para que la belleza se viva en calma.</p>
        </div>
      </FotoQueCrece>

      {/* la galería avanza de costado mientras bajás */}
      <GaleriaHorizontal
        encabezado={
          <div className="mx-auto mb-8 flex w-full max-w-[1240px] items-end justify-between px-5 md:px-8">
            <p className="font-serif text-[30px] leading-tight md:text-[40px]">Recorré el estudio</p>
            <p className="hidden text-[14px] text-gris sm:block">Seguí bajando</p>
          </div>
        }
      >
        <ul className="flex gap-5 px-5 md:gap-8 md:px-[max(2rem,calc((100vw_-_1240px)/2_+_2rem))]" aria-label="Galería del estudio">
          {fotosEspacio.map((f, i) => (
            <li key={f.t} className="group w-[68vw] shrink-0 sm:w-[340px] lg:w-[380px]">
              <div className={`overflow-hidden bg-beige ${i % 2 ? 'aspect-[4/3] rounded-[14px] sm:mt-20' : 'arco aspect-[3/4]'}`}>
                <img src={f.src} alt={f.t} loading="lazy" className="h-full w-full object-cover transition duration-[1200ms] ease-out group-hover:scale-[1.06]" />
              </div>
              <p className="mt-4 font-serif text-[22px]">{f.t}</p>
              <p className="text-[15px] text-gris">{f.d}</p>
            </li>
          ))}
          <li className="flex w-[60vw] shrink-0 flex-col justify-center sm:w-[320px]">
            <p className="font-serif text-[34px] leading-tight">Te esperamos en Villa Luzuriaga</p>
            <a href="#reservar" className="btn-primario mt-6 w-fit">Reservar turno <ArrowRight size={18} weight="bold" /></a>
          </li>
        </ul>
      </GaleriaHorizontal>
    </section>
  )
}

/* ---------------- Horarios, ubicación y preguntas ---------------- */
/** "Abierto ahora" / "Cerrado" según el horario y la hora actual, con un punto que respira. */
function EstadoAhora() {
  const ahora = new Date()
  const h = horarios[ahora.getDay()]
  const min = ahora.getHours() * 60 + ahora.getMinutes()
  const aM = (x: string) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3))
  const abierto = !!h && min >= aM(h.abre) && min < aM(h.cierra)
  return (
    <p className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[14px] ${abierto ? 'bg-salvia text-salvia-tx' : 'bg-hueso text-gris'}`}>
      <span className="relative flex h-2 w-2">
        {abierto && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-salvia-tx/50" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${abierto ? 'bg-salvia-tx' : 'bg-gris/50'}`} />
      </span>
      {abierto ? `Abierto ahora · hasta las ${h!.cierra} h` : 'Cerrado ahora'}
    </p>
  )
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

function Contacto() {
  const hoy = new Date().getDay()
  const [abierta, setAbierta] = useState<number | null>(0)
  return (
    <section id="contacto" className="border-t border-linea bg-papel">
      <div className="mx-auto grid max-w-[1240px] gap-14 px-5 py-20 md:grid-cols-12 md:px-8 md:py-28">
        <Revelar className="md:col-span-5">
          <p className="eyebrow">Horarios</p>
          <h2 className="mt-3 font-serif text-[38px] leading-[1.05]">Cuándo encontrarnos</h2>
          <EstadoAhora />
          <ul className="mt-8">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const h = horarios[d]
              return (
                <li
                  key={d}
                  className={`flex justify-between border-b border-linea py-3 ${d === hoy ? 'font-medium text-tinta' : 'text-gris'}`}
                >
                  <span>
                    {DIAS[d]}
                    {d === hoy && <span className="ml-2 rounded-full bg-salvia px-2 py-0.5 text-[11px] text-salvia-tx">hoy</span>}
                  </span>
                  <span className="tabular-nums">{h ? `${h.abre} a ${h.cierra}` : 'Cerrado'}</span>
                </li>
              )
            })}
          </ul>
          <p className="mt-6 flex items-center gap-2 text-gris">
            <MapPin size={18} weight="bold" className="text-madera" /> {ESTUDIO.zona}
          </p>
        </Revelar>

        <Revelar className="md:col-span-6 md:col-start-7" delay={0.08}>
          <p className="eyebrow">Preguntas frecuentes</p>
          <h2 className="mt-3 font-serif text-[38px] leading-[1.05]">Antes de tu visita</h2>
          <div className="mt-8">
            {faqs.map((f, i) => {
              const on = abierta === i
              return (
                <div key={f.p} className="border-b border-linea">
                  <button
                    className="flex w-full items-center justify-between gap-6 py-5 text-left text-[17px]"
                    aria-expanded={on}
                    onClick={() => setAbierta(on ? null : i)}
                  >
                    {f.p}
                    {on ? <Minus size={18} weight="bold" className="shrink-0" /> : <Plus size={18} weight="bold" className="shrink-0" />}
                  </button>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-[60ch] pb-5 text-gris">{f.r}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </Revelar>
      </div>
    </section>
  )
}

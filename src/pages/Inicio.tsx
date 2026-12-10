import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Clock, MapPin, Minus, Plus } from '@phosphor-icons/react'
import { categoriasActivas, serviciosDe, duracionTxt, ESTUDIO, faqs, horarios, img, precio, servicios, type CategoriaId } from '../data'
import { fechaLarga, isoLocal, proximoLibre, useTurnos } from '../agenda'
import { Ramita } from '../components/Marca'
import { Revelar } from '../components/Revelar'

export function Inicio({ onReservar }: { onReservar: (id: string) => void }) {
  return (
    <>
      <Heroe />
      <Servicios onReservar={onReservar} />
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
  const cuando = prox ? (prox.fecha === isoLocal(new Date()) ? 'Hoy' : fechaLarga(prox.fecha)) : null

  return (
    <section id="inicio" className="relative mx-auto max-w-[1240px] px-5 pb-16 pt-6 md:px-8 md:pb-24 md:pt-10">
      <div className="grid items-center gap-10 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-5 md:pr-4">
          <Revelar>
            <p className="eyebrow flex items-center gap-2">
              <MapPin size={15} weight="bold" /> {ESTUDIO.zona}
            </p>
            <h1 className="mt-5 font-serif text-[44px] font-normal leading-[1.02] tracking-[-0.02em] md:text-[64px]">
              Belleza en armonía <em className="font-normal">con tu esencia</em>
            </h1>
            <p className="mt-6 max-w-[42ch] text-[17px] text-gris">
              Tratamientos faciales, uñas, cejas, pestañas y depilación en un espacio cálido y natural. Elegí tu servicio y
              reservá tu turno en menos de un minuto.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#reservar" className="btn-primario">
                Reservar turno <ArrowRight size={18} weight="bold" />
              </a>
              <a href="#servicios" className="btn-borde">
                Ver servicios y precios
              </a>
            </div>
          </Revelar>
        </div>

        <div className="relative md:col-span-7">
          <Revelar delay={0.1}>
            <div className="relative ml-auto grid grid-cols-[1fr_0.62fr] items-end gap-4 md:gap-5">
              <div className="arco relative aspect-[3/4] overflow-hidden bg-beige">
                <img src={img.recepcion} alt="Recepción de Küyen con pared verde y mostrador de madera" className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-col gap-4 md:gap-5">
                <div className="arco aspect-[3/4.4] overflow-hidden bg-beige">
                  <img src={img.salita} alt="Salita de espera con sillones claros y plantas" className="h-full w-full object-cover" />
                </div>
                <div className="listones h-16 rounded-[14px] bg-papel md:h-24" aria-hidden="true" />
              </div>
            </div>
          </Revelar>
          {prox && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.7, type: 'spring', stiffness: 120, damping: 16 }}
              className="absolute -bottom-6 left-3 max-w-[260px] rounded-xl border border-linea bg-papel/95 p-4 shadow-[0_18px_40px_-20px_rgba(35,41,31,0.25)] backdrop-blur md:-left-8 md:bottom-10"
            >
              <p className="flex items-center gap-2 text-[13px] text-salvia-tx">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-salvia-tx/40" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-salvia-tx" />
                </span>
                Próximo turno libre
              </p>
              <p className="mt-1 font-serif text-[22px] leading-tight">
                {cuando}, {prox.hora} h
              </p>
              <p className="text-[13px] text-gris">{ref?.nombre}</p>
            </motion.div>
          )}
        </div>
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
              <h2 className="mt-3 font-serif text-[38px] leading-[1.05] tracking-[-0.01em] md:text-[48px]">Rituales que realzan tu esencia</h2>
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
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="md:sticky md:top-28"
              >
                <div className="arco aspect-[4/5] max-h-[420px] w-full overflow-hidden bg-beige">
                  <img src={actual.foto} alt={actual.nombre} className="h-full w-full object-cover" />
                </div>
                <figcaption className="mt-4 text-gris">{actual.bajada}</figcaption>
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
                    <h3 className="font-serif text-[26px] leading-tight">{s.nombre}</h3>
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
                    <button
                      onClick={() => onReservar(s.id)}
                      className="btn-borde min-h-[40px] px-4 text-[14px] group-hover:border-verde group-hover:text-verde"
                    >
                      Reservar
                    </button>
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
  const ref = useRef<HTMLDivElement>(null)
  const mover = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    const card = el.querySelector('li') as HTMLElement | null
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? 320) + 20), behavior: 'smooth' })
  }
  return (
    <section id="espacio" className="relative overflow-hidden py-20 md:py-28">
      <Ramita className="pointer-events-none absolute right-[4%] top-10 hidden h-48 w-36 text-dorado/40 md:block" />
      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        <Revelar>
          <div className="grid gap-6 md:grid-cols-12">
            <div className="md:col-span-6">
              <p className="eyebrow">El espacio</p>
              <h2 className="mt-3 font-serif text-[38px] leading-[1.05] tracking-[-0.01em] md:text-[48px]">
                Un lugar cálido, natural y elegante
              </h2>
            </div>
            <p className="self-end text-gris md:col-span-5 md:col-start-8">
              Madera clara, detalles dorados, terciopelo verde y luz cálida. Lo pensamos para que la belleza se viva en calma.
            </p>
          </div>
        </Revelar>
      </div>
      <div
        ref={ref}
        className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-5 md:px-[max(2rem,calc((100vw_-_1240px)/2_+_2rem))]"
        tabIndex={0}
        aria-label="Galería del estudio"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') mover(1)
          if (e.key === 'ArrowLeft') mover(-1)
        }}
      >
        <ul className="flex gap-5">
          {fotosEspacio.map((f, i) => (
            <li key={f.t} className="w-[78vw] shrink-0 snap-start sm:w-[380px]">
              <div className={`overflow-hidden bg-beige ${i % 2 ? 'aspect-[4/3] rounded-[14px] sm:mt-16' : 'arco aspect-[3/4]'}`}>
                <img src={f.src} alt={f.t} loading="lazy" className="h-full w-full object-cover transition duration-700 hover:scale-[1.03]" />
              </div>
              <p className="mt-4 font-serif text-[22px]">{f.t}</p>
              <p className="text-[15px] text-gris">{f.d}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="mx-auto mt-8 flex max-w-[1240px] justify-end gap-2 px-5 md:px-8">
        <button onClick={() => mover(-1)} className="btn-borde h-11 w-11 px-0" aria-label="Anterior">
          <ArrowLeft size={18} weight="bold" />
        </button>
        <button onClick={() => mover(1)} className="btn-borde h-11 w-11 px-0" aria-label="Siguiente">
          <ArrowRight size={18} weight="bold" />
        </button>
      </div>
    </section>
  )
}

/* ---------------- Horarios, ubicación y preguntas ---------------- */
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

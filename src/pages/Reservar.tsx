import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Clock, Moon, Sun, SunHorizon, WhatsappLogo, X } from '@phosphor-icons/react'
import { categorias, categoriasActivas, serviciosDe, tonoDe, duracionTxt, ESTUDIO, horarios, img, precio, servicios, type CategoriaId, type Profesional, type Servicio } from '../data'
import {
  asignarProfesional, desdeIso, diasReservables, fechaLarga, horariosLibres, isoLocal, profesionalesDe, useTurnos, type Turno,
} from '../agenda'
import { Isotipo } from '../components/Marca'

/* Reserva tipo app: una decisión por pantalla, transiciones a pantalla completa,
   contexto de lo elegido siempre visible y botón fijo abajo con el total. */

type Paso = 'servicio' | 'profesional' | 'cuando' | 'revisar'
const ORDEN: Paso[] = ['servicio', 'profesional', 'cuando', 'revisar']
const CUALQUIERA = 'cualquiera'
const EASE = [0.16, 1, 0.3, 1] as const

const tocar = () => {
  try {
    navigator.vibrate?.(8)
  } catch {
    /* sin vibración */
  }
}

export function Reservar({ servicioInicial, onListo }: { servicioInicial: string | null; onListo: () => void }) {
  const { turnos, personal, agregar } = useTurnos()
  const [intro, setIntro] = useState(true)
  const [paso, setPaso] = useState<Paso>(servicioInicial ? 'profesional' : 'servicio')
  const [dir, setDir] = useState(1)
  const [servicioId, setServicioId] = useState<string | null>(servicioInicial)
  const [profId, setProfId] = useState<string | null>(null)
  const [fecha, setFecha] = useState<string | null>(null)
  const [hora, setHora] = useState<string | null>(null)
  const [puente, setPuente] = useState<string | null>(null)
  const [final, setFinal] = useState<'agendado' | 'listo' | null>(null)
  const [turno, setTurno] = useState<Turno | null>(null)

  useEffect(() => {
    if (servicioInicial) onListo()
  }, [servicioInicial, onListo])
  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 1300)
    return () => clearTimeout(t)
  }, [])

  const servicio = servicios.find((s) => s.id === servicioId) ?? null
  const prof = personal.find((p) => p.id === profId) ?? null
  const n = ORDEN.indexOf(paso)

  const ir = (p: Paso) => {
    setDir(ORDEN.indexOf(p) >= ORDEN.indexOf(paso) ? 1 : -1)
    setPaso(p)
    window.scrollTo({ top: 0 })
  }
  const atras = () => {
    if (n === 0) window.location.hash = 'inicio'
    else ir(ORDEN[n - 1])
  }

  const elegirProfesional = (id: string) => {
    tocar()
    setProfId(id)
    setHora(null)
    const nombre = personal.find((p) => p.id === id)?.nombre
    setPuente(nombre ? `¡Vamos con ${nombre}!` : 'Buscamos el primer lugar libre')
    setTimeout(() => {
      ir('cuando')
      setTimeout(() => setPuente(null), 80)
    }, 1000)
  }

  const confirmar = (d: { nombre: string; telefono: string; notas: string }) => {
    if (!servicio || !fecha || !hora) return false
    let pid = profId === CUALQUIERA ? null : profId
    if (!pid) pid = asignarProfesional(fecha, hora, servicio)?.id ?? null
    if (!pid || !horariosLibres(fecha, servicio, pid).includes(hora)) return false
    const t = agregar({ servicioId: servicio.id, profesionalId: pid, fecha, hora, nombre: d.nombre, telefono: d.telefono, email: '', notas: d.notas })
    setTurno(t)
    setFinal('agendado')
    tocar()
    setTimeout(() => setFinal('listo'), 1500)
    return true
  }

  const nuevo = () => {
    setServicioId(null)
    setProfId(null)
    setFecha(null)
    setHora(null)
    setTurno(null)
    setFinal(null)
    ir('servicio')
  }

  // panel de escritorio: el local al empezar; después, la foto de la categoría elegida, con su color
  const encuadre = ['12% 50%', '45% 50%', '88% 50%', '62% 50%'][n]
  const catElegida = categorias.find((c) => c.id === servicio?.categoria)
  const tono = tonoDe(servicio?.categoria)
  const fotoPanel = n === 0 || !catElegida ? img.interior : n === 2 ? img.salita : catElegida.foto
  const frase = ['Cuidarte también es tu momento.', 'Manos que te conocen.', 'Elegí el momento que es para vos.', 'Ya casi. Te estamos esperando.'][n]

  return (
    <div className="min-h-[100dvh] bg-hueso lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] xl:grid-cols-[minmax(0,1fr)_600px]">
      {/* Panel de imagen (solo escritorio) */}
      <div className="sticky top-0 hidden h-[100dvh] p-6 lg:block">
        <div className="arco relative h-full overflow-hidden bg-verde">
          <AnimatePresence initial={false}>
            <motion.img
              key={fotoPanel}
              src={fotoPanel}
              alt=""
              initial={{ opacity: 0, scale: 1.08, objectPosition: encuadre }}
              animate={{ opacity: 1, scale: 1, objectPosition: encuadre }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2, ease: EASE }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>
          {/* velo del color de la categoría */}
          <motion.div className="absolute inset-0 mix-blend-multiply" animate={{ backgroundColor: servicio ? tono.acento : '#34432f', opacity: servicio ? 0.28 : 0 }} transition={{ duration: 0.8 }} />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-verde/90 to-transparent p-10 pt-40 text-papel">
            {catElegida && n > 0 && (
              <motion.span key={catElegida.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-4 inline-block rounded-full px-3 py-1 text-[13px]" style={{ backgroundColor: tono.fondo, color: tono.tinta }}>
                {catElegida.nombre}
              </motion.span>
            )}
            <AnimatePresence mode="wait">
              <motion.p key={frase} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.5, ease: EASE }} className="max-w-[16ch] font-serif text-[44px] italic leading-[1.05]">
                {frase}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Flujo */}
      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-[600px] flex-col">
        {/* aura de color de la categoría elegida, detrás del contenido */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
          animate={{ background: `radial-gradient(120% 70% at 50% 0%, ${servicio ? tono.fondo : '#f3eee6'} 0%, rgba(243,238,230,0) 70%)` }}
          transition={{ duration: 0.8 }}
        />
        <Cabecera paso={n} onAtras={atras} />
        {paso !== 'servicio' && servicio && (
          <Contexto servicio={servicio} prof={prof} fecha={paso === 'revisar' ? fecha : null} onCambiar={() => ir('servicio')} />
        )}
        <div className="relative flex flex-1 flex-col overflow-x-clip">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={paso}
              initial={{ opacity: 0, x: dir * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -40 }}
              transition={{ duration: 0.38, ease: EASE }}
              className="flex flex-1 flex-col"
            >
              {paso === 'servicio' && (
                <PasoServicio
                  elegido={servicioId}
                  onElegir={(id) => {
                    tocar()
                    if (id !== servicioId) {
                      setProfId(null)
                      setHora(null)
                    }
                    setServicioId(id)
                  }}
                  onSeguir={() => ir('profesional')}
                />
              )}
              {paso === 'profesional' && servicio && <PasoProfesional servicio={servicio} inicial={profId} onElegir={elegirProfesional} />}
              {paso === 'cuando' && servicio && (
                <PasoCuando
                  servicio={servicio}
                  profId={profId === CUALQUIERA ? null : profId}
                  turnos={turnos}
                  fecha={fecha}
                  hora={hora}
                  onFecha={(f) => {
                    tocar()
                    setFecha(f)
                    setHora(null)
                  }}
                  onHora={(h) => {
                    tocar()
                    setHora(h)
                  }}
                  onSeguir={() => ir('revisar')}
                />
              )}
              {paso === 'revisar' && servicio && fecha && hora && (
                <PasoRevisar
                  servicio={servicio}
                  hora={hora}
                  onConfirmar={confirmar}
                  onOcupado={() => {
                    setHora(null)
                    ir('cuando')
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Capas a pantalla completa */}
      <AnimatePresence>
        {intro && <Intro key="intro" />}
        {puente && <Puente key="puente" texto={puente} />}
        {final === 'agendado' && <Agendado key="agendado" />}
        {final === 'listo' && turno && <Listo key="listo" turno={turno} onOtro={nuevo} />}
      </AnimatePresence>
    </div>
  )
}

/* ---------------- piezas comunes ---------------- */
function Cabecera({ paso, onAtras }: { paso: number; onAtras: () => void }) {
  return (
    <div className="sticky top-0 z-20 bg-hueso/90 px-5 pb-3 pt-4 backdrop-blur-md sm:px-8">
      <div className="flex items-center justify-between">
        <button onClick={onAtras} className="grid h-11 w-11 place-items-center rounded-full border border-linea bg-papel" aria-label={paso === 0 ? 'Volver al inicio' : 'Paso anterior'}>
          <ArrowLeft size={18} weight="bold" />
        </button>
        <a href="#inicio" className="flex items-center gap-2" aria-label="Küyen, inicio">
          <Isotipo className="h-7 w-7 text-verde" />
          <span className="font-serif text-[18px] tracking-[0.18em]">KÜYEN</span>
        </a>
        <a href="#inicio" className="grid h-11 w-11 place-items-center rounded-full text-gris hover:text-tinta" aria-label="Cerrar reserva">
          <X size={20} weight="bold" />
        </a>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <span className="whitespace-nowrap text-[12px] font-medium tracking-[0.12em] text-madera">PASO {paso + 1}/4</span>
        <div className="grid flex-1 grid-cols-4 gap-1.5" aria-hidden="true">
          {ORDEN.map((_, i) => (
            <span key={i} className="h-[3px] overflow-hidden rounded-full bg-linea">
              <motion.span
                className="block h-full rounded-full bg-verde"
                initial={false}
                animate={{ width: i <= paso ? '100%' : '0%' }}
                transition={{ duration: 0.5, ease: EASE }}
              />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function Contexto({ servicio, prof, fecha, onCambiar }: { servicio: Servicio; prof: Profesional | null; fecha: string | null; onCambiar: () => void }) {
  const cat = categorias.find((c) => c.id === servicio.categoria) ?? { nombre: 'Servicio', foto: img.general }
  const tono = tonoDe(servicio.categoria)
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="relative px-5 sm:px-8">
      <div className="flex items-center gap-3 rounded-xl border p-3 pr-4" style={{ backgroundColor: tono.fondo, borderColor: `${tono.acento}55` }}>
        <img src={prof?.foto ?? cat.foto} alt="" className="arco h-12 w-10 object-cover" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] text-gris">
            {servicio.nombre} · {duracionTxt(servicio.duracion)}
            {fecha ? ` · ${fechaLarga(fecha)}` : ''}
          </p>
          <p className="truncate font-serif text-[20px] leading-tight">{prof ? `Con ${prof.nombre}` : cat.nombre}</p>
        </div>
        <button onClick={onCambiar} className="min-h-[44px] px-1 text-[13px] font-medium underline-offset-4 hover:underline" style={{ color: tono.tinta }}>
          Cambiar
        </button>
      </div>
    </motion.div>
  )
}

function Titulo({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="relative px-5 pt-6 sm:px-8">
      <motion.h1
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE, delay: 0.05 }}
        className="font-serif text-[40px] leading-[1.02] tracking-[-0.015em] sm:text-[48px]"
      >
        {children}
      </motion.h1>
      {sub && <p className="mt-2 text-gris">{sub}</p>}
    </div>
  )
}

function BarraAccion({ children, disabled, onClick, type = 'button', cargando }: { children: React.ReactNode; disabled?: boolean; onClick?: () => void; type?: 'button' | 'submit'; cargando?: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 mt-auto bg-gradient-to-t from-hueso via-hueso to-hueso/0 px-5 pb-5 pt-8 sm:px-8">
      <motion.button
        type={type}
        disabled={disabled}
        onClick={onClick}
        whileTap={{ scale: 0.98 }}
        data-cargando={cargando ? 'true' : undefined}
        className="relative flex min-h-[56px] w-full items-center justify-between overflow-hidden rounded-lg bg-verde px-6 text-[16px] font-medium text-papel transition-colors disabled:bg-beige data-[cargando=true]:disabled:bg-verde"
      >
        {cargando && (
          <motion.span className="absolute inset-y-0 left-0 bg-verde-2" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 0.95, ease: 'easeInOut' }} />
        )}
        <span className="relative flex w-full items-center justify-between gap-4">{children}</span>
      </motion.button>
    </div>
  )
}

/* ---------------- 1. servicio ---------------- */
function PasoServicio({ elegido, onElegir, onSeguir }: { elegido: string | null; onElegir: (id: string) => void; onSeguir: () => void }) {
  const activas = categoriasActivas()
  const [cat, setCat] = useState<CategoriaId>(() => servicios.find((s) => s.id === elegido)?.categoria ?? activas[0]?.id ?? '')
  const lista = serviciosDe(cat)
  const s = servicios.find((x) => x.id === elegido)
  const catActual = categorias.find((c) => c.id === cat)
  const fotoCat = catActual?.foto ?? img.general
  const tono = tonoDe(cat)

  return (
    <>
      <Titulo sub="Primero el rubro, después el servicio.">Elegí tu servicio</Titulo>
      <div className="no-scrollbar relative mt-5 flex gap-2 overflow-x-auto px-5 sm:px-8" role="tablist">
        {activas.map((c) => {
          const on = cat === c.id
          const t = tonoDe(c.id)
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={on}
              onClick={() => setCat(c.id)}
              className="relative flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-4 text-[14px] transition-colors"
              style={{ borderColor: on ? t.acento : '#e4ddd1', backgroundColor: on ? t.fondo : '#fbf8f3', color: on ? t.tinta : '#6e695f' }}
            >
              <img src={c.foto} alt="" className="h-9 w-9 rounded-full object-cover" />
              <span className="relative font-medium">{c.nombre}</span>
            </button>
          )
        })}
      </div>

      {/* foto grande del rubro, con su color */}
      <div className="relative mx-5 mt-4 sm:mx-8">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={cat}
            initial={{ clipPath: 'inset(0% 0% 0% 100% round 18px)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0% round 18px)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="relative h-36 overflow-hidden rounded-[18px] sm:h-44"
          >
            <motion.img src={fotoCat} alt="" className="absolute inset-0 h-full w-full object-cover" initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.2, ease: EASE }} />
            <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${tono.tinta}e6 0%, ${tono.tinta}99 45%, ${tono.tinta}00 100%)` }} />
            <div className="relative flex h-full max-w-[70%] flex-col justify-end p-4 text-papel">
              <p className="font-serif text-[26px] leading-tight">{catActual?.nombre}</p>
              <p className="mt-0.5 text-[13px] text-papel/85">{catActual?.bajada}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <ul className="relative mt-4 space-y-2.5 px-5 pb-4 sm:px-8">
        {lista.map((x, i) => {
          const on = elegido === x.id
          return (
            <motion.li key={x.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05, duration: 0.4, ease: EASE }}>
              <button
                onClick={() => onElegir(x.id)}
                aria-pressed={on}
                className="w-full overflow-hidden rounded-xl border text-left transition-colors active:scale-[0.99]"
                style={{ borderColor: on ? tono.acento : '#e4ddd1', backgroundColor: on ? tono.fondo : 'rgba(251,248,243,0.8)' }}
              >
                <div className="flex items-center gap-4 p-4">
                  <span
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-papel transition"
                    style={{ borderColor: on ? tono.tinta : '#d8c8b4', backgroundColor: on ? tono.tinta : 'transparent' }}
                  >
                    {on && <Check size={12} weight="bold" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium leading-snug">{x.nombre}</span>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px]" style={{ backgroundColor: on ? '#fbf8f3' : tono.fondo, color: tono.tinta }}>
                      <Clock size={12} weight="bold" /> {duracionTxt(x.duracion)}
                    </span>
                  </span>
                  <span className="whitespace-nowrap font-serif text-[21px]">
                    {x.desde && <span className="mr-1 font-sans text-[11px] text-gris">desde</span>}
                    {precio(x.precio)}
                  </span>
                </div>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <p className="px-4 pb-4 pl-14 text-[14px]" style={{ color: tono.tinta }}>{x.detalle}.</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </motion.li>
          )
        })}
      </ul>
      <BarraAccion disabled={!s} onClick={onSeguir}>
        {s ? (
          <>
            <span>Continuar</span>
            <span className="flex items-center gap-2 font-serif text-[20px]">
              {s.desde ? 'desde ' : ''}
              {precio(s.precio)} <ArrowRight size={18} weight="bold" />
            </span>
          </>
        ) : (
          <span className="w-full text-center">Elegí un servicio</span>
        )}
      </BarraAccion>
    </>
  )
}

/* ---------------- 2. profesional ---------------- */
function PasoProfesional({ servicio, inicial, onElegir }: { servicio: Servicio; inicial: string | null; onElegir: (id: string) => void }) {
  const { personal } = useTurnos()
  const lista = useMemo<Profesional[]>(
    () => [...profesionalesDe(servicio), { id: CUALQUIERA, nombre: 'Cualquiera', rol: 'La primera que tenga lugar', categorias: [], foto: img.general, dias: [], activo: true }],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [servicio, personal],
  )
  const [i, setI] = useState(() => Math.max(0, lista.findIndex((p) => p.id === inicial)))
  const [dir, setDir] = useState(1)
  const p = lista[i]
  const mover = (d: number) => {
    tocar()
    setDir(d)
    setI((v) => (v + d + lista.length) % lista.length)
  }
  const soltar = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -50 || info.velocity.x < -400) mover(1)
    else if (info.offset.x > 50 || info.velocity.x > 400) mover(-1)
  }

  return (
    <>
      <Titulo>Elegí quién te atiende</Titulo>
      <div
        className="relative mx-5 mt-5 h-[min(56dvh,460px)] overflow-hidden rounded-2xl bg-verde outline-none sm:mx-8"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') mover(1)
          if (e.key === 'ArrowLeft') mover(-1)
        }}
        aria-roledescription="carrusel"
        aria-label={`Profesional ${i + 1} de ${lista.length}: ${p.nombre}`}
      >
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={p.id}
            custom={dir}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.4}
            onDragEnd={soltar}
            initial={{ x: `${dir * 100}%` }}
            animate={{ x: 0 }}
            exit={{ x: `${dir * -30}%`, opacity: 0.4 }}
            transition={{ type: 'spring', stiffness: 260, damping: 32 }}
            className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
          >
            <img src={p.foto} alt="" draggable={false} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-verde via-verde/35 to-verde/5" />
            <motion.p
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.6, ease: EASE }}
              className="absolute bottom-24 left-3 font-serif text-[68px] leading-[0.8] text-papel sm:text-[84px]"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
            >
              {p.nombre}
            </motion.p>
            <div className="absolute inset-x-0 bottom-0 p-5 text-papel">
              <p className="text-[12px] tracking-[0.14em] text-[#cbb27f]">{p.id === CUALQUIERA ? 'SIN PREFERENCIA' : 'PROFESIONAL'}</p>
              <p className="mt-1 text-[17px]">{p.rol}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-4 flex items-center justify-center gap-1" role="tablist" aria-label="Elegir profesional">
        {lista.map((x, k) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={k === i}
            aria-label={x.nombre}
            onClick={() => {
              if (k === i) return
              tocar()
              setDir(k > i ? 1 : -1)
              setI(k)
            }}
            className="relative grid h-12 w-12 place-items-center"
          >
            <motion.span
              animate={{ scale: k === i ? 1.5 : 1, opacity: k === i ? 1 : 0.4 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className={`font-serif text-[20px] tabular-nums ${k === i ? 'text-verde' : ''}`}
            >
              {k + 1}
            </motion.span>
            {k === i && <motion.span layoutId="prof-punto" className="absolute bottom-0 h-[2px] w-5 rounded bg-dorado" />}
          </button>
        ))}
      </div>
      <p className="text-center text-[13px] text-gris">Deslizá o tocá un número</p>

      <BarraAccion onClick={() => onElegir(p.id)}>
        <span>{p.id === CUALQUIERA ? 'Seguir sin preferencia' : `Reservar con ${p.nombre}`}</span>
        <ArrowRight size={18} weight="bold" />
      </BarraAccion>
    </>
  )
}

/* ---------------- 3. cuándo ---------------- */
function PasoCuando({
  servicio, profId, turnos, fecha, hora, onFecha, onHora, onSeguir,
}: {
  servicio: Servicio
  profId: string | null
  turnos: Turno[]
  fecha: string | null
  hora: string | null
  onFecha: (f: string) => void
  onHora: (h: string) => void
  onSeguir: () => void
}) {
  const dias = useMemo(() => {
    const { ini, fin } = diasReservables()
    const arr: { iso: string; libres: number; cerrado: boolean }[] = []
    for (const d = new Date(ini); d <= fin; d.setDate(d.getDate() + 1)) {
      const iso = isoLocal(d)
      const cerrado = !horarios[d.getDay()]
      arr.push({ iso, cerrado, libres: cerrado ? 0 : horariosLibres(iso, servicio, profId).length })
    }
    return arr
  }, [servicio, turnos, profId])

  useEffect(() => {
    if (!fecha || !dias.find((d) => d.iso === fecha && d.libres)) {
      const p = dias.find((d) => d.libres)
      if (p) onFecha(p.iso)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tira = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = tira.current?.querySelector('[aria-pressed="true"]') as HTMLElement | null
    if (el && tira.current) tira.current.scrollTo({ left: el.offsetLeft - tira.current.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
  }, [fecha])

  const libres = fecha ? horariosLibres(fecha, servicio, profId) : []
  const tono = tonoDe(servicio.categoria)
  const grupos: [string, string[], typeof Sun, string][] = [
    ['Mañana', libres.filter((h) => h < '13:00'), Sun, '#f4ead6'],
    ['Tarde', libres.filter((h) => h >= '13:00' && h < '18:00'), SunHorizon, '#f4e4dc'],
    ['Última hora', libres.filter((h) => h >= '18:00'), Moon, '#e6e9dd'],
  ]
  const mesVisible = fecha ? new Intl.DateTimeFormat('es-AR', { month: 'long' }).format(desdeIso(fecha)) : ''

  return (
    <>
      <Titulo sub="Los días con punto tienen lugar.">¿Cuándo venís?</Titulo>
      <p className="relative px-5 pt-4 text-[12px] font-medium uppercase tracking-[0.14em] sm:px-8" style={{ color: tono.tinta }}>{mesVisible}</p>
      <div ref={tira} className="no-scrollbar relative mt-2 flex gap-2 overflow-x-auto px-5 pb-1 sm:px-8" aria-label="Días">
        {dias.map((d) => {
          const date = desdeIso(d.iso)
          const on = fecha === d.iso
          const off = d.cerrado || !d.libres
          return (
            <button
              key={d.iso}
              disabled={off}
              onClick={() => onFecha(d.iso)}
              aria-pressed={on}
              aria-label={`${fechaLarga(d.iso)}${off ? ', sin lugar' : `, ${d.libres} horarios`}`}
              className={`relative flex w-[60px] shrink-0 flex-col items-center rounded-xl border py-2.5 transition-colors ${
                on ? 'border-transparent text-papel' : off ? 'border-transparent text-[#c4bdb1]' : 'border-linea bg-papel'
              }`}
            >
              {on && <motion.span layoutId="dia" className="absolute inset-0 rounded-xl" style={{ backgroundColor: tono.tinta }} transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <span className="relative text-[11px] uppercase tracking-wider opacity-80">
                {new Intl.DateTimeFormat('es-AR', { weekday: 'short' }).format(date).replace('.', '')}
              </span>
              <span className="relative font-serif text-[26px] leading-tight tabular-nums">{date.getDate()}</span>
              <span className={`relative h-1 w-1 rounded-full ${!off && !on ? 'bg-salvia-tx/60' : 'bg-transparent'}`} />
            </button>
          )
        })}
      </div>

      <div className="px-5 pb-4 sm:px-8">
        <AnimatePresence mode="wait">
          <motion.div key={fecha ?? 'nada'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            {fecha && libres.length === 0 && (
              <p className="mt-6 rounded-xl border border-dashed border-linea p-6 text-center text-gris">Este día no quedan horarios. Probá con otro.</p>
            )}
            {grupos.map(([t, hs, Icono, fondo]) =>
              hs.length ? (
                <div key={t} className="mt-6">
                  <p className="mb-3 inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-[13px] font-medium" style={{ backgroundColor: fondo }}>
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-papel/80"><Icono size={16} weight="duotone" /></span>
                    {t} <span className="font-normal text-gris">· {hs.length}</span>
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {hs.map((h, k) => (
                      <motion.button
                        key={h}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: k * 0.025 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => onHora(h)}
                        aria-pressed={hora === h}
                        className={`relative min-h-[48px] rounded-lg border text-[15px] tabular-nums ${hora === h ? 'border-transparent text-papel' : 'border-linea bg-papel'}`}
                      >
                        {hora === h && <motion.span layoutId="hora" className="absolute inset-0 rounded-lg" style={{ backgroundColor: tono.tinta }} transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                        <span className="relative">{h}</span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              ) : null,
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <BarraAccion disabled={!hora} onClick={onSeguir}>
        {hora && fecha ? (
          <>
            <span>Continuar</span>
            <span className="flex items-center gap-2 capitalize">
              {new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric' }).format(desdeIso(fecha)).replace('.', '')} · {hora}
              <ArrowRight size={18} weight="bold" />
            </span>
          </>
        ) : (
          <span className="w-full text-center">Elegí un horario</span>
        )}
      </BarraAccion>
    </>
  )
}

/* ---------------- 4. revisar y confirmar ---------------- */
const BORRADOR = 'kuyen.datos.v1'

function PasoRevisar({
  servicio, hora, onConfirmar, onOcupado,
}: {
  servicio: Servicio
  hora: string
  onConfirmar: (d: { nombre: string; telefono: string; notas: string }) => boolean
  onOcupado: () => void
}) {
  const [d, setD] = useState(() => {
    try {
      const raw = localStorage.getItem(BORRADOR)
      if (raw) {
        const v = JSON.parse(raw)
        return { nombre: v.nombre ?? '', telefono: v.telefono ?? '', notas: '' }
      }
    } catch { /* sin almacenamiento */ }
    return { nombre: '', telefono: '', notas: '' }
  })
  const [tocado, setTocado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const errNombre = d.nombre.trim().length < 3 ? 'Escribí tu nombre y apellido.' : null
  const dig = d.telefono.replace(/\D/g, '')
  const errTel = dig.length < 8 || dig.length > 13 ? 'Revisá el número: entre 8 y 13 dígitos, con código de área.' : null

  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    setTocado(true)
    if (errNombre || errTel) return
    setEnviando(true)
    try {
      localStorage.setItem(BORRADOR, JSON.stringify({ nombre: d.nombre, telefono: d.telefono }))
    } catch { /* sin almacenamiento */ }
    setTimeout(() => {
      if (!onConfirmar(d)) {
        setOcupado(true)
        setEnviando(false)
      }
    }, 950)
  }

  const [hh, mm] = hora.split(':')
  const fotoCat = categorias.find((c) => c.id === servicio.categoria)?.foto ?? img.general
  const tono = tonoDe(servicio.categoria)
  return (
    <form onSubmit={enviar} noValidate className="flex flex-1 flex-col">
      <Titulo>Revisá tu turno</Titulo>
      <div className="relative mx-5 mt-5 overflow-hidden rounded-2xl bg-verde p-6 text-papel sm:mx-8">
        {/* la foto del rubro, teñida, detrás del horario */}
        <motion.img src={fotoCat} alt="" className="absolute inset-0 h-full w-full object-cover" initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 1.4, ease: EASE }} />
        <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${tono.tinta}d9 0%, #34432ff2 60%)` }} />
        <div className="relative">
        <p className="text-[12px] tracking-[0.14em] text-[#cbb27f]">TE ESPERAMOS A LAS</p>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6, ease: EASE }}
          className="mt-1 font-serif text-[88px] leading-[0.9] tabular-nums tracking-[-0.03em]"
        >
          {hh}
          <span className="text-[#cbb27f]">:</span>
          {mm}
        </motion.p>
        <div className="mt-4 flex items-baseline justify-between border-t border-papel/15 pt-4">
          <span className="text-papel/75">Abonás en el local</span>
          <span className="font-serif text-[28px]">
            {servicio.desde && <span className="mr-1 font-sans text-[12px] text-papel/70">desde</span>}
            {precio(servicio.precio)}
          </span>
        </div>
        </div>
      </div>

      {ocupado && (
        <div className="mx-5 mt-4 flex items-center justify-between gap-3 rounded-lg bg-rojo-bg px-4 py-3 text-[14px] text-rojo sm:mx-8">
          Ese horario se acaba de ocupar.
          <button type="button" onClick={onOcupado} className="min-h-[44px] font-medium underline">Elegir otro</button>
        </div>
      )}

      <div className="mt-6 grid gap-5 px-5 pb-4 sm:px-8">
        <div className="grid gap-2">
          <label htmlFor="campo-nombre" className="text-[14px] font-medium">Nombre y apellido</label>
          <input id="campo-nombre" className="campo" autoComplete="name" placeholder="Ej.: Martina Quiroga" value={d.nombre}
            onChange={(e) => setD({ ...d, nombre: e.target.value })} aria-invalid={tocado && !!errNombre} />
          {tocado && errNombre && <p className="text-[13px] text-rojo">{errNombre}</p>}
        </div>
        <div className="grid gap-2">
          <label htmlFor="campo-telefono" className="text-[14px] font-medium">WhatsApp</label>
          <input id="campo-telefono" className="campo" type="tel" inputMode="tel" autoComplete="tel" placeholder="11 4387-2916" value={d.telefono}
            onChange={(e) => setD({ ...d, telefono: e.target.value })} aria-invalid={tocado && !!errTel} />
          {tocado && errTel ? <p className="text-[13px] text-rojo">{errTel}</p> : <p className="text-[13px] text-gris">Te mandamos la confirmación y un recordatorio antes del turno.</p>}
        </div>
        <div className="grid gap-2">
          <label htmlFor="campo-notas" className="text-[14px] font-medium">Algo que debamos saber <span className="font-normal text-gris">(opcional)</span></label>
          <textarea id="campo-notas" className="campo min-h-[84px] py-3" placeholder="Alergias, diseño que te gustaría, si es tu primera vez…" value={d.notas}
            onChange={(e) => setD({ ...d, notas: e.target.value })} />
        </div>
      </div>

      <BarraAccion type="submit" disabled={enviando} cargando={enviando}>
        {enviando ? <span className="w-full text-center">Confirmando…</span> : (<><span>Confirmar turno</span><Check size={18} weight="bold" /></>)}
      </BarraAccion>
    </form>
  )
}

/* ---------------- capas a pantalla completa ---------------- */
function Capa({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ clipPath: 'circle(0% at 50% 100%)' }}
      animate={{ clipPath: 'circle(150% at 50% 100%)' }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      transition={{ duration: 0.6, ease: EASE }}
      className="fixed inset-0 z-50 grid place-items-center bg-verde text-papel"
    >
      {children}
    </motion.div>
  )
}

function Intro() {
  return (
    <motion.div exit={{ opacity: 0, transition: { duration: 0.45 } }} className="fixed inset-0 z-50 grid place-items-center bg-verde text-papel">
      <div className="text-center">
        <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ duration: 0.8, ease: EASE }}>
          <Isotipo className="mx-auto h-20 w-20 text-[#cbb27f]" />
        </motion.div>
        <motion.p initial={{ opacity: 0, letterSpacing: '0.6em' }} animate={{ opacity: 1, letterSpacing: '0.22em' }} transition={{ delay: 0.2, duration: 0.9, ease: EASE }}
          className="mt-5 pl-[0.22em] font-serif text-[40px]">
          KÜYEN
        </motion.p>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 0.7 }} transition={{ delay: 0.5 }} className="mt-1 text-[12px] tracking-[0.3em]">
          RESERVÁ TU MOMENTO
        </motion.p>
      </div>
    </motion.div>
  )
}

function Puente({ texto }: { texto: string }) {
  return (
    <Capa>
      <motion.p initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.5, ease: EASE }}
        className="px-8 text-center font-serif text-[52px] italic leading-[1.02] sm:text-[72px]">
        {texto}
      </motion.p>
    </Capa>
  )
}

function Agendado() {
  return (
    <Capa>
      <div className="text-center">
        <div className="relative mx-auto h-20 w-20">
          {/* ondas que se abren desde el check */}
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="absolute inset-0 rounded-full border border-[#cbb27f]"
              initial={{ scale: 1, opacity: 0.7 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ delay: 0.4 + i * 0.25, duration: 1.4, ease: EASE }}
            />
          ))}
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.25, type: 'spring', stiffness: 220, damping: 14 }}
            className="relative grid h-20 w-20 place-items-center rounded-full bg-papel text-verde">
            <Check size={36} weight="bold" />
          </motion.div>
        </div>
        <motion.p initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35, duration: 0.5, ease: EASE }}
          className="mt-6 px-6 font-serif text-[56px] italic leading-none sm:text-[72px]">
          ¡Turno agendado!
        </motion.p>
      </div>
    </Capa>
  )
}

function Listo({ turno, onOtro }: { turno: Turno; onOtro: () => void }) {
  const s = servicios.find((x) => x.id === turno.servicioId)!
  const { personal } = useTurnos()
  const p = personal.find((x) => x.id === turno.profesionalId)
  const nombre = turno.nombre.trim().split(' ')[0]
  const msg = `Hola Küyen, reservé ${s.nombre}${p ? ` con ${p.nombre}` : ''} para el ${fechaLarga(turno.fecha)} a las ${turno.hora} h. Soy ${turno.nombre}.`
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 overflow-y-auto bg-verde text-papel">
      <div className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col px-6 pb-8 pt-16">
        <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 16 }}
          className="grid h-14 w-14 place-items-center rounded-full bg-[#cbb27f] text-verde">
          <Check size={26} weight="bold" />
        </motion.div>
        <motion.h2 initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1, duration: 0.6, ease: EASE }}
          className="mt-6 font-serif text-[60px] leading-[0.95]">
          ¡Listo, <em>{nombre}</em>!
        </motion.h2>
        <p className="mt-3 text-papel/75">Tu turno quedó agendado. Gracias por elegir tu bienestar.</p>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, duration: 0.6, ease: EASE }}
          className="mt-8 rounded-2xl bg-papel/[0.07] p-5 ring-1 ring-papel/10">
          <div className="flex items-end justify-between gap-4">
            <p className="font-serif text-[56px] leading-none tabular-nums">{turno.hora}</p>
            <p className="pb-1 text-right text-[14px] text-papel/80">{fechaLarga(turno.fecha)}</p>
          </div>
          <dl className="mt-4 space-y-2 border-t border-papel/10 pt-4 text-[15px]">
            <div className="flex justify-between gap-4"><dt className="text-papel/60">Servicio</dt><dd className="text-right">{s.nombre}</dd></div>
            {p && <div className="flex justify-between gap-4"><dt className="text-papel/60">Con</dt><dd>{p.nombre}</dd></div>}
            <div className="flex justify-between gap-4"><dt className="text-papel/60">Duración</dt><dd>{duracionTxt(s.duracion)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-papel/60">Dónde</dt><dd className="text-right">{ESTUDIO.zona}</dd></div>
          </dl>
        </motion.div>

        <div className="mt-auto grid gap-3 pt-10">
          <a
            className="btn min-h-[56px] bg-[#cbb27f] text-verde hover:bg-[#d6bf91]"
            href={ESTUDIO.whatsapp ? `https://wa.me/${ESTUDIO.whatsapp}?text=${encodeURIComponent(msg)}` : 'https://wa.me/'}
          >
            <WhatsappLogo size={20} weight="bold" /> Volver a WhatsApp
          </a>
          <a href="#inicio" className="btn min-h-[56px] bg-papel text-verde hover:bg-hueso">
            Conocé Küyen <ArrowRight size={18} weight="bold" />
          </a>
          <div className="flex justify-center gap-6 pt-1">
            <a href="#mis-turnos" className="min-h-[44px] content-center text-[14px] text-papel/70 hover:text-papel">Ver mis turnos</a>
            <button onClick={onOtro} className="min-h-[44px] text-[14px] text-papel/70 hover:text-papel">Reservar otro turno</button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CaretLeft, CaretRight, Lightning } from '@phosphor-icons/react'
import { desdeIso, fechaLarga, isoLocal, sumarDias } from '../agenda'

/* Calendario de un mes para elegir fecha: reemplaza la tira de días que se scrolleaba de costado.
   Cada día muestra si tiene lugar (punto), si quedan pocos (punto madera) o si está completo. */

const EASE = [0.16, 1, 0.3, 1] as const
const SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const fmtMes = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' })

export type InfoDia = { libres: number } | null // null: cerrado o esa profesional no trabaja

const inicioMes = (iso: string) => iso.slice(0, 8) + '01'
const mesMas = (iso: string, n: number) => {
  const d = desdeIso(inicioMes(iso))
  d.setMonth(d.getMonth() + n)
  return isoLocal(d)
}

export function CalendarioMes({
  desde, hasta, valor, onElegir, info, color = 'var(--color-verde)', compacto = false,
}: {
  desde: string
  hasta: string
  valor: string | null
  onElegir: (iso: string) => void
  info: (iso: string) => InfoDia
  color?: string
  compacto?: boolean
}) {
  const [mes, setMes] = useState(() => inicioMes(valor ?? desde))
  const [dir, setDir] = useState(1)
  const puedeAtras = mes > inicioMes(desde)
  const puedeAdelante = mesMas(mes, 1) <= hasta

  const celdas = useMemo(() => {
    const primero = desdeIso(mes)
    const vacias = (primero.getDay() + 6) % 7 // la semana arranca el lunes
    const total = new Date(primero.getFullYear(), primero.getMonth() + 1, 0).getDate()
    const lista: ({ iso: string; dato: InfoDia; fuera: boolean } | null)[] = Array(vacias).fill(null)
    for (let i = 0; i < total; i++) {
      const iso = sumarDias(mes, i)
      const fuera = iso < desde || iso > hasta
      lista.push({ iso, fuera, dato: fuera ? null : info(iso) })
    }
    return lista
  }, [mes, desde, hasta, info])

  const conLugar = celdas.filter((c) => c && c.dato && c.dato.libres > 0).length
  const primerLibre = useMemo(() => {
    for (let d = desde; d <= hasta; d = sumarDias(d, 1)) if ((info(d)?.libres ?? 0) > 0) return d
    return null
  }, [desde, hasta, info])

  const ir = (n: number) => {
    setDir(n)
    setMes(mesMas(mes, n))
  }
  const hoy = isoLocal(new Date())

  return (
    <div className="select-none">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => ir(-1)} disabled={!puedeAtras} aria-label="Mes anterior" className="grid h-10 w-10 place-items-center rounded-full border border-linea bg-papel disabled:opacity-30">
          <CaretLeft size={15} weight="bold" />
        </button>
        <div className="text-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p key={mes} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className={`font-serif leading-none first-letter:uppercase ${compacto ? 'text-[22px]' : 'text-[26px]'}`}>
              {fmtMes.format(desdeIso(mes)).replace(' de ', ' ')}
            </motion.p>
          </AnimatePresence>
          <p className="mt-1 text-[12px] text-gris">{conLugar ? `${conLugar} ${conLugar === 1 ? 'día' : 'días'} con lugar` : 'Sin lugar este mes'}</p>
        </div>
        <button type="button" onClick={() => ir(1)} disabled={!puedeAdelante} aria-label="Mes siguiente" className="grid h-10 w-10 place-items-center rounded-full border border-linea bg-papel disabled:opacity-30">
          <CaretRight size={15} weight="bold" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-7 text-center text-[11px] uppercase tracking-[0.1em] text-gris">
        {SEMANA.map((d, i) => <span key={i}>{d}</span>)}
      </div>

      <div className="relative mt-1 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={mes}
            custom={dir}
            variants={{ entra: (d: number) => ({ x: d * 40, opacity: 0 }), quieto: { x: 0, opacity: 1 }, sale: (d: number) => ({ x: d * -40, opacity: 0 }) }}
            initial="entra"
            animate="quieto"
            exit="sale"
            transition={{ duration: 0.35, ease: EASE }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={(_, i) => {
              if (i.offset.x < -50 && puedeAdelante) ir(1)
              else if (i.offset.x > 50 && puedeAtras) ir(-1)
            }}
            className="grid touch-pan-y grid-cols-7 gap-1"
          >
            {celdas.map((c, i) => {
              if (!c) return <span key={`v${i}`} />
              const n = Number(c.iso.slice(8))
              const on = valor === c.iso
              const libres = c.dato?.libres ?? 0
              const off = c.fuera || !c.dato || libres === 0
              const pocos = !off && libres <= 3
              return (
                <button
                  key={c.iso}
                  type="button"
                  disabled={off}
                  onClick={() => onElegir(c.iso)}
                  aria-pressed={on}
                  aria-label={`${fechaLarga(c.iso)}${off ? ', sin lugar' : `, ${libres} horarios`}`}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-xl transition-colors ${compacto ? 'max-h-12' : 'max-h-14'} ${
                    on ? 'text-papel' : off ? 'text-[#c9c1b4]' : 'text-tinta hover:bg-hueso'
                  } ${c.fuera ? 'opacity-40' : ''}`}
                >
                  {on && <motion.span layoutId="cal-sel" className="absolute inset-0 rounded-xl" style={{ background: color }} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  {c.iso === hoy && !on && <span className="absolute inset-1 rounded-lg border border-dorado/60" />}
                  <span className={`relative font-serif leading-none tabular-nums ${compacto ? 'text-[18px]' : 'text-[20px]'} ${off && !c.fuera && c.dato ? 'line-through decoration-[#d8d0c3]' : ''}`}>{n}</span>
                  <span
                    className="relative mt-1 h-1.5 w-1.5 rounded-full"
                    style={{ background: off ? 'transparent' : on ? 'var(--color-papel)' : pocos ? 'var(--color-madera)' : color }}
                  />
                </button>
              )
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[12px] text-gris">
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} /> Con lugar</span>
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-madera" /> Quedan pocos</span>
          <span className="flex items-center gap-1.5"><span className="line-through">12</span> Completo</span>
        </span>
        {primerLibre && valor !== primerLibre && (
          <button
            type="button"
            onClick={() => {
              setDir(primerLibre > mes ? 1 : -1)
              setMes(inicioMes(primerLibre))
              onElegir(primerLibre)
            }}
            className="flex items-center gap-1 rounded-full bg-hueso px-3 py-1.5 text-tinta"
          >
            <Lightning size={13} weight="fill" className="text-dorado" /> Primer día libre
          </button>
        )}
      </div>
    </div>
  )
}

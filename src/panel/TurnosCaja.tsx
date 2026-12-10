import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Clock, Receipt } from '@phosphor-icons/react'
import { servicios, tonoDe } from '../data'
import { aMin, duracionDe, isoLocal, type Turno } from '../agenda'
import { Vacio } from './Admin'

/* Los turnos de la caja como una línea del día.
   "Por horario": la jornada de arriba abajo, con la marca de ahora; los que ya terminaron y no se cobraron se destacan.
   "Como se cobró": el registro en el orden en que se fueron cargando los cobros, con la hora de cada uno. */

const EASE = [0.16, 1, 0.3, 1] as const
const horaDe = (ts: number) => new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ts))
const franja = (h: string) => (h < '13:00' ? 'Mañana' : h < '18:00' ? 'Tarde' : 'Última hora')

function useAhora() {
  const [m, setM] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setM(new Date()), 60000)
    return () => clearInterval(id)
  }, [])
  return m
}

export function TurnosCaja({
  fecha, turnos, pendientes, cerrado, nombreDe, accion,
}: {
  fecha: string
  turnos: Turno[]
  pendientes: number
  cerrado: boolean
  nombreDe: (id?: string) => string
  accion: (t: Turno) => React.ReactNode
}) {
  const [vista, setVista] = useState<'horario' | 'cobros'>('horario')
  const ahora = useAhora()
  const esHoy = fecha === isoLocal(ahora)
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes()
  const cobrados = turnos.filter((t) => t.cobro || t.ausente).sort((a, b) => (b.cobro?.ts ?? 0) - (a.cobro?.ts ?? 0))
  const atrasados = turnos.filter((t) => !t.cobro && !t.ausente && (fecha < isoLocal(ahora) || (esHoy && aMin(t.hora) + duracionDe(t) <= minAhora))).length

  // dónde va la marca de "ahora": antes del primer turno que todavía no empezó
  const idxAhora = esHoy ? turnos.findIndex((t) => aMin(t.hora) > minAhora) : -1

  return (
    <section className="overflow-hidden rounded-xl border border-linea bg-papel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-linea px-4 py-3">
        <div>
          <p className="font-medium">Turnos del día</p>
          <p className="text-[13px] text-gris">
            {pendientes ? `${pendientes} por cobrar` : 'Todo registrado'}
            {atrasados > 0 && !cerrado && <span className="text-madera"> · {atrasados} ya {atrasados === 1 ? 'terminó' : 'terminaron'}</span>}
          </p>
        </div>
        <div role="radiogroup" aria-label="Orden" className="relative grid grid-cols-2 rounded-full bg-hueso p-1 text-[13px]">
          {([['horario', 'Por horario', Clock], ['cobros', 'Como se cobró', Receipt]] as const).map(([id, txt, Icono]) => (
            <button
              key={id}
              role="radio"
              aria-checked={vista === id}
              onClick={() => setVista(id)}
              className={`relative flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-3 transition-colors ${vista === id ? 'text-papel' : 'text-gris'}`}
            >
              {vista === id && <motion.span layoutId="caja-vista" className="absolute inset-0 rounded-full bg-verde" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <Icono size={14} weight="bold" className="relative" />
              <span className="relative whitespace-nowrap">{txt}</span>
            </button>
          ))}
        </div>
      </div>

      {turnos.length === 0 ? (
        <div className="p-4"><Vacio texto="No hay turnos este día." /></div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {vista === 'horario' ? (
            <motion.ol key="horario" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="relative py-2">
              {/* el hilo del día */}
              <span className="absolute bottom-4 left-[83px] top-4 w-px bg-linea" aria-hidden />
              {turnos.map((t, i) => {
                const fin = aMin(t.hora) + duracionDe(t)
                const enCurso = esHoy && aMin(t.hora) <= minAhora && minAhora < fin
                const termino = fecha < isoLocal(ahora) || (esHoy && fin <= minAhora)
                const falta = !t.cobro && !t.ausente && termino && !cerrado
                const tono = tonoDe(servicios.find((s) => s.id === t.servicioId)?.categoria)
                const nuevaFranja = i === 0 || franja(turnos[i - 1].hora) !== franja(t.hora)
                return (
                  <li key={t.id} className="contents">
                    {nuevaFranja && (
                      <p className="relative py-2 pl-[102px] pr-4 text-[11px] font-medium uppercase tracking-[0.14em] text-madera">{franja(t.hora)}</p>
                    )}
                    {i === idxAhora && <MarcaAhora ahora={ahora} />}
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i, 12) * 0.04, duration: 0.45, ease: EASE }}
                      className={`relative grid grid-cols-[48px_14px_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2.5 ${falta ? 'bg-[#f6eedd]/70' : ''}`}
                    >
                      <span className="text-right leading-tight">
                        <span className="block font-serif text-[19px] tabular-nums">{t.hora}</span>
                      </span>
                      <span className="relative grid place-items-center">
                        {enCurso && <span className="absolute h-4 w-4 animate-ping rounded-full bg-verde/30" />}
                        <span
                          className={`relative h-3 w-3 rounded-full border-2 ${t.cobro ? 'border-verde bg-verde' : t.ausente ? 'border-rojo bg-papel' : 'bg-papel'}`}
                          style={!t.cobro && !t.ausente ? { borderColor: tono.acento } : undefined}
                        />
                      </span>
                      <span className={`min-w-0 ${t.ausente ? 'opacity-60' : ''}`}>
                        <span className="block truncate font-medium">{t.nombre}</span>
                        <span className="block truncate text-[13px] text-gris">
                          {servicios.find((x) => x.id === t.servicioId)?.nombre ?? 'Servicio'} · {nombreDe(t.profesionalId)}
                        </span>
                        {enCurso && <span className="mt-1 inline-block rounded-full bg-salvia px-2 py-0.5 text-[11px] text-salvia-tx">En curso</span>}
                        {falta && <span className="mt-1 inline-block rounded-full bg-papel px-2 py-0.5 text-[11px] text-madera">Terminó, falta cobrar</span>}
                      </span>
                      <span>{accion(t)}</span>
                    </motion.div>
                  </li>
                )
              })}
              {esHoy && idxAhora === -1 && <MarcaAhora ahora={ahora} />}
            </motion.ol>
          ) : (
            <motion.div key="cobros" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {cobrados.length === 0 ? (
                <p className="px-4 py-10 text-center text-[14px] text-gris">Todavía no se cobró nada. Cada cobro va a aparecer acá, el último arriba.</p>
              ) : (
                <ol className="divide-y divide-linea">
                  <AnimatePresence initial={false}>
                    {cobrados.map((t, i) => (
                      <motion.li
                        key={t.id}
                        layout
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ delay: Math.min(i, 10) * 0.03, duration: 0.4, ease: EASE }}
                        className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                      >
                        <span className="leading-tight">
                          <span className="block font-serif text-[19px] tabular-nums">{t.cobro?.ts ? horaDe(t.cobro.ts) : '—'}</span>
                          <span className="block text-[11px] text-gris">{t.ausente ? 'no vino' : 'cobrado'}</span>
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{t.nombre}</span>
                          <span className="block truncate text-[13px] text-gris">Turno de las {t.hora} · {nombreDe(t.profesionalId)}</span>
                        </span>
                        <span>{accion(t)}</span>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ol>
              )}
              {pendientes > 0 && (
                <button onClick={() => setVista('horario')} className="w-full border-t border-linea px-4 py-3 text-left text-[13px] text-madera">
                  Faltan {pendientes} por cobrar · ver por horario
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </section>
  )
}

function MarcaAhora({ ahora }: { ahora: Date }) {
  return (
    <div className="relative flex items-center gap-2 py-1 pl-[58px] pr-4" aria-label="Ahora">
      <span className="z-[1] rounded-full bg-rojo px-2 py-0.5 text-[11px] font-medium tabular-nums text-papel">{horaDe(ahora.getTime())}</span>
      <span className="h-px flex-1 bg-rojo/60" />
    </div>
  )
}

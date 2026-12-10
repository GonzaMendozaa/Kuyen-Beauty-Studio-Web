import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarBlank, Clock } from '@phosphor-icons/react'
import { duracionTxt, servicios } from '../data'
import { aMin, esPropio, fechaLarga, isoLocal, useTurnos, type Turno } from '../agenda'
import { Ramita } from '../components/Marca'

export function MisTurnos() {
  const { turnos: todos, cancelar } = useTurnos()
  const turnos = todos.filter(esPropio)
  const ahora = new Date()
  const hoy = isoLocal(ahora)
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes()
  const esFuturo = (t: Turno) => t.fecha > hoy || (t.fecha === hoy && aMin(t.hora) >= minAhora)
  const orden = (a: Turno, b: Turno) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)

  const proximos = turnos.filter((t) => t.estado === 'confirmado' && esFuturo(t)).sort(orden)
  const historial = turnos.filter((t) => t.estado === 'cancelado' || !esFuturo(t)).sort((a, b) => orden(b, a))

  return (
    <section className="mx-auto max-w-[880px] px-5 pb-24 pt-10 md:px-8 md:pt-14">
      <h1 className="font-serif text-[44px] leading-[1.05] tracking-[-0.01em] md:text-[56px]">Mis turnos</h1>
      <p className="mt-2 text-gris">
        {proximos.length ? `Tenés ${proximos.length} ${proximos.length === 1 ? 'turno próximo' : 'turnos próximos'}.` : 'Tus reservas aparecen acá.'}
      </p>

      {proximos.length === 0 ? (
        <div className="relative mt-10 overflow-hidden rounded-xl border border-linea bg-papel px-6 py-14 text-center">
          <Ramita className="mx-auto h-24 w-20 text-dorado/60" />
          <p className="mt-4 font-serif text-[28px]">Todavía no tenés turnos</p>
          <p className="mx-auto mt-2 max-w-[38ch] text-gris">Cuidarte también es tu momento. Elegí un servicio y reservá en menos de un minuto.</p>
          <a href="#reservar" className="btn-primario mt-6">
            Reservar turno
          </a>
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          <AnimatePresence initial={false}>
            {proximos.map((t) => (
              <TarjetaTurno key={t.id} t={t} onCancelar={() => cancelar(t.id)} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {historial.length > 0 && (
        <div className="mt-16">
          <p className="eyebrow">Historial</p>
          <ul className="mt-3">
            {historial.map((t) => {
              const s = servicios.find((x) => x.id === t.servicioId)
              return (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-linea py-4 text-[15px]">
                  <span className={t.estado === 'cancelado' ? 'text-gris line-through' : ''}>{s?.nombre}</span>
                  <span className="text-gris">
                    {fechaLarga(t.fecha)}, {t.hora} h
                    <span
                      className={`ml-3 rounded-full px-2 py-0.5 text-[11px] ${
                        t.estado === 'cancelado' ? 'bg-rojo-bg text-rojo' : 'bg-salvia text-salvia-tx'
                      }`}
                    >
                      {t.estado === 'cancelado' ? 'Cancelado' : 'Realizado'}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      <p className="mt-10 text-[13px] text-gris">Los turnos se guardan en este dispositivo.</p>
    </section>
  )
}

function TarjetaTurno({ t, onCancelar }: { t: Turno; onCancelar: () => void }) {
  const [confirmar, setConfirmar] = useState(false)
  const { personal } = useTurnos()
  const prof = personal.find((p) => p.id === t.profesionalId)
  const s = servicios.find((x) => x.id === t.servicioId)
  const d = new Date(t.fecha + 'T12:00')
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="grid grid-cols-[auto_1fr] gap-5 rounded-xl border border-linea bg-papel p-5 sm:grid-cols-[auto_1fr_auto] sm:items-center"
    >
      <div className="arco grid w-16 place-items-center bg-verde px-2 pb-3 pt-4 text-center text-papel">
        <span className="text-[11px] uppercase tracking-wider text-[#cbb27f]">
          {new Intl.DateTimeFormat('es-AR', { month: 'short' }).format(d).replace('.', '')}
        </span>
        <span className="font-serif text-[30px] leading-none">{d.getDate()}</span>
      </div>
      <div>
        <p className="font-serif text-[24px] leading-tight">{s?.nombre}</p>
        {prof && <p className="text-[14px] text-madera">Con {prof.nombre}</p>}
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-gris">
          <span className="inline-flex items-center gap-1.5">
            <CalendarBlank size={15} weight="bold" /> {fechaLarga(t.fecha)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock size={15} weight="bold" /> {t.hora} h · {s ? duracionTxt(s.duracion) : ''}
          </span>
        </p>
      </div>
      <div className="col-span-2 flex justify-end gap-2 sm:col-span-1">
        {confirmar ? (
          <>
            <button className="btn-borde min-h-[40px] px-4 text-[14px]" onClick={() => setConfirmar(false)}>
              Mantener
            </button>
            <button className="btn min-h-[40px] bg-rojo px-4 text-[14px] text-papel hover:bg-[#86231f]" onClick={onCancelar}>
              Sí, cancelar
            </button>
          </>
        ) : (
          <button className="min-h-[40px] px-3 text-[14px] text-rojo hover:underline" onClick={() => setConfirmar(true)}>
            Cancelar turno
          </button>
        )}
      </div>
    </motion.li>
  )
}

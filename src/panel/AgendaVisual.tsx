import { motion, useReducedMotion } from 'motion/react'
import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { horarios, servicios, tonoDe, type Profesional } from '../data'
import { aHora, aMin, duracionDe, isoLocal, ocupacion, sumarDias, type Turno } from '../agenda'

/* Agenda visual del panel: tira de la semana, tarjetas por profesional con su día y su semana,
   y los bloques de turno teñidos por categoría. Todo entra en pantalla: nada de scroll de costado. */

const EASE = [0.16, 1, 0.3, 1] as const
const LETRA = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export const diaDe = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).getDay()
}
export const lunesDe = (iso: string) => sumarDias(iso, -((diaDe(iso) + 6) % 7))
export const tonoTurno = (t: Turno) => tonoDe(servicios.find((s) => s.id === t.servicioId)?.categoria)

/** Promedio de ocupación de un grupo en un día; null si nadie trabaja o el estudio cierra. */
function ocupacionGrupo(ids: string[], fecha: string) {
  const v = ids.map((id) => ocupacion(id, fecha)).filter((x): x is number => x !== null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

/** Anillo de ocupación: se dibuja al aparecer. */
export function Anillo({ valor, tam = 28, grosor = 3, children }: { valor: number; tam?: number; grosor?: number; children?: React.ReactNode }) {
  const r = (tam - grosor) / 2
  const quieto = useReducedMotion()
  return (
    <span className="relative inline-grid place-items-center" style={{ width: tam, height: tam }}>
      <svg width={tam} height={tam} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.14} strokeWidth={grosor} />
        <motion.circle
          cx={tam / 2}
          cy={tam / 2}
          r={r}
          fill="none"
          stroke={valor > 0.75 ? 'var(--color-madera)' : 'currentColor'}
          strokeWidth={grosor}
          strokeLinecap="round"
          initial={{ pathLength: quieto ? valor : 0 }}
          animate={{ pathLength: Math.max(valor, 0.001) }}
          transition={{ duration: 0.9, ease: EASE }}
        />
      </svg>
      {children}
    </span>
  )
}

/* ---------------- tira de la semana ---------------- */

export function TiraSemana({ fecha, onDia, ids }: { fecha: string; onDia: (f: string) => void; ids: string[] }) {
  const hoy = isoLocal(new Date())
  const lunes = lunesDe(fecha)
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
  const mes = MESES[Number(dias[3].slice(5, 7)) - 1]
  const mover = (n: number) => onDia(sumarDias(fecha, n * 7))

  return (
    <section className="rounded-2xl border border-linea bg-papel p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="text-[13px] text-gris">
          Semana del {Number(lunes.slice(8))} · <span className="capitalize text-tinta">{mes}</span>
        </p>
        <div className="flex gap-1">
          <button className="grid h-9 w-9 place-items-center rounded-full text-gris hover:bg-hueso hover:text-tinta" onClick={() => mover(-1)} aria-label="Semana anterior"><CaretLeft size={15} weight="bold" /></button>
          <button className="grid h-9 w-9 place-items-center rounded-full text-gris hover:bg-hueso hover:text-tinta" onClick={() => mover(1)} aria-label="Semana siguiente"><CaretRight size={15} weight="bold" /></button>
        </div>
      </div>
      <motion.div
        key={lunes}
        className="grid touch-pan-y grid-cols-7 gap-1 sm:gap-2"
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.18}
        onDragEnd={(_, i) => {
          if (i.offset.x < -50) mover(1)
          else if (i.offset.x > 50) mover(-1)
        }}
      >
        {dias.map((d) => {
          const sel = d === fecha
          const pasado = d < hoy
          const cerrado = !horarios[diaDe(d)]
          const o = cerrado ? null : ocupacionGrupo(ids, d)
          return (
            <button
              key={d}
              onClick={() => onDia(d)}
              aria-pressed={sel}
              aria-label={`${CORTO[diaDe(d)]} ${Number(d.slice(8))}${o === null ? ', sin agenda' : `, ${Math.round(o * 100)}% ocupado`}`}
              className={`relative flex flex-col items-center gap-1.5 rounded-xl py-2.5 transition-colors ${sel ? 'text-papel' : pasado ? 'text-[#b7afa2]' : 'text-tinta hover:bg-hueso'}`}
            >
              {sel && <motion.span layoutId="dia-sel" className="absolute inset-0 rounded-xl bg-verde" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
              <span className={`relative text-[11px] uppercase tracking-[0.08em] ${sel ? 'text-papel/70' : 'text-gris'}`}>
                <span className="sm:hidden">{LETRA[diaDe(d)]}</span>
                <span className="hidden sm:inline">{CORTO[diaDe(d)]}</span>
              </span>
              <span className="relative font-serif text-[22px] leading-none tabular-nums sm:text-[26px]">{Number(d.slice(8))}</span>
              <span className={`relative ${sel ? 'text-[#cbb27f]' : 'text-verde'}`}>
                {o === null ? (
                  <span className="grid h-[18px] place-items-center text-[11px] opacity-50">{cerrado ? 'cerr.' : '—'}</span>
                ) : (
                  <Anillo valor={pasado ? 0 : o} tam={18} grosor={2.5} />
                )}
              </span>
              {d === hoy && !sel && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-dorado" />}
            </button>
          )
        })}
      </motion.div>
    </section>
  )
}

/* ---------------- tarjetas del equipo ---------------- */

/** Primer hueco de al menos 30 minutos desde ahora (o desde que abre). */
function proximoLibre(turnos: Turno[], desde: number, cierra: number) {
  const orden = turnos.map((t) => [aMin(t.hora), aMin(t.hora) + duracionDe(t)] as const).sort((a, b) => a[0] - b[0])
  let cursor = desde
  for (const [ini, fin] of orden) {
    if (fin <= cursor) continue
    if (ini - cursor >= 30) return cursor
    cursor = Math.max(cursor, fin)
  }
  return cierra - cursor >= 30 ? cursor : null
}

export function EquipoDelDia({
  fecha, profesionales, turnos, filtro, onFiltro, onDia,
}: {
  fecha: string
  profesionales: Profesional[]
  turnos: Turno[]
  filtro: string | null
  onFiltro: (id: string | null) => void
  onDia: (f: string) => void
}) {
  const h = horarios[diaDe(fecha)]
  const hoy = isoLocal(new Date())
  const ahora = new Date().getHours() * 60 + new Date().getMinutes()
  const lunes = lunesDe(fecha)
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
  const solo = profesionales.length === 1
  // la tarjeta "Todo el equipo" cuenta como una más
  const total = profesionales.length + 1
  const cols = total >= 6 ? 'lg:grid-cols-6' : total === 5 ? 'lg:grid-cols-5' : total === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
  const trabajanHoy = profesionales.filter((p) => !!h && p.dias.includes(diaDe(fecha)))
  const ocGrupo = ocupacionGrupo(profesionales.map((p) => p.id), fecha) ?? 0
  const abreG = h ? aMin(h.abre) : 0
  const cierraG = h ? aMin(h.cierra) : 1
  // minutos del día con al menos una profesional libre: cuándo hay lugar en el estudio
  const libreEstudio = h
    ? (() => {
        const desde = fecha === hoy ? Math.max(abreG, Math.ceil(ahora / 30) * 30) : abreG
        const horas = trabajanHoy.map((p) => proximoLibre(turnos.filter((t) => t.profesionalId === p.id), desde, cierraG)).filter((x): x is number => x !== null)
        return horas.length ? Math.min(...horas) : null
      })()
    : null
  const terminado = fecha < hoy || (fecha === hoy && ahora >= cierraG - 30)

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-[26px] leading-none">{solo ? 'Tu día' : 'El equipo'}</h2>
        {!solo && <p className="hidden text-[13px] text-gris sm:block">Tocá una tarjeta para ver solo su agenda</p>}
      </div>
      <div className={`grid gap-3 ${solo ? 'grid-cols-1 sm:max-w-md' : `grid-cols-2 sm:grid-cols-3 ${cols}`}`}>
        {!solo && (
          <motion.button
            type="button"
            onClick={() => onFiltro(null)}
            aria-pressed={!filtro}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className={`relative min-w-0 overflow-hidden rounded-2xl border p-3.5 text-left transition-[border-color,background-color,box-shadow] sm:p-4 ${
              !filtro ? 'border-verde bg-verde text-papel shadow-[0_14px_30px_-18px_rgba(35,41,31,0.7)]' : 'border-linea bg-papel hover:shadow-[0_10px_30px_-18px_rgba(35,41,31,0.3)]'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={`relative grid h-[50px] w-[50px] shrink-0 place-items-center ${!filtro ? 'text-[#cbb27f]' : 'text-verde'}`}>
                <Anillo valor={ocGrupo} tam={50} grosor={3}>
                  <span className="relative block h-[38px] w-[38px]">
                    {profesionales.slice(0, 3).map((p, k) => (
                      <img
                        key={p.id}
                        src={p.foto}
                        alt=""
                        className={`absolute h-[22px] w-[22px] rounded-full border-2 object-cover ${!filtro ? 'border-verde' : 'border-papel'}`}
                        style={[{ left: 0, top: 2 }, { right: 0, top: 2 }, { left: 8, bottom: 0 }][k]}
                      />
                    ))}
                  </span>
                </Anillo>
              </span>
              <span className="min-w-0">
                <span className="block font-medium leading-tight">Todo el equipo</span>
                <span className={`block truncate text-[12px] ${!filtro ? 'text-papel/70' : 'text-gris'}`}>
                  {h ? `${turnos.length} ${turnos.length === 1 ? 'turno' : 'turnos'} · ${Math.round(ocGrupo * 100)}%` : 'Cerrado'}
                </span>
              </span>
            </div>

            {/* todas las cintas apiladas: se ve de un vistazo cuándo está lleno el estudio */}
            <div className="mt-3.5 grid gap-[3px]">
              {trabajanHoy.slice(0, 5).map((p) => (
                <div key={p.id} className={`relative h-[5px] overflow-hidden rounded-full ${!filtro ? 'bg-papel/15' : 'bg-hueso'}`}>
                  {turnos.filter((t) => t.profesionalId === p.id).map((t) => (
                    <span
                      key={t.id}
                      className="absolute inset-y-0 rounded-full"
                      style={{ left: `${((aMin(t.hora) - abreG) / (cierraG - abreG)) * 100}%`, width: `${(duracionDe(t) / (cierraG - abreG)) * 100}%`, background: !filtro ? '#cbb27f' : tonoTurno(t).acento }}
                    />
                  ))}
                </div>
              ))}
              {!trabajanHoy.length && <div className={`h-2.5 rounded-full ${!filtro ? 'bg-papel/15' : 'bg-hueso'}`} />}
            </div>
            {h && (
              <div className={`mt-1 flex justify-between text-[10px] tabular-nums ${!filtro ? 'text-papel/50' : 'text-[#a39b8e]'}`}>
                <span>{h.abre}</span>
                <span>{h.cierra}</span>
              </div>
            )}

            <p className="mt-2 truncate text-[13px]">
              {!h ? (
                <span className="opacity-70">El estudio cierra</span>
              ) : terminado ? (
                <span className="opacity-70">Jornada terminada</span>
              ) : libreEstudio === null ? (
                <span className={!filtro ? 'text-[#cbb27f]' : 'text-madera'}>Estudio completo</span>
              ) : (
                <span className={!filtro ? 'text-papel' : 'text-salvia-tx'}>Lugar desde las {aHora(libreEstudio)}</span>
              )}
            </p>

            <div className={`mt-3 grid grid-cols-7 gap-1 border-t pt-3 ${!filtro ? 'border-papel/15' : 'border-linea'}`}>
              {semana.map((d) => {
                const od = ocupacionGrupo(profesionales.map((p) => p.id), d)
                const esEste = d === fecha
                return (
                  <span
                    key={d}
                    role="link"
                    tabIndex={-1}
                    title={`${CORTO[diaDe(d)]} ${Number(d.slice(8))}${od === null ? ': cerrado' : `: ${Math.round(od * 100)}%`}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDia(d)
                    }}
                    className="flex cursor-pointer flex-col items-center gap-1"
                  >
                    <span className={`text-[10px] ${esEste ? 'font-semibold' : 'opacity-60'}`}>{LETRA[diaDe(d)]}</span>
                    {od === null ? (
                      <span className="h-3 w-3 rounded-full border border-dashed border-current opacity-40" />
                    ) : (
                      <span
                        className={`h-3 w-3 rounded-full ${esEste ? `ring-2 ring-dorado ring-offset-1 ${!filtro ? 'ring-offset-verde' : 'ring-offset-papel'}` : ''}`}
                        style={{ background: !filtro ? '#cbb27f' : od > 0.75 ? 'var(--color-madera)' : 'var(--color-verde)', opacity: d < hoy ? 0.25 : 0.25 + od * 0.75 }}
                      />
                    )}
                  </span>
                )
              })}
            </div>
          </motion.button>
        )}
        {profesionales.map((p, i) => {
          const trabaja = p.dias.includes(diaDe(fecha)) && !!h
          const suyos = turnos.filter((t) => t.profesionalId === p.id)
          const o = ocupacion(p.id, fecha) ?? 0
          const sel = filtro === p.id
          const abre = h ? aMin(h.abre) : 0
          const cierra = h ? aMin(h.cierra) : 1
          const libre = trabaja ? proximoLibre(suyos, fecha === hoy ? Math.max(abre, Math.ceil(ahora / 30) * 30) : abre, cierra) : null
          const pasado = fecha < hoy || (fecha === hoy && ahora >= cierra - 30)
          return (
            <motion.button
              key={p.id}
              type="button"
              onClick={() => !solo && onFiltro(sel ? null : p.id)}
              aria-pressed={solo ? undefined : sel}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (i + 1) * 0.05, duration: 0.5, ease: EASE }}
              className={`group relative min-w-0 overflow-hidden rounded-2xl border p-3.5 text-left transition-[border-color,background-color,box-shadow] sm:p-4 ${
                sel ? 'border-verde bg-salvia/60 shadow-[0_14px_30px_-20px_rgba(35,41,31,0.5)]' : 'border-linea bg-papel hover:shadow-[0_10px_30px_-18px_rgba(35,41,31,0.3)]'
              } ${trabaja ? '' : 'opacity-60'} ${solo ? 'cursor-default' : ''}`}
            >
              <div className="flex items-center gap-3">
                <span className="text-verde">
                  <Anillo valor={trabaja ? o : 0} tam={50} grosor={3}>
                    <img src={p.foto} alt="" className="h-[38px] w-[38px] rounded-full object-cover" />
                  </Anillo>
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.nombre}</span>
                  <span className="block truncate text-[12px] text-gris">
                    {trabaja ? `${suyos.length} ${suyos.length === 1 ? 'turno' : 'turnos'} · ${Math.round(o * 100)}%` : 'No trabaja'}
                  </span>
                </span>
              </div>

              {/* la jornada como una cinta: cada turno es un tramo de color */}
              <div className="relative mt-3.5 h-2.5 overflow-hidden rounded-full bg-hueso">
                {trabaja &&
                  suyos.map((t) => {
                    const ini = aMin(t.hora)
                    const tono = tonoTurno(t)
                    return (
                      <motion.span
                        key={t.id}
                        className="absolute inset-y-0 origin-left rounded-full"
                        style={{ left: `${((ini - abre) / (cierra - abre)) * 100}%`, width: `${(duracionDe(t) / (cierra - abre)) * 100}%`, background: tono.acento }}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ delay: 0.2 + i * 0.05, duration: 0.6, ease: EASE }}
                      />
                    )
                  })}
                {trabaja && fecha === hoy && ahora > abre && ahora < cierra && (
                  <span className="absolute inset-y-0 w-0.5 bg-rojo" style={{ left: `${((ahora - abre) / (cierra - abre)) * 100}%` }} />
                )}
              </div>
              {h && (
                <div className="mt-1 flex justify-between text-[10px] tabular-nums text-[#a39b8e]">
                  <span>{h.abre}</span>
                  <span>{h.cierra}</span>
                </div>
              )}

              <p className="mt-2 truncate text-[13px]">
                {!trabaja ? (
                  <span className="text-gris">Día libre</span>
                ) : pasado ? (
                  <span className="text-gris">Jornada terminada</span>
                ) : libre === null ? (
                  <span className="text-madera">Agenda completa</span>
                ) : (
                  <span className="text-salvia-tx">Libre desde las {aHora(libre)}</span>
                )}
              </p>

              {/* su semana: un punto por día, más lleno cuanto más ocupado */}
              <div className="mt-3 grid grid-cols-7 gap-1 border-t border-linea pt-3">
                {semana.map((d) => {
                  const od = ocupacion(p.id, d)
                  const esEste = d === fecha
                  return (
                    <span
                      key={d}
                      role="link"
                      tabIndex={-1}
                      title={`${CORTO[diaDe(d)]} ${Number(d.slice(8))}${od === null ? ': no trabaja' : `: ${Math.round(od * 100)}%`}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        onDia(d)
                      }}
                      className="flex cursor-pointer flex-col items-center gap-1"
                    >
                      <span className={`text-[10px] ${esEste ? 'font-semibold text-tinta' : 'text-[#a39b8e]'}`}>{LETRA[diaDe(d)]}</span>
                      {od === null ? (
                        <span className="h-3 w-3 rounded-full border border-dashed border-[#cfc6b8]" />
                      ) : (
                        <span
                          className={`h-3 w-3 rounded-full ${esEste ? 'ring-2 ring-dorado ring-offset-1 ring-offset-papel' : ''}`}
                          style={{ background: od > 0.75 ? 'var(--color-madera)' : 'var(--color-verde)', opacity: d < hoy ? 0.25 : 0.25 + od * 0.75 }}
                        />
                      )}
                    </span>
                  )
                })}
              </div>
            </motion.button>
          )
        })}
      </div>
    </section>
  )
}


import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Clock, Moon, Sun, SunHorizon } from '@phosphor-icons/react'
import { categorias, duracionTxt, precio, tonoDe, type Profesional } from '../data'
import { desdeIso, fechaLarga, horariosLibres, isoLocal, sumarDias, useAgenda, type SesionPanel } from '../agenda'
import { Panel } from './Admin'

/* Turno cargado a mano por el estudio: alguien que llamó, escribió por Instagram o llegó al local.
   La dueña y recepción lo cargan para cualquier profesional; una profesional, solo en su agenda. */

const EASE = [0.16, 1, 0.3, 1] as const

export function NuevoTurno({ sesion, fechaInicial, onCerrar, onListo }: { sesion: SesionPanel; fechaInicial: string; onCerrar: () => void; onListo: (fecha: string) => void }) {
  const { activos, servicios, agregar } = useAgenda()
  const soloYo = sesion.rol === 'profesional'
  const equipo = soloYo ? activos.filter((p) => p.id === sesion.profId) : activos
  const [profId, setProfId] = useState<string | null>(soloYo ? sesion.profId ?? null : equipo.length === 1 ? equipo[0].id : null)
  const prof = equipo.find((p) => p.id === profId) ?? null
  const posibles = useMemo(() => servicios.filter((s) => s.activo && (!prof || prof.categorias.includes(s.categoria))), [servicios, prof])
  const [servId, setServId] = useState<string | null>(null)
  const servicio = posibles.find((s) => s.id === servId) ?? null
  const hoy = isoLocal(new Date())
  const [fecha, setFecha] = useState(fechaInicial < hoy ? hoy : fechaInicial)
  const [hora, setHora] = useState<string | null>(null)
  const [nombre, setNombre] = useState('')
  const [tel, setTel] = useState('')
  const [notas, setNotas] = useState('')
  const [tocado, setTocado] = useState(false)

  // para cargar a mano se aceptan horarios desde ahora mismo (la web pide una hora de margen)
  const libres = servicio && prof ? horariosLibres(fecha, servicio, prof.id, new Date(Date.now() - 60 * 60000)) : []
  const dias = Array.from({ length: 14 }, (_, i) => sumarDias(hoy, i))
  const errNombre = nombre.trim().length < 2 ? 'Escribí el nombre de la clienta.' : null
  const dig = tel.replace(/\D/g, '')
  const errTel = dig && (dig.length < 8 || dig.length > 13) ? 'Revisá el número: entre 8 y 13 dígitos.' : null
  const listo = !!(prof && servicio && hora && !errNombre && !errTel)

  const guardar = () => {
    setTocado(true)
    if (!listo || !prof || !servicio || !hora) return
    agregar({ servicioId: servicio.id, profesionalId: prof.id, fecha, hora, nombre: nombre.trim(), telefono: tel.trim(), email: '', notas: notas.trim(), origen: 'estudio' })
    try { navigator.vibrate?.(20) } catch { /* sin vibración */ }
    onListo(fecha)
  }

  const franjas: [string, string[], typeof Sun][] = [
    ['Mañana', libres.filter((h) => h < '13:00'), Sun],
    ['Tarde', libres.filter((h) => h >= '13:00' && h < '18:00'), SunHorizon],
    ['Última hora', libres.filter((h) => h >= '18:00'), Moon],
  ]

  return (
    <Panel titulo="Nuevo turno" onCerrar={onCerrar}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-7">
        {/* 1. con quién */}
        {!soloYo && (
          <Bloque n={1} titulo="Con quién">
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
              {equipo.map((p) => (
                <Persona key={p.id} p={p} on={profId === p.id} onClick={() => { setProfId(p.id); setHora(null); if (servicio && !p.categorias.includes(servicio.categoria)) setServId(null) }} />
              ))}
            </div>
          </Bloque>
        )}

        {/* 2. qué servicio */}
        <Bloque n={soloYo ? 1 : 2} titulo="Qué servicio">
          {!prof ? (
            <p className="text-[14px] text-gris">Primero elegí con quién.</p>
          ) : (
            <div className="grid gap-3">
              {categorias.filter((c) => posibles.some((s) => s.categoria === c.id)).map((c) => {
                const t = tonoDe(c.id)
                return (
                  <div key={c.id}>
                    <p className="mb-1.5 text-[12px] font-medium uppercase tracking-[0.1em]" style={{ color: t.tinta }}>{c.nombre}</p>
                    <div className="flex flex-wrap gap-2">
                      {posibles.filter((s) => s.categoria === c.id).map((s) => {
                        const on = servId === s.id
                        return (
                          <button
                            key={s.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => { setServId(s.id); setHora(null) }}
                            className="min-h-[44px] rounded-xl border px-3 py-2 text-left text-[14px] transition-colors"
                            style={{ borderColor: on ? t.acento : '#e4ddd1', backgroundColor: on ? t.fondo : '#fbf8f3', color: on ? t.tinta : undefined }}
                          >
                            <span className="block font-medium leading-tight">{s.nombre}</span>
                            <span className="mt-0.5 flex items-center gap-1 text-[12px] opacity-75"><Clock size={11} weight="bold" /> {duracionTxt(s.duracion)} · {precio(s.precio)}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Bloque>

        {/* 3. cuándo */}
        <Bloque n={soloYo ? 2 : 3} titulo="Cuándo">
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:-mx-6 sm:px-6">
            {dias.map((d) => {
              const on = fecha === d
              const date = desdeIso(d)
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  aria-label={fechaLarga(d)}
                  onClick={() => { setFecha(d); setHora(null) }}
                  className={`relative flex w-[54px] shrink-0 flex-col items-center rounded-xl border py-2 ${on ? 'border-verde text-papel' : 'border-linea bg-papel'}`}
                >
                  {on && <motion.span layoutId="nt-dia" className="absolute inset-0 rounded-xl bg-verde" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                  <span className="relative text-[10px] uppercase tracking-wider opacity-80">{d === hoy ? 'hoy' : new Intl.DateTimeFormat('es-AR', { weekday: 'short' }).format(date).replace('.', '')}</span>
                  <span className="relative font-serif text-[22px] leading-tight">{date.getDate()}</span>
                </button>
              )
            })}
          </div>
          {!prof || !servicio ? (
            <p className="mt-3 text-[14px] text-gris">Elegí profesional y servicio para ver los horarios libres.</p>
          ) : libres.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-linea p-4 text-center text-[14px] text-gris">
              {prof.nombre} no tiene lugar este día para {servicio.nombre.toLowerCase()}. Probá otro día.
            </p>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div key={fecha + servicio.id + prof.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                {franjas.map(([t, hs, Icono]) =>
                  hs.length ? (
                    <div key={t} className="mt-4">
                      <p className="mb-2 flex items-center gap-1.5 text-[13px] text-gris"><Icono size={15} weight="duotone" /> {t}</p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {hs.map((h) => (
                          <button
                            key={h}
                            type="button"
                            aria-pressed={hora === h}
                            onClick={() => setHora(h)}
                            className={`relative min-h-[44px] rounded-lg border text-[14px] tabular-nums ${hora === h ? 'border-verde text-papel' : 'border-linea bg-papel'}`}
                          >
                            {hora === h && <motion.span layoutId="nt-hora" className="absolute inset-0 rounded-lg bg-verde" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                            <span className="relative">{h}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null,
                )}
              </motion.div>
            </AnimatePresence>
          )}
          {tocado && !hora && <p className="mt-2 text-[13px] text-rojo">Elegí un horario.</p>}
        </Bloque>

        {/* 4. la clienta */}
        <Bloque n={soloYo ? 3 : 4} titulo="La clienta">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <label htmlFor="nt-nombre" className="text-[14px]">Nombre</label>
              <input id="nt-nombre" className="campo" autoComplete="off" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Agustina Ferreyra" aria-invalid={tocado && !!errNombre} />
              {tocado && errNombre && <p className="text-[13px] text-rojo">{errNombre}</p>}
            </div>
            <div className="grid gap-2">
              <label htmlFor="nt-tel" className="text-[14px]">WhatsApp <span className="text-gris">(opcional)</span></label>
              <input id="nt-tel" className="campo" type="tel" inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="11 5870-1143" aria-invalid={!!errTel} />
              {errTel ? <p className="text-[13px] text-rojo">{errTel}</p> : <p className="text-[13px] text-gris">Para escribirle desde la agenda si hace falta.</p>}
            </div>
            <div className="grid gap-2">
              <label htmlFor="nt-notas" className="text-[14px]">Nota <span className="text-gris">(opcional)</span></label>
              <input id="nt-notas" className="campo" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ej.: reservó por Instagram, quiere diseño francés" />
            </div>
          </div>
        </Bloque>

        <div className="sticky bottom-0 -mx-5 border-t border-linea bg-papel px-5 pb-2 pt-4 sm:-mx-6 sm:px-6">
          <AnimatePresence initial={false}>
            {prof && servicio && hora && (
              <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ ease: EASE }} className="mb-3 overflow-hidden text-[14px] text-gris">
                {servicio.nombre} con <span className="text-tinta">{prof.nombre}</span> · {fecha === hoy ? 'hoy' : fechaLarga(fecha)} a las <span className="text-tinta">{hora} h</span>
              </motion.p>
            )}
          </AnimatePresence>
          <button type="button" onClick={guardar} className="btn-primario w-full">
            <Check size={16} weight="bold" /> Agendar turno
          </button>
        </div>
      </div>
    </Panel>
  )
}

function Bloque({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <p className="mb-3 flex items-center gap-2 text-[15px] font-medium">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-verde text-[12px] text-papel">{n}</span>
        {titulo}
      </p>
      {children}
    </section>
  )
}

function Persona({ p, on, onClick }: { p: Profesional; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="flex w-[76px] shrink-0 flex-col items-center gap-1.5">
      <span className={`relative rounded-full p-[3px] transition-colors ${on ? 'bg-verde' : 'bg-transparent'}`}>
        <img src={p.foto} alt="" className="h-14 w-14 rounded-full border-2 border-papel object-cover" />
        {on && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-verde text-papel">
            <Check size={11} weight="bold" />
          </motion.span>
        )}
      </span>
      <span className={`truncate text-[13px] ${on ? 'font-medium' : 'text-gris'}`}>{p.nombre}</span>
    </button>
  )
}


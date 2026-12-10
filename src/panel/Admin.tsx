import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import {
  CalendarBlank, CashRegister, Check, Copy, SignOut, CaretLeft, CaretRight, Camera, Phone, Plus, Sparkle, UsersThree, X,
} from '@phosphor-icons/react'
import { categorias, COMISION_POR_DEFECTO, duracionTxt, img, fotoDeCategoria, horarios, precio, servicios, type CategoriaId, type Profesional } from '../data'
import { type SesionPanel, emailEnUso, hashClave, aHora, aMin, duracionDe, fechaLarga, isoLocal, nuevoId, ocupacion, sumarDias, useAgenda, type Turno } from '../agenda'
import { Isotipo } from '../components/Marca'
import { Contador } from '../components/Vida'
import { Caja } from './Caja'
import { Servicios } from './Servicios'
import { NuevoTurno } from './NuevoTurno'

/* Panel del estudio: agenda del día por profesional, disponibilidad semanal y ABM del equipo.
   En producción va detrás de Supabase Auth (ver docs/stack-recomendado.md). */

type Vista = 'agenda' | 'caja' | 'equipo' | 'servicios'
const EASE = [0.16, 1, 0.3, 1] as const
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export type Sesion = SesionPanel

export function Admin({ sesion, onSalir }: { sesion: Sesion; onSalir: () => void }) {
  const [vista, setVista] = useState<Vista>('agenda')
  const esDuena = sesion.rol === 'duena'
  // recepción: agenda de todo el equipo y caja; la dueña ve todo; una profesional, solo su agenda
  const puede = (id: Vista) => esDuena || id === 'agenda' || (sesion.rol === 'recepcion' && id === 'caja')
  const secciones = (
    [['agenda', sesion.rol === 'profesional' ? 'Mi agenda' : 'Agenda', CalendarBlank], ['caja', 'Caja', CashRegister], ['servicios', 'Servicios', Sparkle], ['equipo', 'Equipo', UsersThree]] as const
  ).filter(([id]) => puede(id))
  const ir = (v: Vista) => {
    setVista(v)
    window.scrollTo({ top: 0 })
  }
  return (
    <div className="min-h-[100dvh] bg-hueso">
      <header className="sticky top-0 z-30 border-b border-linea bg-papel/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 md:px-8">
          <div className="flex items-center gap-3">
            <Isotipo className="h-8 w-8 text-verde" />
            <div className="leading-tight">
              <p className="font-serif text-[18px] tracking-[0.16em]">KÜYEN</p>
              <p className="text-[11px] text-gris">Panel del estudio</p>
            </div>
          </div>
          <nav className="hidden rounded-lg border border-linea bg-hueso p-1 sm:flex" aria-label="Secciones del panel">
            {secciones.map(([id, label, Icono]) => (
              <button
                key={id}
                onClick={() => ir(id)}
                aria-current={vista === id ? 'page' : undefined}
                className={`relative flex min-h-[38px] items-center gap-2 rounded-md px-3 text-[14px] lg:px-4 ${vista === id ? 'text-papel' : 'text-gris hover:text-tinta'}`}
              >
                {vista === id && <motion.span layoutId="vista-admin" className="absolute inset-0 rounded-md bg-verde" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                <Icono size={16} weight="bold" className="relative" />
                <span className="relative">{label}</span>
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-[14px] font-medium">{sesion.nombre}</p>
              <p className="text-[12px] text-gris">{esDuena ? (sesion.profId ? 'Dueña' : 'Cuenta del estudio') : sesion.rol === 'recepcion' ? 'Recepción y caja' : 'Profesional'}</p>
            </div>
            <button onClick={onSalir} className="flex min-h-[40px] items-center gap-1.5 rounded-md px-2 text-[14px] text-gris hover:text-tinta" aria-label="Cerrar sesión">
              <SignOut size={18} weight="bold" /> <span className="hidden md:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>
      <main className={`mx-auto max-w-[1400px] px-4 pt-5 md:px-8 md:pt-8 ${secciones.length > 1 ? 'pb-28 sm:pb-20' : 'pb-20'}`}>
        <AnimatePresence mode="wait">
          <motion.div key={vista} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}>
            {vista === 'agenda' || !puede(vista) ? <Agenda sesion={sesion} /> : vista === 'caja' ? <Caja quien={sesion.nombre} /> : vista === 'servicios' ? <Servicios /> : <Equipo />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Celular: pestañas abajo, al alcance del pulgar */}
      {secciones.length > 1 && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-papel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden" aria-label="Secciones del panel">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${secciones.length}, minmax(0, 1fr))` }}>
            {secciones.map(([id, label, Icono]) => (
              <button
                key={id}
                onClick={() => ir(id)}
                aria-current={vista === id ? 'page' : undefined}
                className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] ${vista === id ? 'text-verde' : 'text-gris'}`}
              >
                {vista === id && <motion.span layoutId="vista-movil" className="absolute top-0 h-[3px] w-10 rounded-b-full bg-verde" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <Icono size={22} weight={vista === id ? 'fill' : 'regular'} />
                {label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}

/* ======================= AGENDA ======================= */
const ALTO_30 = 44 // px por cada media hora

function Agenda({ sesion }: { sesion: Sesion }) {
  const { turnos, activos: todas, cancelar } = useAgenda()
  // dueña y recepción ven a todo el equipo; una profesional solo su propia agenda
  const esDuena = sesion.rol !== 'profesional'
  const activos = esDuena ? todas : todas.filter((p) => p.id === sesion.profId)
  const hoy = isoLocal(new Date())
  const [fecha, setFecha] = useState(hoy)
  const [abierto, setAbierto] = useState<Turno | null>(null)
  const [filtro, setFiltro] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const celular = useCelular()

  const h = horarios[desdeDia(fecha)]
  const delDia = turnos.filter((t) => t.fecha === fecha && t.estado === 'confirmado' && (esDuena || t.profesionalId === sesion.profId))
  const trabajan = activos.filter((p) => p.dias.includes(desdeDia(fecha)))
  const columnas = filtro ? trabajan.filter((p) => p.id === filtro) : trabajan
  const facturacion = delDia.reduce((acc, t) => acc + (servicios.find((s) => s.id === t.servicioId)?.precio ?? 0), 0)
  const ahoraMin = new Date().getHours() * 60 + new Date().getMinutes()
  const proximo = fecha === hoy ? delDia.filter((t) => aMin(t.hora) >= ahoraMin).sort((a, b) => a.hora.localeCompare(b.hora))[0] : null

  return (
    <div className="grid gap-6">
      {/* Cabecera de fecha */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-madera">{fecha === hoy ? 'Hoy' : fecha === sumarDias(hoy, 1) ? 'Mañana' : 'Agenda'}</p>
          <h1 className="font-serif text-[36px] leading-tight md:text-[44px]">{fechaLarga(fecha)}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-borde w-11 px-0" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior"><CaretLeft size={16} weight="bold" /></button>
          <button className="btn-borde" onClick={() => setFecha(hoy)} disabled={fecha === hoy}>Hoy</button>
          <button className="btn-borde w-11 px-0" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente"><CaretRight size={16} weight="bold" /></button>
          <button className="btn-primario hidden sm:inline-flex" onClick={() => setCargando(true)}><Plus size={16} weight="bold" /> Nuevo turno</button>
        </div>
      </div>

      {/* celular: botón flotante para cargar un turno, arriba de las pestañas */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.3, type: 'spring', stiffness: 300, damping: 20 }}
        onClick={() => setCargando(true)}
        className="fixed bottom-[84px] right-4 z-30 flex h-14 items-center gap-2 rounded-full bg-verde pl-4 pr-5 text-papel shadow-[0_14px_30px_-12px_rgba(35,41,31,0.6)] sm:hidden"
        aria-label="Nuevo turno"
      >
        <Plus size={20} weight="bold" /> Turno
      </motion.button>

      <AnimatePresence>
        {aviso && (
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className="fixed bottom-[150px] left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-tinta px-4 py-2.5 text-[14px] text-papel shadow-lg sm:bottom-8"
          >
            <Check size={15} weight="bold" className="text-[#cbb27f]" /> {aviso}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Resumen */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Dato titulo="Turnos del día" valor={String(delDia.length)} />
        {esDuena ? (
          <>
            <Dato titulo="Profesionales trabajando" valor={`${trabajan.length} de ${activos.length}`} />
            <Dato titulo="Facturación estimada" valor={precio(facturacion)} />
          </>
        ) : (
          <>
            <Dato titulo="Horas reservadas" valor={duracionTxt(delDia.reduce((a, t) => a + duracionDe(t), 0))} />
            <Dato titulo="Trabajás este día" valor={trabajan.length ? 'Sí' : 'No'} />
          </>
        )}
        <Dato titulo="Próximo turno" valor={proximo ? `${proximo.hora} h` : '—'} detalle={proximo ? proximo.nombre : fecha === hoy ? 'No quedan turnos hoy' : 'Solo se muestra para hoy'} />
      </div>

      {!celular && <Semana desde={fecha} onDia={setFecha} soloId={esDuena ? null : sesion.profId ?? null} />}

      {/* Filtro por profesional */}
      {trabajan.length > 1 && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          <Chip activo={!filtro} onClick={() => setFiltro(null)}>Todo el equipo</Chip>
          {trabajan.map((p) => (
            <Chip key={p.id} activo={filtro === p.id} onClick={() => setFiltro(filtro === p.id ? null : p.id)}>
              <img src={p.foto} alt="" className="h-5 w-5 rounded-full object-cover" /> {p.nombre}
            </Chip>
          ))}
        </div>
      )}

      {/* Grilla del día */}
      {!h ? (
        <Vacio texto="El estudio está cerrado este día." />
      ) : columnas.length === 0 ? (
        <Vacio texto="Nadie del equipo trabaja este día. Podés cambiar los días de cada profesional en Equipo." />
      ) : (
        celular ? (
          <ListaDia turnos={delDia.filter((t) => !filtro || t.profesionalId === filtro)} hoy={fecha === hoy} onAbrir={setAbierto} />
        ) : (
          <GrillaDia fecha={fecha} abre={aMin(h.abre)} cierra={aMin(h.cierra)} columnas={columnas} turnos={delDia} onAbrir={setAbierto} />
        )
      )}

      {/* en celular, primero los turnos del día y después la semana */}
      {celular && <Semana desde={fecha} onDia={setFecha} soloId={esDuena ? null : sesion.profId ?? null} />}

      <AnimatePresence>
        {cargando && (
          <NuevoTurno
            sesion={sesion}
            fechaInicial={fecha}
            onCerrar={() => setCargando(false)}
            onListo={(f) => {
              setCargando(false)
              setFecha(f)
              setAviso('Turno agendado')
              setTimeout(() => setAviso(null), 2400)
            }}
          />
        )}
        {abierto && (
          <DetalleTurno
            turno={abierto}
            onCerrar={() => setAbierto(null)}
            onCancelar={() => {
              cancelar(abierto.id)
              setAbierto(null)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/** Celular: la agenda del día como lista por hora, más fácil de leer con el pulgar que una grilla. */
function ListaDia({ turnos, hoy, onAbrir }: { turnos: Turno[]; hoy: boolean; onAbrir: (t: Turno) => void }) {
  const { personal } = useAgenda()
  const ahora = new Date().getHours() * 60 + new Date().getMinutes()
  const orden = [...turnos].sort((a, b) => a.hora.localeCompare(b.hora))
  if (!orden.length) return <Vacio texto="No hay turnos este día." />
  return (
    <ul className="grid gap-2">
      {orden.map((t, i) => {
        const s = servicios.find((x) => x.id === t.servicioId)
        const p = personal.find((x) => x.id === t.profesionalId)
        const fin = aMin(t.hora) + duracionDe(t)
        const pasado = hoy && fin <= ahora
        const enCurso = hoy && aMin(t.hora) <= ahora && ahora < fin
        return (
          <motion.li key={t.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }}>
            <button
              onClick={() => onAbrir(t)}
              className={`grid w-full grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-papel px-3 py-3 text-left active:scale-[0.99] ${enCurso ? 'border-verde' : 'border-linea'} ${pasado ? 'opacity-60' : ''}`}
            >
              <span className="leading-tight">
                <span className="block font-serif text-[22px] tabular-nums">{t.hora}</span>
                <span className="block text-[11px] text-gris">{aHora(fin)}</span>
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{t.nombre}</span>
                <span className="block truncate text-[13px] text-gris">{s?.nombre ?? 'Servicio'}</span>
                {enCurso && <span className="mt-1 inline-block rounded-full bg-salvia px-2 py-0.5 text-[11px] text-salvia-tx">En curso</span>}
                {t.cobro && <span className="mt-1 inline-block rounded-full bg-hueso px-2 py-0.5 text-[11px] text-gris">Cobrado</span>}
              </span>
              {p && <img src={p.foto} alt={p.nombre} title={p.nombre} className="h-9 w-9 rounded-full object-cover" />}
            </button>
          </motion.li>
        )
      })}
    </ul>
  )
}

const desdeDia = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).getDay()
}

export function Dato({ titulo, valor, detalle }: { titulo: string; valor: string; detalle?: string }) {
  return (
    <motion.div
      className="rounded-xl border border-linea bg-papel p-4 transition-shadow hover:shadow-[0_10px_30px_-18px_rgba(35,41,31,0.3)]"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      <p className="text-[13px] text-gris">{titulo}</p>
      <p className="mt-1 font-serif text-[30px] leading-none"><Contador valor={valor} /></p>
      {detalle && <p className="mt-1.5 truncate text-[13px] text-gris">{detalle}</p>}
    </motion.div>
  )
}

export function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={`flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border px-4 text-[14px] transition-colors ${activo ? 'border-verde bg-verde text-papel' : 'border-linea bg-papel text-gris hover:text-tinta'}`}
    >
      {children}
    </button>
  )
}

export function Vacio({ texto }: { texto: string }) {
  return <p className="rounded-xl border border-dashed border-linea p-10 text-center text-gris">{texto}</p>
}

/** Disponibilidad de la semana: ocupación por profesional y día. */
function Semana({ desde, onDia, soloId }: { desde: string; onDia: (f: string) => void; soloId: string | null }) {
  const { activos: todas, turnos } = useAgenda()
  const activos = soloId ? todas.filter((p) => p.id === soloId) : todas
  // la semana arranca el lunes de la fecha elegida
  const lunes = sumarDias(desde, -((desdeDia(desde) + 6) % 7))
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
  void turnos // re-render al cambiar la agenda
  return (
    <section className="overflow-hidden rounded-xl border border-linea bg-papel">
      <div className="flex items-center justify-between border-b border-linea px-4 py-3">
        <p className="font-medium">Disponibilidad de la semana</p>
        <p className="hidden text-[13px] text-gris sm:block">Cuánto de su jornada tiene ocupada cada profesional</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-[14px]">
          <thead>
            <tr className="text-gris">
              <th className="w-[180px] px-4 py-2 text-left font-normal">Profesional</th>
              {dias.map((d) => (
                <th key={d} className="px-1 py-2 font-normal">
                  <button onClick={() => onDia(d)} className={`w-full rounded-md py-1 ${d === desde ? 'bg-salvia text-salvia-tx' : 'hover:bg-hueso'}`}>
                    {DIAS_CORTOS[desdeDia(d)]} {Number(d.slice(8))}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activos.map((p) => (
              <tr key={p.id} className="border-t border-linea">
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-2">
                    <img src={p.foto} alt="" className="h-7 w-7 rounded-full object-cover" />
                    {p.nombre}
                  </span>
                </td>
                {dias.map((d) => {
                  const o = ocupacion(p.id, d)
                  if (d < isoLocal(new Date()))
                    return (
                      <td key={d} className="px-1 py-2.5 text-center text-[12px] text-[#c4bdb1]">Pasado</td>
                    )
                  return (
                    <td key={d} className="px-1 py-2.5">
                      {o === null ? (
                        <span className="block text-center text-[12px] text-[#c4bdb1]">No trabaja</span>
                      ) : (
                        <button onClick={() => onDia(d)} className="block w-full px-1" aria-label={`${p.nombre}, ${fechaLarga(d)}: ${Math.round(o * 100)}% ocupado`}>
                          <span className="block h-2 overflow-hidden rounded-full bg-hueso">
                            <span className={`block h-full rounded-full ${o > 0.75 ? 'bg-madera' : 'bg-verde'}`} style={{ width: `${Math.max(4, o * 100)}%` }} />
                          </span>
                          <span className="mt-1 block text-center text-[12px] tabular-nums text-gris">{Math.round(o * 100)}%</span>
                        </button>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function GrillaDia({
  fecha, abre, cierra, columnas, turnos, onAbrir,
}: { fecha: string; abre: number; cierra: number; columnas: Profesional[]; turnos: Turno[]; onAbrir: (t: Turno) => void }) {
  const filas = (cierra - abre) / 30
  const alto = filas * ALTO_30
  const ahora = new Date()
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes()
  const verAhora = fecha === isoLocal(ahora) && minAhora >= abre && minAhora <= cierra
  const ref = useRef<HTMLDivElement>(null)
  // al cambiar de día: hoy va a la hora actual; otro día, al primer turno
  const primero = turnos.length ? Math.min(...turnos.map((t) => aMin(t.hora))) : abre
  useEffect(() => {
    if (!ref.current) return
    const objetivo = verAhora ? minAhora : primero
    ref.current.scrollTo({ top: Math.max(0, ((objetivo - abre) / 30) * ALTO_30 - 100), behavior: 'smooth' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha])

  return (
    <section className="overflow-hidden rounded-xl border border-linea bg-papel">
      <div className="overflow-x-auto">
        <div style={{ minWidth: 64 + columnas.length * 200 }}>
          {/* cabecera de columnas */}
          <div className="sticky top-0 z-10 grid border-b border-linea bg-papel" style={{ gridTemplateColumns: `64px repeat(${columnas.length}, minmax(200px, 1fr))` }}>
            <span />
            {columnas.map((p) => {
              const n = turnos.filter((t) => t.profesionalId === p.id).length
              return (
                <div key={p.id} className="flex items-center gap-3 border-l border-linea px-3 py-3">
                  <img src={p.foto} alt="" className="arco h-10 w-8 object-cover" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.nombre}</p>
                    <p className="truncate text-[12px] text-gris">{n} {n === 1 ? 'turno' : 'turnos'} · {p.rol}</p>
                  </div>
                </div>
              )
            })}
          </div>
          {/* cuerpo */}
          <div ref={ref} className="max-h-[70dvh] overflow-y-auto">
            <div className="relative grid" style={{ gridTemplateColumns: `64px repeat(${columnas.length}, minmax(200px, 1fr))`, height: alto }}>
              {/* horas */}
              <div className="relative">
                {Array.from({ length: filas }, (_, i) => (
                  <span key={i} className="absolute right-2 -translate-y-1/2 text-[12px] tabular-nums text-gris" style={{ top: i * ALTO_30 }}>
                    {i % 2 === 0 && i > 0 ? aHora(abre + i * 30) : ''}
                  </span>
                ))}
              </div>
              {columnas.map((p) => (
                <div key={p.id} className="relative border-l border-linea">
                  {Array.from({ length: filas }, (_, i) => (
                    <span key={i} className={`absolute inset-x-0 border-t ${i % 2 === 0 ? 'border-linea' : 'border-linea/50 border-dashed'}`} style={{ top: i * ALTO_30 }} />
                  ))}
                  {turnos
                    .filter((t) => t.profesionalId === p.id)
                    .map((t) => {
                      const s = servicios.find((x) => x.id === t.servicioId)
                      const ini = aMin(t.hora)
                      const dur = duracionDe(t)
                      const pasado = fecha < isoLocal(ahora) || (fecha === isoLocal(ahora) && ini + dur < minAhora)
                      return (
                        <motion.button
                          key={t.id}
                          layout
                          initial={{ opacity: 0, scale: 0.97 }}
                          animate={{ opacity: 1, scale: 1 }}
                          whileHover={{ y: -1 }}
                          onClick={() => onAbrir(t)}
                          className={`absolute inset-x-1.5 overflow-hidden rounded-lg border px-2.5 py-1.5 text-left text-[13px] leading-tight ${
                            t.origen === 'web' ? 'border-dorado bg-[#f6eedd]' : 'border-salvia-tx/20 bg-salvia'
                          } ${pasado ? 'opacity-55' : ''}`}
                          style={{ top: ((ini - abre) / 30) * ALTO_30 + 2, height: (dur / 30) * ALTO_30 - 4 }}
                        >
                          <span className="block truncate font-medium">{t.nombre}</span>
                          <span className="block truncate text-gris">{t.hora} · {s?.nombre}</span>
                          {t.origen === 'web' && dur >= 60 && <span className="mt-1 inline-block rounded-full bg-papel px-1.5 text-[11px] text-madera">Reserva web</span>}
                        </motion.button>
                      )
                    })}
                </div>
              ))}
              {verAhora && (
                <div className="pointer-events-none absolute left-[56px] right-0 z-[5] flex items-center" style={{ top: ((minAhora - abre) / 30) * ALTO_30 }}>
                  <span className="h-2 w-2 rounded-full bg-rojo" />
                  <span className="h-px flex-1 bg-rojo/70" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 border-t border-linea px-4 py-3 text-[12px] text-gris">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-salvia-tx/20 bg-salvia" /> Turno</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-dorado bg-[#f6eedd]" /> Reservado desde la web en este dispositivo</span>
        <span className="flex items-center gap-1.5"><span className="h-px w-4 bg-rojo" /> Ahora</span>
      </div>
    </section>
  )
}

function DetalleTurno({ turno, onCerrar, onCancelar }: { turno: Turno; onCerrar: () => void; onCancelar: () => void }) {
  const { personal } = useAgenda()
  const [seguro, setSeguro] = useState(false)
  const s = servicios.find((x) => x.id === turno.servicioId)
  const p = personal.find((x) => x.id === turno.profesionalId)
  const fin = aHora(aMin(turno.hora) + duracionDe(turno))
  return (
    <Panel titulo="Turno" onCerrar={onCerrar}>
      <p className="font-serif text-[48px] leading-none tabular-nums">{turno.hora}<span className="text-[24px] text-gris"> a {fin}</span></p>
      <p className="mt-2 text-gris">{fechaLarga(turno.fecha)}</p>
      <dl className="mt-6 divide-y divide-linea border-y border-linea text-[15px]">
        {[
          ['Clienta', turno.nombre],
          ['Servicio', s?.nombre ?? '—'],
          ['Con', p?.nombre ?? 'Sin asignar'],
          ['Duración', s ? duracionTxt(s.duracion) : '—'],
          ['Precio', s ? precio(s.precio) : '—'],
          ['Origen', turno.origen === 'web' ? 'Reserva web' : turno.origen === 'estudio' ? 'Cargado por el estudio' : 'Agenda de ejemplo'],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-3">
            <dt className="text-gris">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {turno.notas && <p className="mt-4 rounded-lg bg-hueso p-3 text-[14px]">{turno.notas}</p>}
      <div className="mt-6 grid gap-2">
        <a href={`https://wa.me/549${turno.telefono.replace(/\D/g, '')}`} className="btn-primario">
          <Phone size={16} weight="bold" /> Escribirle por WhatsApp
        </a>
        <p className="text-center text-[13px] text-gris">{turno.telefono}</p>
        {seguro ? (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button className="btn-borde" onClick={() => setSeguro(false)}>Mantener</button>
            <button className="btn bg-rojo text-papel hover:bg-[#86231f]" onClick={onCancelar}>Sí, cancelar</button>
          </div>
        ) : (
          <button className="mt-2 min-h-[44px] text-[14px] text-rojo hover:underline" onClick={() => setSeguro(true)}>Cancelar turno</button>
        )}
      </div>
    </Panel>
  )
}

/** true en pantallas chicas: los paneles salen desde abajo como hojas, como en una app. */
export function useCelular() {
  const q = '(max-width: 639px)'
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const f = () => setM(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  return m
}

export function Panel({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: React.ReactNode }) {
  const celular = useCelular()
  const arrastre = useDragControls()
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', f)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', f)
      document.body.style.overflow = prev
    }
  }, [onCerrar])
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCerrar} className="fixed inset-0 z-40 bg-tinta/30 backdrop-blur-[2px]" />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        initial={celular ? { y: '100%' } : { x: '100%' }}
        animate={celular ? { y: 0 } : { x: 0 }}
        exit={celular ? { y: '100%' } : { x: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        drag={celular ? 'y' : false}
        dragControls={arrastre}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 120 || info.velocity.y > 600) onCerrar()
        }}
        className={
          celular
            ? 'fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-2xl bg-papel pb-[env(safe-area-inset-bottom)] shadow-[0_-20px_60px_-30px_rgba(35,41,31,0.35)]'
            : 'fixed inset-y-0 right-0 z-50 flex w-full max-w-[460px] flex-col bg-papel shadow-[-20px_0_60px_-30px_rgba(35,41,31,0.35)]'
        }
      >
        {/* la manija y la cabecera permiten cerrar deslizando hacia abajo */}
        <div onPointerDown={(e) => celular && arrastre.start(e)} className="shrink-0 touch-none">
          {celular && <span className="mx-auto mt-2.5 block h-1 w-10 rounded-full bg-linea" aria-hidden="true" />}
        <div className="flex items-center justify-between border-b border-linea px-5 py-3 sm:px-6 sm:py-4">
          <p className="font-medium">{titulo}</p>
          <button onClick={onCerrar} className="grid h-10 w-10 place-items-center rounded-full hover:bg-hueso" aria-label="Cerrar"><X size={18} weight="bold" /></button>
        </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6">{children}</div>
      </motion.aside>
    </>
  )
}

/* ======================= EQUIPO (ABM) ======================= */
function Equipo() {
  const { personal, turnos, cambiarActivo } = useAgenda()
  const [editando, setEditando] = useState<Profesional | 'nuevo' | null>(null)
  const [verBajas, setVerBajas] = useState(false)
  const [credenciales, setCredenciales] = useState<Credenciales | null>(null)
  const hoy = isoLocal(new Date())
  const lista = personal.filter((p) => (verBajas ? !p.activo : p.activo))
  const bajas = personal.filter((p) => !p.activo).length

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-madera">Equipo</p>
          <h1 className="font-serif text-[36px] leading-tight md:text-[44px]">Equipo</h1>
          <p className="mt-1 text-gris">Las profesionales activas aparecen en la reserva para los servicios que hacen y los días que trabajan. Recepción entra a la agenda y la caja.</p>
        </div>
        <button className="btn-primario" onClick={() => setEditando('nuevo')}>
          <Plus size={16} weight="bold" /> Sumar al equipo
        </button>
      </div>

      <div className="mt-6 flex gap-2">
        <Chip activo={!verBajas} onClick={() => setVerBajas(false)}>Activas ({personal.length - bajas})</Chip>
        <Chip activo={verBajas} onClick={() => setVerBajas(true)}>Dadas de baja ({bajas})</Chip>
      </div>

      {lista.length === 0 ? (
        <div className="mt-6">
          <Vacio texto={verBajas ? 'No hay profesionales dadas de baja.' : 'Todavía no hay profesionales activas. Agregá la primera para habilitar reservas.'} />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {lista.map((p) => {
              const proximos = turnos.filter((t) => t.profesionalId === p.id && t.estado === 'confirmado' && t.fecha >= hoy).length
              return (
                <motion.li
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="flex gap-4 rounded-xl border border-linea bg-papel p-4"
                >
                  <img src={p.foto} alt="" className={`arco h-28 w-22 shrink-0 object-cover ${p.activo ? '' : 'grayscale'}`} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="flex items-center gap-2 font-serif text-[26px] leading-tight">
                      {p.nombre}
                      {p.duena && <span className="rounded-full bg-dorado/20 px-2 py-0.5 font-sans text-[11px] text-madera">Dueña</span>}
                      {p.recepcion && <span className="rounded-full bg-hueso px-2 py-0.5 font-sans text-[11px] text-gris">Recepción</span>}
                    </p>
                    <p className="text-[14px] text-gris">{p.rol}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {p.categorias.map((c) => (
                        <span key={c} className="rounded-full bg-salvia px-2 py-0.5 text-[11px] text-salvia-tx">{categorias.find((x) => x.id === c)?.nombre}</span>
                      ))}
                    </div>
                    <p className="mt-2 text-[13px] text-gris">
                      {[1, 2, 3, 4, 5, 6, 0].filter((d) => p.dias.includes(d)).map((d) => DIAS_CORTOS[d]).join(' · ') || 'Sin días asignados'}
                    </p>
                    <p className="text-[13px] text-gris">{p.recepcion ? 'Agenda y caja, no atiende turnos' : `${proximos} turnos próximos · ${p.duena ? 'administra el local, sin comisión' : `comisión ${p.comision ?? 40}%`}`}</p>
                    <p className="truncate text-[13px] text-gris">{p.email ? `Acceso: ${p.email}` : 'Sin acceso al panel'}</p>
                    <div className="mt-auto flex gap-4 pt-3 text-[14px]">
                      <button className="min-h-[40px] font-medium text-verde hover:underline" onClick={() => setEditando(p)}>Editar</button>
                      {p.activo ? (
                        <button className="min-h-[40px] text-gris hover:text-rojo" onClick={() => cambiarActivo(p.id, false)}>Dar de baja</button>
                      ) : (
                        <button className="min-h-[40px] text-gris hover:text-verde" onClick={() => cambiarActivo(p.id, true)}>Reactivar</button>
                      )}
                    </div>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
      <p className="mt-6 text-[13px] text-gris">Dar de baja no borra su historial: deja de aparecer en la reserva y en la agenda. Sus turnos ya tomados se mantienen.</p>

      <AnimatePresence>
        {editando && (
          <FormProfesional
            inicial={editando === 'nuevo' ? null : editando}
            onCerrar={() => setEditando(null)}
            onCredenciales={(c) => {
              setEditando(null)
              setCredenciales(c)
            }}
          />
        )}
        {credenciales && <TarjetaCredenciales c={credenciales} onCerrar={() => setCredenciales(null)} />}
      </AnimatePresence>
    </div>
  )
}

/* ---------- credenciales generadas por la administración ---------- */
const PALABRAS = ['olivo', 'luna', 'salvia', 'arcilla', 'ambar', 'jazmin', 'lino', 'cedro', 'menta', 'trigo']
function generarClave() {
  const r = crypto.getRandomValues(new Uint32Array(2))
  return `${PALABRAS[r[0] % PALABRAS.length]}${String(1000 + (r[1] % 9000))}`
}
function usuarioDesdeNombre(nombre: string, id: string) {
  const base =
    nombre
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.|\.$/g, '') || 'profesional'
  let email = `${base}@kuyen.com`
  for (let n = 2; emailEnUso(email, id); n++) email = `${base}${n}@kuyen.com`
  return email
}

export interface Credenciales {
  nombre: string
  email: string
  clave: string
  nuevo: boolean
}

/** Reduce la foto a 480px de lado mayor y la guarda como JPEG embebido. */
export function leerFoto(file: File): Promise<string> {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(file)
    const im = new Image()
    im.onload = () => {
      const k = Math.min(1, 480 / Math.max(im.width, im.height))
      const c = document.createElement('canvas')
      c.width = Math.round(im.width * k)
      c.height = Math.round(im.height * k)
      c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      ok(c.toDataURL('image/jpeg', 0.82))
    }
    im.onerror = () => mal(new Error('No se pudo leer la imagen'))
    im.src = url
  })
}

type Puesto = 'profesional' | 'duena' | 'recepcion'
const puestoDe = (p: Profesional): Puesto => (p.duena ? 'duena' : p.recepcion ? 'recepcion' : 'profesional')
const PUESTOS: { id: Puesto; nombre: string; desc: string }[] = [
  { id: 'profesional', nombre: 'Profesional', desc: 'Atiende turnos y cobra comisión. En el panel ve solo su agenda.' },
  { id: 'duena', nombre: 'Dueña', desc: 'Atiende como el resto y además administra: entra a todo el panel y cierra la caja. No lleva comisión, lo suyo queda en el estudio.' },
  { id: 'recepcion', nombre: 'Recepción y caja', desc: 'Trabaja en el local sin atender servicios: ve la agenda de todo el equipo, cobra y cierra la caja. No aparece en la reserva.' },
]

function FormProfesional({ inicial, onCerrar, onCredenciales }: { inicial: Profesional | null; onCerrar: () => void; onCredenciales: (c: Credenciales) => void }) {
  const { guardarProfesional } = useAgenda()
  const [p, setP] = useState<Profesional>(
    () => inicial ?? { id: nuevoId(), nombre: '', rol: '', categorias: [], foto: '', dias: [1, 2, 3, 4, 5], activo: true, comision: 40 },
  )
  const [tocado, setTocado] = useState(false)
  const [errFoto, setErrFoto] = useState<string | null>(null)
  const errores = {
    nombre: p.nombre.trim().length < 2 ? 'Escribí el nombre.' : null,
    categorias: !p.recepcion && p.categorias.length === 0 ? 'Elegí al menos un tipo de servicio.' : null,
    dias: p.dias.length === 0 ? 'Elegí al menos un día.' : null,
    comision: p.duena || p.recepcion ? null : p.comision === undefined || p.comision < 0 || p.comision > 100 || Number.isNaN(p.comision) ? 'Entre 0 y 100.' : null,
  }
  // alta: el usuario se arma con el nombre y la contraseña se genera sola
  const [clave, setClave] = useState(() => (inicial ? '' : generarClave()))
  const [emailManual, setEmailManual] = useState(!!inicial)
  const emailFinal = emailManual ? p.email ?? '' : usuarioDesdeNombre(p.nombre, p.id)
  const errEmail = !emailFinal.trim()
    ? 'Escribí el email con el que va a ingresar.'
    : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailFinal.trim())
      ? 'El email no parece válido.'
      : emailEnUso(emailFinal, p.id)
        ? 'Ese email ya lo usa otra cuenta.'
        : null
  const errClave = !inicial && clave.length < 6 ? 'Mínimo 6 caracteres.' : inicial && clave && clave.length < 6 ? 'Mínimo 6 caracteres.' : null
  const valido = !errores.nombre && !errores.categorias && !errores.dias && !errores.comision && !errEmail && !errClave
  const foto = p.foto || fotoDeCategoria(p.categorias[0])
  const serviciosQueHace = useMemo(() => servicios.filter((s) => p.categorias.includes(s.categoria)).length, [p.categorias])

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    setTocado(true)
    if (!valido) return
    const claveHash = clave ? await hashClave(clave) : p.claveHash
    const email = emailFinal.trim().toLowerCase()
    guardarProfesional({
      ...p,
      nombre: p.nombre.trim(),
      rol: p.rol.trim() || (p.recepcion ? 'Recepción y caja' : 'Profesional'),
      categorias: p.recepcion ? [] : p.categorias,
      comision: p.duena || p.recepcion ? 0 : p.comision,
      foto: p.recepcion && !p.foto ? img.recepcion : foto,
      email,
      claveHash,
    })
    // si se creó la cuenta o se cambió la contraseña, se muestran los datos para compartirlos
    if (clave) onCredenciales({ nombre: p.nombre.trim(), email, clave, nuevo: !inicial })
    else onCerrar()
  }

  return (
    <Panel titulo={inicial ? `Editar a ${inicial.nombre}` : 'Sumar al equipo'} onCerrar={onCerrar}>
      <form onSubmit={guardar} noValidate className="grid gap-6">
        <div className="flex items-center gap-4">
          <img src={foto} alt="" className="arco h-28 w-22 object-cover" />
          <div>
            <label className="btn-borde cursor-pointer">
              <Camera size={16} weight="bold" /> {p.foto ? 'Cambiar foto' : 'Subir foto'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  try {
                    setErrFoto(null)
                    setP({ ...p, foto: await leerFoto(f) })
                  } catch {
                    setErrFoto('No pudimos leer esa imagen. Probá con un JPG o PNG.')
                  }
                }}
              />
            </label>
            <p className="mt-2 text-[13px] text-gris">{errFoto ?? 'Si no subís una, usamos una foto del servicio.'}</p>
          </div>
        </div>

        <div className="grid gap-2">
          <label htmlFor="p-nombre" className="text-[14px] font-medium">Nombre</label>
          <input id="p-nombre" className="campo" value={p.nombre} onChange={(e) => setP({ ...p, nombre: e.target.value })} placeholder="Ej.: Josefina" aria-invalid={tocado && !!errores.nombre} />
          {tocado && errores.nombre && <p className="text-[13px] text-rojo">{errores.nombre}</p>}
        </div>
        {/* puesto: define qué ve en el panel y si atiende turnos */}
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[14px] font-medium">Puesto</legend>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-linea bg-hueso p-1">
            {PUESTOS.map((x) => {
              const on = puestoDe(p) === x.id
              return (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setP({ ...p, duena: x.id === 'duena', recepcion: x.id === 'recepcion', comision: x.id === 'profesional' ? p.comision || COMISION_POR_DEFECTO : 0 })}
                  className={`relative min-h-[44px] rounded-lg px-2 text-[13px] leading-tight ${on ? 'text-papel' : 'text-gris'}`}
                >
                  {on && <motion.span layoutId="puesto" className="absolute inset-0 rounded-lg bg-verde" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative">{x.nombre}</span>
                </button>
              )
            })}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={puestoDe(p)} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-[13px] text-gris">
              {PUESTOS.find((x) => x.id === puestoDe(p))!.desc}
            </motion.p>
          </AnimatePresence>
        </fieldset>

        {!p.recepcion && (
          <div className="grid gap-2">
            <label htmlFor="p-rol" className="text-[14px] font-medium">Especialidad <span className="font-normal text-gris">(se muestra a la clienta)</span></label>
            <input id="p-rol" className="campo" value={p.rol} onChange={(e) => setP({ ...p, rol: e.target.value })} placeholder="Ej.: Manicura y nail art" />
          </div>
        )}

        <fieldset className="grid gap-4 rounded-xl border border-linea p-4">
          <legend className="px-1 text-[14px] font-medium">Acceso al panel</legend>
          <div className="grid gap-2">
            <label htmlFor="p-email" className="text-[14px]">Usuario (email)</label>
            <input
              id="p-email"
              type="email"
              autoComplete="off"
              className="campo"
              value={emailFinal}
              onChange={(e) => {
                setEmailManual(true)
                setP({ ...p, email: e.target.value })
              }}
              placeholder="Se arma con el nombre"
              aria-invalid={tocado && !!errEmail}
            />
            <p className={`text-[13px] ${tocado && errEmail ? 'text-rojo' : 'text-gris'}`}>
              {tocado && errEmail ? errEmail : emailManual ? 'Podés usar su email personal si preferís.' : 'Se genera con el nombre. Podés cambiarlo.'}
            </p>
          </div>
          <div className="grid gap-2">
            <p className="text-[14px]">Contraseña</p>
            {clave ? (
              <div className="flex items-center gap-2">
                <span className="campo flex flex-1 items-center font-mono tracking-wide">{clave}</span>
                <button type="button" className="btn-borde px-3 text-[14px]" onClick={() => setClave(generarClave())}>Generar otra</button>
              </div>
            ) : (
              <button type="button" className="btn-borde justify-start" onClick={() => setClave(generarClave())}>
                Restablecer contraseña
              </button>
            )}
            <p className={`text-[13px] ${tocado && errClave ? 'text-rojo' : 'text-gris'}`}>
              {tocado && errClave
                ? errClave
                : clave
                  ? 'Se genera sola. Al guardar te mostramos el usuario y la contraseña para enviárselos.'
                  : 'Genera una contraseña nueva si la olvidó.'}
            </p>
          </div>
        </fieldset>

        {!p.recepcion && (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[14px] font-medium">Qué servicios hace</legend>
          <div className="flex flex-wrap gap-2">
            {categorias.map((c) => (
              <Chip key={c.id} activo={p.categorias.includes(c.id)} onClick={() => setP({ ...p, categorias: toggle<CategoriaId>(p.categorias, c.id) })}>
                {c.nombre}
              </Chip>
            ))}
          </div>
          <p className={`text-[13px] ${tocado && errores.categorias ? 'text-rojo' : 'text-gris'}`}>
            {tocado && errores.categorias ? errores.categorias : `Va a aparecer en ${serviciosQueHace} servicios.`}
          </p>
        </fieldset>

        )}

        {!p.duena && !p.recepcion && (
        <div className="grid gap-2">
          <label htmlFor="p-comision" className="text-[14px] font-medium">Comisión</label>
          <div className="flex items-center gap-3">
            <input
              id="p-comision"
              className="campo w-28 text-right"
              inputMode="numeric"
              value={p.comision ?? ''}
              onChange={(e) => setP({ ...p, comision: e.target.value === '' ? undefined : Number(e.target.value.replace(/\D/g, '')) })}
              aria-invalid={tocado && !!errores.comision}
            />
            <span className="text-gris">% de lo que cobra</span>
          </div>
          <p className={`text-[13px] ${tocado && errores.comision ? 'text-rojo' : 'text-gris'}`}>
            {tocado && errores.comision ? errores.comision : 'Se usa en el cierre de caja. Las propinas van enteras a la profesional.'}
          </p>
        </div>
        )}

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[14px] font-medium">Días que trabaja</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const on = p.dias.includes(d)
              const cerrado = !horarios[d]
              return (
                <button
                  key={d}
                  type="button"
                  disabled={cerrado}
                  onClick={() => setP({ ...p, dias: toggle(p.dias, d) })}
                  aria-pressed={on}
                  className={`min-h-[44px] rounded-lg border text-[13px] transition-colors ${cerrado ? 'border-transparent text-[#c4bdb1]' : on ? 'border-verde bg-verde text-papel' : 'border-linea bg-hueso'}`}
                >
                  {DIAS_CORTOS[d]}
                </button>
              )
            })}
          </div>
          <p className={`text-[13px] ${tocado && errores.dias ? 'text-rojo' : 'text-gris'}`}>
            {tocado && errores.dias ? errores.dias : 'Usa el horario del estudio. El domingo está cerrado.'}
          </p>
        </fieldset>

        <div className="sticky bottom-0 -mx-5 grid gap-2 border-t border-linea bg-papel px-5 pb-2 pt-4 sm:-mx-6 sm:px-6">
          <button type="submit" className="btn-primario">{inicial ? 'Guardar cambios' : 'Agregar al equipo'}</button>
          <button type="button" className="min-h-[44px] text-[14px] text-gris hover:text-tinta" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Panel>
  )
}

function TarjetaCredenciales({ c, onCerrar }: { c: Credenciales; onCerrar: () => void }) {
  const [copiado, setCopiado] = useState(false)
  const texto = `Hola ${c.nombre}! ${c.nuevo ? 'Ya tenés tu acceso' : 'Te restablecimos el acceso'} al panel de Küyen.\nUsuario: ${c.email}\nContraseña: ${c.clave}\nAhí vas a ver tu agenda del día.`
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      /* el navegador no dejó copiar */
    }
  }
  return (
    <Panel titulo={c.nuevo ? 'Acceso creado' : 'Contraseña restablecida'} onCerrar={onCerrar}>
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}
        className="grid h-14 w-14 place-items-center rounded-full bg-verde text-papel">
        <Check size={26} weight="bold" />
      </motion.div>
      <p className="mt-5 font-serif text-[32px] leading-tight">{c.nuevo ? `${c.nombre} ya está en el equipo` : `Nueva contraseña para ${c.nombre}`}</p>
      <p className="mt-2 text-gris">Enviale estos datos. La contraseña no se vuelve a mostrar; si la pierde, la restablecés desde Equipo.</p>
      <dl className="mt-6 rounded-xl bg-verde p-5 text-papel">
        <dt className="text-[12px] tracking-[0.14em] text-[#cbb27f]">USUARIO</dt>
        <dd className="mt-1 break-all font-mono text-[17px]">{c.email}</dd>
        <dt className="mt-4 text-[12px] tracking-[0.14em] text-[#cbb27f]">CONTRASEÑA</dt>
        <dd className="mt-1 font-mono text-[22px] tracking-wide">{c.clave}</dd>
      </dl>
      <div className="mt-6 grid gap-2">
        <button className="btn-primario" onClick={copiar}>
          {copiado ? <Check size={16} weight="bold" /> : <Copy size={16} weight="bold" />} {copiado ? 'Copiado' : 'Copiar mensaje para enviar'}
        </button>
        <button className="min-h-[44px] text-[14px] text-gris hover:text-tinta" onClick={onCerrar}>Listo</button>
      </div>
    </Panel>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, CaretLeft, CaretRight, Check, Clock, WhatsappLogo } from '@phosphor-icons/react'
import { categorias, duracionTxt, ESTUDIO, horarios, precio, servicios, type Servicio } from '../data'
import { diasReservables, fechaLarga, horariosLibres, isoLocal, useTurnos, type Turno } from '../agenda'
import { Isotipo } from '../components/Marca'

type Paso = 0 | 1 | 2 | 3
const PASOS = ['Servicio', 'Fecha y hora', 'Tus datos']

export function Reservar({ servicioInicial, onListo }: { servicioInicial: string | null; onListo: () => void }) {
  const { turnos, agregar } = useTurnos()
  const [paso, setPaso] = useState<Paso>(servicioInicial ? 1 : 0)
  const [servicioId, setServicioId] = useState<string | null>(servicioInicial)
  const [fecha, setFecha] = useState<string | null>(null)
  const [hora, setHora] = useState<string | null>(null)
  const [confirmado, setConfirmado] = useState<Turno | null>(null)

  useEffect(() => {
    if (servicioInicial) onListo()
  }, [servicioInicial, onListo])

  const servicio = servicios.find((s) => s.id === servicioId) ?? null

  const ir = (p: Paso) => {
    setPaso(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const nuevo = () => {
    setServicioId(null)
    setFecha(null)
    setHora(null)
    setConfirmado(null)
    ir(0)
  }

  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-24 pt-8 md:px-8 md:pt-12">
      {paso < 3 && <Pasos paso={paso} onIr={(p) => p < paso && ir(p)} />}

      <div className={`mt-8 grid gap-10 ${paso < 3 ? 'lg:grid-cols-[minmax(0,1fr)_340px]' : ''}`}>
        <div>
          <AnimatePresence mode="wait">
            <motion.div
              key={paso}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              {paso === 0 && (
                <PasoServicio
                  elegido={servicioId}
                  onElegir={(id) => {
                    if (id !== servicioId) setHora(null)
                    setServicioId(id)
                  }}
                  onSeguir={() => ir(1)}
                />
              )}
              {paso === 1 && servicio && (
                <PasoFecha
                  servicio={servicio}
                  turnos={turnos}
                  fecha={fecha}
                  hora={hora}
                  onFecha={(f) => {
                    setFecha(f)
                    setHora(null)
                  }}
                  onHora={setHora}
                  onVolver={() => ir(0)}
                  onSeguir={() => ir(2)}
                />
              )}
              {paso === 2 && servicio && fecha && hora && (
                <PasoDatos
                  onVolver={() => ir(1)}
                  onConfirmar={(d) => {
                    // revalida por si el horario se ocupó mientras completaba los datos
                    if (!horariosLibres(fecha, servicio, turnos).includes(hora)) {
                      setHora(null)
                      ir(1)
                      return false
                    }
                    setConfirmado(agregar({ servicioId: servicio.id, fecha, hora, ...d }))
                    ir(3)
                    return true
                  }}
                />
              )}
              {paso === 3 && confirmado && <Confirmacion turno={confirmado} onOtro={nuevo} />}
            </motion.div>
          </AnimatePresence>
        </div>

        {paso < 3 && <Resumen servicio={servicio} fecha={fecha} hora={hora} />}
      </div>
    </section>
  )
}

/* ---------- indicador de pasos ---------- */
function Pasos({ paso, onIr }: { paso: Paso; onIr: (p: Paso) => void }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-3 gap-y-2" aria-label="Pasos de la reserva">
      {PASOS.map((p, i) => {
        const hecho = i < paso
        const actual = i === paso
        return (
          <li key={p} className="flex items-center gap-3">
            <button
              onClick={() => onIr(i as Paso)}
              disabled={!hecho}
              className="flex items-center gap-2 text-[14px] disabled:cursor-default"
              aria-current={actual ? 'step' : undefined}
            >
              <span
                className={`grid h-7 w-7 place-items-center rounded-full text-[13px] transition-colors ${
                  hecho ? 'bg-verde text-papel' : actual ? 'bg-tinta text-papel' : 'border border-linea text-gris'
                }`}
              >
                {hecho ? <Check size={13} weight="bold" /> : i + 1}
              </span>
              <span className={actual ? 'font-medium text-tinta' : 'hidden text-gris sm:inline'}>{p}</span>
            </button>
            {i < PASOS.length - 1 && <span className="h-px w-6 bg-linea md:w-10" aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}

/* ---------- paso 1: servicio ---------- */
function PasoServicio({ elegido, onElegir, onSeguir }: { elegido: string | null; onElegir: (id: string) => void; onSeguir: () => void }) {
  return (
    <div>
      <h1 className="font-serif text-[40px] leading-[1.05] tracking-[-0.01em] md:text-[52px]">Elegí tu servicio</h1>
      <p className="mt-2 text-gris">La duración de cada servicio define qué horarios ves en el próximo paso.</p>
      <div className="mt-8 space-y-10">
        {categorias.map((c) => (
          <fieldset key={c.id}>
            <legend className="eyebrow mb-3">{c.nombre}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {servicios
                .filter((s) => s.categoria === c.id)
                .map((s) => {
                  const on = elegido === s.id
                  return (
                    <button
                      key={s.id}
                      onClick={() => onElegir(s.id)}
                      onDoubleClick={() => {
                        onElegir(s.id)
                        onSeguir()
                      }}
                      aria-pressed={on}
                      className={`relative rounded-xl border p-5 text-left transition duration-200 active:scale-[0.99] ${
                        on ? 'border-verde bg-salvia/60' : 'border-linea bg-papel hover:border-beige hover:shadow-[0_2px_10px_rgba(35,41,31,0.05)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <span className="font-medium leading-snug">{s.nombre}</span>
                        <span className="whitespace-nowrap font-serif text-[20px] leading-none">
                          {s.desde && <span className="mr-1 font-sans text-[12px] text-gris">desde</span>}
                          {precio(s.precio)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[14px] text-gris">{s.detalle}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-[13px] text-gris">
                          <Clock size={14} weight="bold" /> {duracionTxt(s.duracion)}
                        </span>
                        {on && (
                          <motion.span
                            layoutId="elegido"
                            className="inline-flex items-center gap-1 rounded-full bg-verde px-2.5 py-0.5 text-[12px] text-papel"
                          >
                            <Check size={12} weight="bold" /> Elegido
                          </motion.span>
                        )}
                      </div>
                    </button>
                  )
                })}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="sticky bottom-4 mt-10 sm:static">
        <button className="btn-oscuro w-full sm:w-auto sm:min-w-[280px]" disabled={!elegido} onClick={onSeguir}>
          {elegido ? 'Continuar' : 'Elegí un servicio para continuar'}
        </button>
      </div>
    </div>
  )
}

/* ---------- paso 2: fecha y hora ---------- */
const DIAS_CORTOS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

function PasoFecha({
  servicio, turnos, fecha, hora, onFecha, onHora, onVolver, onSeguir,
}: {
  servicio: Servicio
  turnos: Turno[]
  fecha: string | null
  hora: string | null
  onFecha: (f: string) => void
  onHora: (h: string) => void
  onVolver: () => void
  onSeguir: () => void
}) {
  const { ini, fin } = diasReservables()
  const [mes, setMes] = useState(() => {
    const base = fecha ? new Date(fecha + 'T12:00') : ini
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })

  const celdas = useMemo(() => {
    const primero = new Date(mes.getFullYear(), mes.getMonth(), 1)
    const offset = (primero.getDay() + 6) % 7 // lunes primero
    const diasMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
    const arr: Array<{ iso: string; dia: number; libres: number; estado: 'pasado' | 'cerrado' | 'lleno' | 'libre' } | null> = []
    for (let i = 0; i < offset; i++) arr.push(null)
    for (let d = 1; d <= diasMes; d++) {
      const date = new Date(mes.getFullYear(), mes.getMonth(), d)
      const iso = isoLocal(date)
      if (date < ini || date > fin) {
        arr.push({ iso, dia: d, libres: 0, estado: 'pasado' })
        continue
      }
      if (!horarios[date.getDay()]) {
        arr.push({ iso, dia: d, libres: 0, estado: 'cerrado' })
        continue
      }
      const libres = horariosLibres(iso, servicio, turnos).length
      arr.push({ iso, dia: d, libres, estado: libres ? 'libre' : 'lleno' })
    }
    return arr
  }, [mes, servicio, turnos, ini, fin])

  // al entrar, preselecciona el primer día con lugar
  useEffect(() => {
    if (!fecha) {
      const primero = celdas.find((c) => c?.estado === 'libre')
      if (primero) onFecha(primero.iso)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const libres = fecha ? horariosLibres(fecha, servicio, turnos) : []
  const puedeAtras = mes > new Date(ini.getFullYear(), ini.getMonth(), 1)
  const puedeAdelante = new Date(mes.getFullYear(), mes.getMonth() + 1, 1) <= fin
  const mesTxt = new Intl.DateTimeFormat('es-AR', { month: 'long' }).format(mes)
  const nombreMes = `${mesTxt.charAt(0).toUpperCase()}${mesTxt.slice(1)} ${mes.getFullYear()}`

  const manana = libres.filter((h) => h < '13:00')
  const tarde = libres.filter((h) => h >= '13:00')

  return (
    <div>
      <h1 className="font-serif text-[40px] leading-[1.05] tracking-[-0.01em] md:text-[52px]">Elegí fecha y hora</h1>
      <p className="mt-2 text-gris">
        {servicio.nombre} · {duracionTxt(servicio.duracion)}
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-linea bg-papel p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <button
              className="grid h-10 w-10 place-items-center rounded-full border border-linea disabled:opacity-30"
              onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))}
              disabled={!puedeAtras}
              aria-label="Mes anterior"
            >
              <CaretLeft size={16} weight="bold" />
            </button>
            <p className="font-serif text-[22px]">{nombreMes}</p>
            <button
              className="grid h-10 w-10 place-items-center rounded-full border border-linea disabled:opacity-30"
              onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))}
              disabled={!puedeAdelante}
              aria-label="Mes siguiente"
            >
              <CaretRight size={16} weight="bold" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[12px] text-gris">
            {DIAS_CORTOS.map((d, i) => (
              <span key={i} className="py-1">
                {d}
              </span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {celdas.map((c, i) =>
              c ? (
                <button
                  key={c.iso}
                  disabled={c.estado !== 'libre'}
                  onClick={() => onFecha(c.iso)}
                  aria-pressed={fecha === c.iso}
                  aria-label={`${fechaLarga(c.iso)}${c.estado === 'libre' ? `, ${c.libres} horarios` : c.estado === 'lleno' ? ', sin lugar' : ''}`}
                  className={`relative grid aspect-square place-items-center rounded-lg text-[15px] tabular-nums transition ${
                    fecha === c.iso
                      ? 'bg-verde text-papel'
                      : c.estado === 'libre'
                        ? 'border border-linea bg-hueso/40 hover:border-verde'
                        : 'text-[#c4bdb1]'
                  } ${c.iso === isoLocal(new Date()) && fecha !== c.iso ? 'ring-1 ring-dorado' : ''}`}
                >
                  {c.dia}
                  {c.estado === 'lleno' && <span className="absolute bottom-1.5 h-px w-3 bg-[#c4bdb1]" aria-hidden="true" />}
                </button>
              ) : (
                <span key={`v${i}`} />
              ),
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 border-t border-linea pt-4 text-[12px] text-gris">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-linea" /> Disponible</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-verde" /> Elegido</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm ring-1 ring-dorado" /> Hoy</span>
            <span className="flex items-center gap-1.5"><span className="h-px w-2.5 bg-[#c4bdb1]" /> Sin lugar</span>
          </div>
        </div>

        <div>
          {fecha ? (
            <>
              <p className="font-medium">{fechaLarga(fecha)}</p>
              <p className="text-[14px] text-gris">{libres.length} horarios disponibles</p>
              {[['Mañana', manana], ['Tarde', tarde]].map(([t, hs]) =>
                (hs as string[]).length ? (
                  <div key={t as string} className="mt-5">
                    <p className="eyebrow mb-2">{t as string}</p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-3">
                      {(hs as string[]).map((h) => (
                        <button
                          key={h}
                          onClick={() => onHora(h)}
                          aria-pressed={hora === h}
                          className={`relative min-h-[46px] rounded-lg border text-[15px] tabular-nums transition active:scale-[0.97] ${
                            hora === h ? 'border-verde text-papel' : 'border-linea bg-papel hover:border-verde'
                          }`}
                        >
                          {hora === h && (
                            <motion.span layoutId="hora" className="absolute inset-0 rounded-lg bg-verde" transition={{ type: 'spring', stiffness: 300, damping: 30 }} />
                          )}
                          <span className="relative">{h}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null,
              )}
            </>
          ) : (
            <div className="grid h-full min-h-[200px] place-items-center rounded-xl border border-dashed border-linea p-6 text-center text-gris">
              Elegí un día del calendario para ver los horarios.
            </div>
          )}
        </div>
      </div>

      <div className="mt-10 flex gap-3">
        <button className="btn-borde w-12 px-0" onClick={onVolver} aria-label="Volver al paso anterior">
          <ArrowLeft size={18} weight="bold" />
        </button>
        <button className="btn-oscuro flex-1 sm:max-w-[280px] disabled:opacity-40" disabled={!hora} onClick={onSeguir}>
          {hora ? 'Continuar' : 'Elegí un horario'}
        </button>
      </div>
    </div>
  )
}

/* ---------- paso 3: datos ---------- */
type Datos = { nombre: string; telefono: string; email: string; notas: string }

function validar(d: Datos) {
  const e: Partial<Record<keyof Datos, string>> = {}
  if (d.nombre.trim().length < 3) e.nombre = 'Escribí tu nombre y apellido.'
  const dig = d.telefono.replace(/\D/g, '')
  if (dig.length < 8 || dig.length > 13) e.telefono = 'Revisá el número: entre 8 y 13 dígitos, con código de área.'
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) e.email = 'El email no parece válido.'
  return e
}

const BORRADOR = 'kuyen.datos.v1'

function PasoDatos({ onVolver, onConfirmar }: { onVolver: () => void; onConfirmar: (d: Datos) => boolean }) {
  const [d, setD] = useState<Datos>(() => {
    try {
      const raw = localStorage.getItem(BORRADOR)
      if (raw) return { ...JSON.parse(raw), notas: '' }
    } catch { /* sin almacenamiento */ }
    return { nombre: '', telefono: '', email: '', notas: '' }
  })
  const [tocado, setTocado] = useState<Partial<Record<keyof Datos, boolean>>>({})
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const errores = validar(d)
  const valido = Object.keys(errores).length === 0

  const campo = (k: keyof Datos) => ({
    id: `campo-${k}`,
    value: d[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD({ ...d, [k]: e.target.value }),
    onBlur: () => setTocado({ ...tocado, [k]: true }),
    'aria-invalid': tocado[k] && errores[k] ? true : undefined,
    'aria-describedby': errores[k] ? `error-${k}` : undefined,
  })
  const error = (k: keyof Datos) =>
    tocado[k] && errores[k] ? (
      <p id={`error-${k}`} className="text-[13px] text-rojo">
        {errores[k]}
      </p>
    ) : null

  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    setTocado({ nombre: true, telefono: true, email: true })
    if (!valido) return
    setEnviando(true)
    try {
      localStorage.setItem(BORRADOR, JSON.stringify({ nombre: d.nombre, telefono: d.telefono, email: d.email }))
    } catch { /* sin almacenamiento */ }
    // pequeña espera para que la confirmación se sienta como un envío real
    setTimeout(() => {
      const ok = onConfirmar(d)
      if (!ok) setAviso('Ese horario se acaba de ocupar. Elegí otro, por favor.')
      setEnviando(false)
    }, 700)
  }

  return (
    <form onSubmit={enviar} noValidate>
      <h1 className="font-serif text-[40px] leading-[1.05] tracking-[-0.01em] md:text-[52px]">Tus datos</h1>
      <p className="mt-2 text-gris">Te escribimos para confirmar el turno por WhatsApp.</p>
      {aviso && <p className="mt-4 rounded-md bg-rojo-bg px-4 py-3 text-[14px] text-rojo">{aviso}</p>}
      <div className="mt-8 grid max-w-[560px] gap-5">
        <div className="grid gap-2">
          <label htmlFor="campo-nombre" className="text-[14px] font-medium">Nombre y apellido</label>
          <input className="campo" autoComplete="name" placeholder="Ej.: Martina Quiroga" {...campo('nombre')} />
          {error('nombre')}
        </div>
        <div className="grid gap-2">
          <label htmlFor="campo-telefono" className="text-[14px] font-medium">Teléfono / WhatsApp</label>
          <input className="campo" type="tel" inputMode="tel" autoComplete="tel" placeholder="11 4387-2916" {...campo('telefono')} />
          {error('telefono')}
        </div>
        <div className="grid gap-2">
          <label htmlFor="campo-email" className="text-[14px] font-medium">
            Email <span className="font-normal text-gris">(opcional)</span>
          </label>
          <input className="campo" type="email" autoComplete="email" placeholder="tu@email.com" {...campo('email')} />
          {error('email')}
        </div>
        <div className="grid gap-2">
          <label htmlFor="campo-notas" className="text-[14px] font-medium">
            Algo que debamos saber <span className="font-normal text-gris">(opcional)</span>
          </label>
          <textarea className="campo min-h-[96px] py-3" placeholder="Alergias, diseño que te gustaría, si es tu primera vez…" {...campo('notas')} />
        </div>
      </div>
      <div className="mt-10 flex max-w-[560px] gap-3">
        <button type="button" className="btn-borde w-12 px-0" onClick={onVolver} aria-label="Volver al paso anterior">
          <ArrowLeft size={18} weight="bold" />
        </button>
        <button type="submit" className="btn-primario flex-1" disabled={enviando}>
          {enviando ? (
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-papel" />
              Confirmando…
            </span>
          ) : (
            'Confirmar turno'
          )}
        </button>
      </div>
    </form>
  )
}

/* ---------- resumen lateral ---------- */
function Resumen({ servicio, fecha, hora }: { servicio: Servicio | null; fecha: string | null; hora: string | null }) {
  const filas: Array<[string, string | null]> = [
    ['Servicio', servicio?.nombre ?? null],
    ['Duración', servicio ? duracionTxt(servicio.duracion) : null],
    ['Fecha', fecha ? fechaLarga(fecha) : null],
    ['Hora', hora ? `${hora} h` : null],
  ]
  return (
    <aside className="h-fit rounded-xl border border-linea bg-papel p-6 lg:sticky lg:top-28">
      <div className="flex items-center gap-2">
        <Isotipo className="h-6 w-6 text-verde" />
        <p className="eyebrow">Resumen de tu turno</p>
      </div>
      <dl className="mt-4">
        {filas.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-linea py-3 text-[15px] last:border-0">
            <dt className="text-gris">{k}</dt>
            <dd className={`text-right ${v ? 'font-medium' : 'text-[#c4bdb1]'}`}>{v ?? 'Sin elegir'}</dd>
          </div>
        ))}
      </dl>
      {servicio && (
        <div className="mt-2 flex items-baseline justify-between border-t border-linea pt-4">
          <span className="text-gris">Total</span>
          <span className="font-serif text-[28px]">
            {servicio.desde && <span className="mr-1 font-sans text-[12px] text-gris">desde</span>}
            {precio(servicio.precio)}
          </span>
        </div>
      )}
      <p className="mt-4 text-[13px] text-gris">Abonás en el local. Podés cancelar desde Mis turnos.</p>
    </aside>
  )
}

/* ---------- confirmación ---------- */
function Confirmacion({ turno, onOtro }: { turno: Turno; onOtro: () => void }) {
  const s = servicios.find((x) => x.id === turno.servicioId)!
  const msg = `Hola Küyen, reservé ${s.nombre} para el ${fechaLarga(turno.fecha)} a las ${turno.hora} h. Soy ${turno.nombre}.`
  return (
    <div className="mx-auto max-w-[520px] pt-6 text-center">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 14 }}
        className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-verde text-papel"
      >
        <Check size={28} weight="bold" />
      </motion.div>
      <h1 className="mt-6 font-serif text-[44px] leading-[1.05]">¡Turno reservado!</h1>
      <p className="mt-2 text-gris">Gracias por elegir tu bienestar, {turno.nombre.split(' ')[0]}. Te esperamos.</p>
      <dl className="mt-8 rounded-xl border border-linea bg-papel p-6 text-left">
        {[
          ['Servicio', s.nombre],
          ['Fecha', fechaLarga(turno.fecha)],
          ['Hora', `${turno.hora} h`],
          ['A nombre de', turno.nombre],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-linea py-3 text-[15px] last:border-0">
            <dt className="text-gris">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 grid gap-3">
        {ESTUDIO.whatsapp && (
          <a className="btn-primario" href={`https://wa.me/${ESTUDIO.whatsapp}?text=${encodeURIComponent(msg)}`}>
            <WhatsappLogo size={18} weight="bold" /> Avisar por WhatsApp
          </a>
        )}
        <a href="#mis-turnos" className="btn-oscuro">
          Ver mis turnos
        </a>
        <button onClick={onOtro} className="py-2 text-[14px] text-gris underline-offset-4 hover:text-tinta hover:underline">
          Reservar otro turno
        </button>
      </div>
    </div>
  )
}

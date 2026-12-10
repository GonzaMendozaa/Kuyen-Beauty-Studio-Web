import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Bank, CaretLeft, CaretRight, Check, ClockCounterClockwise, Copy, DotsThreeCircle, DownloadSimple, LockSimple, LockSimpleOpen, Money, Plus, Prohibit, Receipt, X,
} from '@phosphor-icons/react'
import { categorias, mediosPago, precio, servicios, type MedioPago } from '../data'
import {
  desdeIso, fechaLarga, historialCaja, isoLocal, medioDePago, gananciaNeta, resumenCaja, sumarDias, totalCobro, useAgenda, type Extra, type Turno,
} from '../agenda'
import { Chip, Dato, Panel, Vacio } from './Admin'
import { Contador } from '../components/Vida'
import { TurnosCaja } from './TurnosCaja'

/* Caja: cobro en un toque (servicio reservado + extras), ausentes, cierre con animación,
   exportación a CSV y libro histórico por mes. */

const EASE = [0.16, 1, 0.3, 1] as const
const nombreMedio = (m: MedioPago) => mediosPago.find((x) => x.id === m)?.nombre ?? m
const medioTxt = (c: { medio: MedioPago; detalleMedio?: string }) => (c.medio === 'otro' && c.detalleMedio ? c.detalleMedio : nombreMedio(c.medio))
const SUGERENCIAS_OTRO = ['QR de Mercado Pago', 'Gift card', 'Canje', 'Seña previa']
const horaDe = (ts: number) => new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ts))
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const soloNum = (s: string) => Number(s.replace(/\D/g, '')) || 0

type Resumen = ReturnType<typeof resumenCaja>

export function Caja({ quien }: { quien: string }) {
  const [sub, setSub] = useState<'dia' | 'historial'>('dia')
  const [fecha, setFecha] = useState(isoLocal(new Date()))
  return (
    <div className="grid gap-5">
      <div className="flex gap-2">
        <Chip activo={sub === 'dia'} onClick={() => setSub('dia')}><Receipt size={16} weight="bold" /> Caja del día</Chip>
        <Chip activo={sub === 'historial'} onClick={() => setSub('historial')}><ClockCounterClockwise size={16} weight="bold" /> Historial</Chip>
      </div>
      {sub === 'dia' ? (
        <CajaDia quien={quien} fecha={fecha} setFecha={setFecha} onHistorial={() => setSub('historial')} />
      ) : (
        <Historial onAbrir={(f) => { setFecha(f); setSub('dia') }} />
      )}
    </div>
  )
}

/* ======================= CAJA DEL DÍA ======================= */
function CajaDia({ quien, fecha, setFecha, onHistorial }: { quien: string; fecha: string; setFecha: (f: string) => void; onHistorial: () => void }) {
  const { turnos, personal, cierres, editarTurno, cerrarDia, reabrirDia } = useAgenda()
  const hoy = isoLocal(new Date())
  const [cobrando, setCobrando] = useState<Turno | null>(null)
  const [confirmarCierre, setConfirmarCierre] = useState(false)
  const [exito, setExito] = useState(false)
  const [contado, setContado] = useState<number | undefined>(undefined)
  useEffect(() => setContado(undefined), [fecha])
  const r = resumenCaja(fecha, turnos, personal)
  const cierre = cierres[fecha]
  const cerrado = !!cierre
  const nombreDe = (id?: string) => personal.find((p) => p.id === id)?.nombre ?? 'Sin asignar'
  const ordenados = [...r.delDia].sort((a, b) => a.hora.localeCompare(b.hora))

  const cerrar = () => {
    cerrarDia(fecha, quien, contado)
    setConfirmarCierre(false)
    setExito(true)
    try { navigator.vibrate?.([30, 60, 30]) } catch { /* sin vibración */ }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-madera">{fecha === hoy ? 'Caja de hoy' : 'Caja'}</p>
          <h1 className="font-serif text-[32px] leading-tight md:text-[44px]">{fechaLarga(fecha)}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-borde w-11 px-0" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior"><CaretLeft size={16} weight="bold" /></button>
          <button className="btn-borde" onClick={() => setFecha(hoy)} disabled={fecha === hoy}>Hoy</button>
          <button className="btn-borde w-11 px-0" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente"><CaretRight size={16} weight="bold" /></button>
        </div>
      </div>

      {cerrado && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="grid gap-3 rounded-xl border border-linea bg-salvia px-4 py-4 sm:flex sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-salvia-tx">
            <LockSimple size={18} weight="bold" />
            Caja cerrada a las {horaDe(cierre.ts)} por {cierre.por}.
          </p>
          <div className="flex flex-wrap gap-2">
            <BotonesExportar fecha={fecha} r={r} />
            <button onClick={() => reabrirDia(fecha)} className="btn min-h-[44px] px-3 text-[14px] text-salvia-tx hover:underline">
              <LockSimpleOpen size={16} weight="bold" /> Reabrir
            </button>
          </div>
        </motion.div>
      )}

      {/* Total como ticket */}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)]">
        <div className="relative overflow-hidden rounded-xl bg-verde px-5 py-5 text-papel">
          <p className="text-[13px] text-papel/70">Total cobrado</p>
          <p className="font-serif text-[44px] leading-none tabular-nums">
            <Contador valor={precio(r.total)} />
          </p>
          <p className="mt-2 text-[13px] text-papel/70">
            {r.extras ? `Incluye ${precio(r.extras)} de extras` : 'Sin extras'}{r.propinas ? ` · + ${precio(r.propinas)} propinas` : ''}
          </p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-papel/15">
            <motion.div className="h-full rounded-full bg-dorado" initial={{ width: 0 }} animate={{ width: `${r.delDia.length ? ((r.cobrados.length + r.ausentes.length) / r.delDia.length) * 100 : 0}%` }} transition={{ duration: 0.6, ease: EASE }} />
          </div>
          <p className="mt-2 text-[12px] text-papel/70">{r.cobrados.length + r.ausentes.length} de {r.delDia.length} turnos registrados</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Dato titulo="Por cobrar" valor={String(r.pendientes.length)} detalle={`${r.ausentes.length} ${r.ausentes.length === 1 ? "no vino" : "no vinieron"}`} />
          <Dato titulo="Comisiones" valor={precio(r.comisiones + r.propinas)} detalle="Incluye propinas" />
          <Dato titulo="Efectivo" valor={precio(r.porMedio.get('efectivo') ?? 0)} />
          <Dato titulo="Ganancia neta" valor={precio(r.neto)} detalle="Cobrado menos lo del equipo" />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Turnos del día: por horario o en el orden en que se fueron cobrando */}
        <TurnosCaja fecha={fecha} turnos={ordenados} pendientes={r.pendientes.length} cerrado={cerrado} nombreDe={nombreDe} accion={(t) => (
          <>
    {t.cobro ? (
      <button
        onClick={() => !cerrado && editarTurno(t.id, { cobro: undefined })}
        disabled={cerrado}
        className="min-h-[44px] rounded-md px-1 text-right enabled:hover:bg-hueso"
        title={cerrado ? undefined : 'Tocá para deshacer el cobro'}
      >
        <span className="flex items-center justify-end gap-1 whitespace-nowrap font-medium tabular-nums">
          <Check size={14} weight="bold" className="text-salvia-tx" /> {precio(totalCobro(t.cobro) + t.cobro.propina)}
        </span>
        <span className="block text-[12px] text-salvia-tx">
          {medioTxt(t.cobro)}{t.cobro.extras.length ? ` · ${t.cobro.extras.length} extra${t.cobro.extras.length > 1 ? 's' : ''}` : ''}
        </span>
        {!cerrado && <span className="sr-only">Deshacer cobro</span>}
      </button>
    ) : t.ausente ? (
      <button
        onClick={() => !cerrado && editarTurno(t.id, { ausente: false })}
        disabled={cerrado}
        className="min-h-[44px] rounded-full px-2"
        title={cerrado ? undefined : 'Tocá para deshacer'}
      >
        <span className="rounded-full bg-rojo-bg px-2.5 py-1 text-[12px] text-rojo">No vino</span>
      </button>
    ) : cerrado ? (
      <span className="text-[13px] text-gris">Sin registrar</span>
    ) : (
      <span className="flex items-center gap-1.5">
        <button
          onClick={() => editarTurno(t.id, { ausente: true, cobro: undefined })}
          className="grid h-11 w-11 place-items-center rounded-full border border-rojo/25 bg-rojo-bg text-rojo active:scale-95 sm:w-auto sm:px-3"
          aria-label={`${t.nombre} no vino`}
          title="No vino o canceló"
        >
          <Prohibit size={18} weight="bold" />
          <span className="hidden text-[13px] font-medium sm:ml-1 sm:inline">No vino</span>
        </button>
        <button onClick={() => setCobrando(t)} className="btn-primario min-h-[44px] px-4 text-[14px]">
          Cobrar
        </button>
      </span>
    )}
          </>
        )} />

        <div className="grid h-fit gap-5">
          <Arqueo key={fecha} r={r} fecha={fecha} cerrado={cerrado} contado={cerrado ? cierre.contado : contado} onContado={setContado} />

          <Liquidacion r={r} fecha={fecha} cerrado={cerrado} />

          {!cerrado && (
            <section className="rounded-xl border border-linea bg-papel p-4">
              <AnimatePresence mode="wait" initial={false}>
                {confirmarCierre ? (
                  <motion.div key="conf" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <p className="font-medium">¿Cerrar la caja de este día?</p>
                    <p className="mt-1 text-[14px] text-gris">
                      {r.pendientes.length
                        ? `Quedan ${r.pendientes.length} turnos sin cobrar. Se cierran así; después podés reabrir.`
                        : 'Todos los turnos están registrados.'}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button className="btn-borde min-h-[48px]" onClick={() => setConfirmarCierre(false)}>Volver</button>
                      <button className="btn-oscuro min-h-[48px]" onClick={cerrar}>Cerrar caja</button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button className="btn-oscuro min-h-[52px] w-full" onClick={() => setConfirmarCierre(true)}>
                      <LockSimple size={16} weight="bold" /> Cerrar caja del día
                    </button>
                    <p className="mt-2 text-center text-[13px] text-gris">Bloquea los cobros y deja el resumen listo para exportar.</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}
        </div>
      </div>

      <AnimatePresence>
        {cobrando && (
          <FormCobro
            turno={cobrando}
            profesional={nombreDe(cobrando.profesionalId)}
            onCerrar={() => setCobrando(null)}
            onAusente={() => {
              editarTurno(cobrando.id, { ausente: true, cobro: undefined })
              setCobrando(null)
            }}
            onCobrar={(c) => {
              editarTurno(cobrando.id, { cobro: { ...c, ts: Date.now() }, ausente: false })
              try { navigator.vibrate?.(20) } catch { /* sin vibración */ }
              setCobrando(null)
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {exito && <CierreExitoso fecha={fecha} r={r} contadoCierre={cierre?.contado} onListo={() => setExito(false)} onHistorial={() => { setExito(false); onHistorial() }} />}
      </AnimatePresence>
    </div>
  )
}

/* Cómo se cobró y arqueo: lo que importa al cerrar es cuánto efectivo tiene que haber en la caja,
   cuánto entró por transferencia (para chequear en la cuenta) y si lo contado coincide. */
function Arqueo({ r, fecha: fechaArqueo, cerrado, contado, onContado }: { r: Resumen; fecha: string; cerrado: boolean; contado?: number; onContado: (n: number | undefined) => void }) {
  const total = r.total + r.propinas
  const filas = mediosPago
    .map((m) => {
      const cobros = r.cobrados.filter((t) => t.cobro!.medio === m.id)
      return { ...m, monto: r.porMedio.get(m.id) ?? 0, cobros: cobros.length, propinas: cobros.reduce((a, t) => a + t.cobro!.propina, 0) }
    })
    .filter((f) => f.id !== 'otro' || f.cobros)
  const efectivo = filas.find((f) => f.id === 'efectivo')
  const esperado = efectivo?.monto ?? 0
  const diferencia = contado === undefined ? null : contado - esperado
  const [txt, setTxt] = useState(contado !== undefined ? String(contado) : '')
  const { editarTurno, pagos } = useAgenda()
  const pagoEfEquipo = gananciaNeta(r, fechaArqueo, pagos).pagadoEf
  const transferencias = r.cobrados.filter((t) => t.cobro!.medio === 'transferencia').sort((a, b) => a.hora.localeCompare(b.hora))
  const verificadas = transferencias.filter((t) => t.cobro!.verificado)
  const sinVerificar = transferencias.filter((t) => !t.cobro!.verificado).reduce((a, t) => a + totalCobro(t.cobro!) + t.cobro!.propina, 0)

  return (
    <section className="overflow-hidden rounded-xl border border-linea bg-papel">
      <div className="flex items-center justify-between border-b border-linea px-4 py-3">
        <p className="font-medium">Cómo se cobró</p>
        <p className="text-[13px] text-gris">{r.cobrados.length} cobros</p>
      </div>

      {/* una tarjeta por medio de pago: fácil de leer de un vistazo en el celular */}
      <div className={`grid gap-2.5 p-4 ${filas.length > 2 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`}>
        {filas.map((f, i) => {
          const Icono = f.id === 'efectivo' ? Money : f.id === 'transferencia' ? Bank : Receipt
          const estilo = f.id === 'efectivo' ? 'bg-verde text-papel' : f.id === 'transferencia' ? 'bg-madera text-papel' : 'bg-hueso text-tinta border border-linea'
          const pct = total ? Math.round((f.monto / total) * 100) : 0
          return (
            <motion.div
              key={f.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08, duration: 0.5, ease: EASE }}
              className={`relative overflow-hidden rounded-xl p-4 ${estilo} ${filas.length === 3 && i === 2 ? 'col-span-2 sm:col-span-1' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-papel/15"><Icono size={20} weight="duotone" /></span>
                <span className="rounded-full bg-papel/15 px-2 py-0.5 text-[12px] tabular-nums">{pct}%</span>
              </div>
              <p className="mt-3 text-[13px] opacity-80">{f.nombre}</p>
              <p className="font-serif text-[28px] leading-tight"><Contador valor={precio(f.monto)} /></p>
              <p className="mt-1 text-[12px] opacity-75">
                {f.cobros} {f.cobros === 1 ? 'cobro' : 'cobros'}{f.propinas ? ` · ${precio(f.propinas)} propinas` : ''}
              </p>
              {f.id === 'transferencia' && f.cobros > 0 && (
                <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-papel/20 px-2 py-0.5 text-[12px]">
                  {verificadas.length === transferencias.length ? <><Check size={12} weight="bold" /> Todas en la cuenta</> : `${verificadas.length} de ${transferencias.length} vistas en la cuenta`}
                </p>
              )}
              {f.id === 'efectivo' && (
                <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-papel/20 px-2 py-0.5 text-[12px]">
                  {contado === undefined ? 'Falta contar' : contado - f.monto === 0 ? <><Check size={12} weight="bold" /> Cierra justo</> : contado > f.monto ? `Sobran ${precio(contado - f.monto)}` : `Faltan ${precio(f.monto - contado)}`}
                </p>
              )}
            </motion.div>
          )
        })}
      </div>

      {/* transferencias: tildar las que ya se vieron en la cuenta del estudio */}
      {transferencias.length > 0 && (
        <div className="border-t border-linea px-4 py-3">
          <div className="flex items-baseline justify-between">
            <p className="text-[14px] font-medium">Transferencias para chequear</p>
            <p className="text-[12px] text-gris">{sinVerificar ? `${precio(sinVerificar)} sin ver` : 'Todo visto'}</p>
          </div>
          <p className="text-[12px] text-gris">Tocá cada una cuando la veas en la cuenta del estudio.</p>
          <ul className="mt-2 divide-y divide-linea">
            {transferencias.map((t) => {
              const ok = !!t.cobro!.verificado
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    disabled={cerrado}
                    onClick={() => editarTurno(t.id, { cobro: { ...t.cobro!, verificado: !ok } })}
                    aria-pressed={ok}
                    className="flex min-h-[48px] w-full items-center gap-3 text-left"
                  >
                    <motion.span
                      animate={{ scale: ok ? [1, 1.2, 1] : 1 }}
                      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${ok ? 'border-madera bg-madera text-papel' : 'border-beige'}`}
                    >
                      {ok && <Check size={12} weight="bold" />}
                    </motion.span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[14px] ${ok ? 'text-gris line-through' : ''}`}>{t.nombre}</span>
                      <span className="block text-[12px] text-gris">{t.hora} h</span>
                    </span>
                    <span className={`tabular-nums text-[14px] ${ok ? 'text-gris' : 'font-medium'}`}>{precio(totalCobro(t.cobro!) + t.cobro!.propina)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* arqueo de efectivo */}
      <div className="border-t border-linea bg-hueso/60 p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-[14px]">Tiene que haber en la caja</span>
          <span className="font-serif text-[24px] tabular-nums">{precio(esperado)}</span>
        </div>
        <p className="text-[12px] text-gris">Efectivo cobrado hoy, con propinas. Sin contar el cambio inicial.</p>
        {pagoEfEquipo > 0 && (
          <p className="mt-1 text-[12px] text-gris">
            Después de pagarle al equipo en efectivo ({precio(pagoEfEquipo)}) quedan <span className="font-medium text-tinta">{precio(esperado - pagoEfEquipo)}</span>.
          </p>
        )}
        {cerrado ? (
          contado !== undefined && (
            <p className="mt-3 text-[14px]">
              Se contaron {precio(contado)}. <ResultadoArqueo diferencia={diferencia!} />
            </p>
          )
        ) : (
          <div className="mt-3 grid gap-2">
            <label htmlFor="arqueo" className="text-[13px] font-medium">¿Cuánto contaste?</label>
            <div className="flex items-center gap-2">
              <input
                id="arqueo"
                className="campo h-11 flex-1 tabular-nums"
                inputMode="numeric"
                placeholder="$"
                value={txt}
                onChange={(e) => {
                  setTxt(e.target.value)
                  const d = e.target.value.replace(/\D/g, '')
                  onContado(d ? Number(d) : undefined)
                }}
              />
              {txt && (
                <button type="button" onClick={() => { setTxt(''); onContado(undefined) }} className="grid h-11 w-11 place-items-center rounded-md text-gris hover:text-tinta" aria-label="Borrar conteo">
                  <X size={16} weight="bold" />
                </button>
              )}
            </div>
            <AnimatePresence initial={false}>
              {diferencia !== null && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-[14px]">
                  <ResultadoArqueo diferencia={diferencia} />
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  )
}

function ResultadoArqueo({ diferencia }: { diferencia: number }) {
  if (diferencia === 0) return <span className="inline-flex items-center gap-1 rounded-full bg-salvia px-2 py-0.5 text-salvia-tx"><Check size={13} weight="bold" /> Cierra justo</span>
  return diferencia > 0 ? (
    <span className="rounded-full bg-dorado/20 px-2 py-0.5 text-madera">Sobran {precio(diferencia)}</span>
  ) : (
    <span className="rounded-full bg-rojo-bg px-2 py-0.5 text-rojo">Faltan {precio(-diferencia)}</span>
  )
}

function Liquidacion({ r, fecha, cerrado }: { r: Resumen; fecha: string; cerrado: boolean }) {
  const { pagos, elegirPago } = useAgenda()
  const q = gananciaNeta(r, fecha, pagos)
  const tarjetas = mediosPago.filter((m) => m.id !== 'otro' || q.queda.get('otro'))
  return (
    <section className="overflow-hidden rounded-xl border border-linea bg-papel">
      <div className="border-b border-linea px-4 py-3">
        <p className="font-medium">Liquidación del equipo</p>
        <p className="text-[12px] text-gris">Elegí cómo le pagás a cada una.</p>
      </div>
      {r.liquidacion.length === 0 ? (
        <p className="p-4 text-[14px] text-gris">Todavía no hay cobros para liquidar.</p>
      ) : (
        <>
          <ul className="divide-y divide-linea text-[14px]">
            {r.liquidacion.map((l) => {
              const medio = medioDePago(pagos, fecha, l.profesional.id)
              return (
                <li key={l.profesional.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <img src={l.profesional.foto} alt="" className="h-8 w-8 rounded-full object-cover" />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 truncate">
                          {l.profesional.nombre}
                          {l.profesional.duena && <span className="rounded-full bg-dorado/20 px-1.5 py-px text-[11px] text-madera">Dueña</span>}
                        </span>
                        <span className="block text-[12px] text-gris">
                          {l.profesional.duena ? `${l.turnos} ${l.turnos === 1 ? 'turno' : 'turnos'} · ${precio(l.facturado)} quedan en el estudio` : `${l.turnos} ${l.turnos === 1 ? 'turno' : 'turnos'} · ${l.profesional.comision}% de ${precio(l.facturado)}`}
                        </span>
                      </span>
                    </span>
                    <span className="text-right tabular-nums">
                      <span className="block font-medium">{l.profesional.duena ? 'Sin comisión' : precio(l.comision + l.propinas)}</span>
                      {l.propinas > 0 && <span className="block text-[12px] text-gris">{l.profesional.duena ? `+ ${precio(l.propinas)} propinas` : `incl. ${precio(l.propinas)} propina`}</span>}
                    </span>
                  </div>
                  {!l.profesional.duena && (
                    <div className="mt-2 flex items-center justify-end gap-2">
                      <span className="text-[12px] text-gris">Se le paga en</span>
                      <div className="flex rounded-full border border-linea bg-hueso p-0.5" role="radiogroup" aria-label={`Cómo se le paga a ${l.profesional.nombre}`}>
                        {(['efectivo', 'transferencia'] as const).map((m) => {
                          const on = medio === m
                          return (
                            <button
                              key={m}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              disabled={cerrado}
                              onClick={() => elegirPago(fecha, l.profesional.id, m)}
                              className={`relative flex min-h-[34px] items-center gap-1 rounded-full px-3 text-[12px] ${on ? 'text-papel' : 'text-gris'}`}
                            >
                              {on && <motion.span layoutId={`pago-${l.profesional.id}`} className={`absolute inset-0 rounded-full ${m === 'efectivo' ? 'bg-verde' : 'bg-madera'}`} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                              <span className="relative flex items-center gap-1">
                                {m === 'efectivo' ? <Money size={13} weight="bold" /> : <Bank size={13} weight="bold" />}
                                {m === 'efectivo' ? 'Efectivo' : 'Transf.'}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>

          {/* ganancia neta del estudio, separada por medio */}
          <div className="border-t border-linea bg-hueso/60 p-4">
            <div className="flex items-baseline justify-between">
              <p className="font-medium">Ganancia neta del estudio</p>
              <p className="font-serif text-[24px] tabular-nums"><Contador valor={precio(q.total)} /></p>
            </div>
            <p className="text-[12px] text-gris">Lo cobrado en el día menos lo que se le paga al equipo.</p>
            <div className={`mt-3 grid gap-2 ${tarjetas.length > 2 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {tarjetas.map((m) => {
                const v = q.queda.get(m.id) ?? 0
                return (
                  <div key={m.id} className="rounded-lg border border-linea bg-papel p-3">
                    <p className="flex items-center gap-1.5 text-[12px] text-gris">
                      {m.id === 'efectivo' ? <Money size={14} weight="duotone" /> : m.id === 'transferencia' ? <Bank size={14} weight="duotone" /> : <Receipt size={14} weight="duotone" />}
                      {m.nombre}
                    </p>
                    <p className={`mt-1 font-serif text-[22px] tabular-nums ${v < 0 ? 'text-rojo' : ''}`}><Contador valor={precio(v)} /></p>
                  </div>
                )
              })}
            </div>
            {(q.queda.get('efectivo') ?? 0) < 0 && (
              <p className="mt-2 text-[12px] text-rojo">No alcanza el efectivo del día para pagar en efectivo: pasá a alguien a transferencia.</p>
            )}
            <p className="mt-2 text-[12px] text-gris">
              Al equipo: {precio(q.pagadoEf)} en efectivo · {precio(q.pagadoTr)} por transferencia
            </p>
          </div>
        </>
      )}
    </section>
  )
}

/* ======================= COBRO EN UN TOQUE ======================= */
type CobroNuevo = { monto: number; extras: Extra[]; medio: MedioPago; detalleMedio?: string; propina: number }

function FormCobro({
  turno, profesional, onCerrar, onCobrar, onAusente,
}: { turno: Turno; profesional: string; onCerrar: () => void; onCobrar: (c: CobroNuevo) => void; onAusente: () => void }) {
  const s = servicios.find((x) => x.id === turno.servicioId)
  const cat = categorias.find((c) => c.id === s?.categoria)
  const sugeridos = cat?.extras ?? []
  const [monto, setMonto] = useState(String(s?.precio ?? ''))
  const [ajustar, setAjustar] = useState(!s)
  const [extras, setExtras] = useState<Extra[]>([])
  const [otroDesc, setOtroDesc] = useState('')
  const [otroMonto, setOtroMonto] = useState('')
  const [conPropina, setConPropina] = useState(false)
  const [propina, setPropina] = useState('')
  const [otroMedio, setOtroMedio] = useState(false)
  const [detalleOtro, setDetalleOtro] = useState('')
  const m = soloNum(monto)
  const pr = conPropina ? soloNum(propina) : 0
  const sumaExtras = extras.reduce((a, x) => a + x.monto, 0)
  const total = m + sumaExtras + pr
  const valido = m > 0

  const alternar = (x: Extra) =>
    setExtras((l) => (l.some((e) => e.desc === x.desc) ? l.filter((e) => e.desc !== x.desc) : [...l, x]))
  const agregarOtro = () => {
    const mo = soloNum(otroMonto)
    if (!otroDesc.trim() || !mo) return
    setExtras((l) => [...l, { desc: otroDesc.trim(), monto: mo }])
    setOtroDesc('')
    setOtroMonto('')
  }
  const detalleOk = detalleOtro.trim().length >= 3
  const cobrar = (medio: MedioPago) =>
    valido && (medio !== 'otro' || detalleOk) && onCobrar({ monto: m, extras, medio, propina: pr, ...(medio === 'otro' ? { detalleMedio: detalleOtro.trim() } : {}) })

  return (
    <Panel titulo="Cobrar turno" onCerrar={onCerrar}>
      <div className="grid gap-6">
        <div>
          <p className="font-serif text-[30px] leading-tight">{turno.nombre}</p>
          <p className="text-gris">{turno.hora} h · con {profesional}</p>
        </div>

        {/* Ticket */}
        <div className="rounded-xl border border-linea bg-hueso/60">
          <div className="flex items-start justify-between gap-3 px-4 py-3">
            <span className="min-w-0">
              <span className="block font-medium">{s?.nombre ?? 'Servicio'}</span>
              <button type="button" onClick={() => setAjustar((v) => !v)} className="min-h-[32px] text-[13px] text-madera hover:underline">
                {ajustar ? 'Usar precio de lista' : s?.desde ? 'Precio "desde": ajustar' : 'Ajustar precio'}
              </button>
            </span>
            {ajustar ? (
              <input
                aria-label="Precio del servicio"
                className="campo h-11 w-32 text-right tabular-nums"
                inputMode="numeric"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                aria-invalid={!valido}
                autoFocus
              />
            ) : (
              <span className="whitespace-nowrap tabular-nums">{precio(m)}</span>
            )}
          </div>
          <AnimatePresence initial={false}>
            {extras.map((x) => (
              <motion.div
                key={x.desc}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center justify-between gap-3 border-t border-dashed border-linea px-4 py-2 text-[14px]">
                  <span className="flex min-w-0 items-center gap-1">
                    <button type="button" onClick={() => alternar(x)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-gris hover:bg-papel hover:text-rojo" aria-label={`Quitar ${x.desc}`}>
                      <X size={14} weight="bold" />
                    </button>
                    <span className="truncate">{x.desc}</span>
                  </span>
                  <span className="tabular-nums">+ {precio(x.monto)}</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {pr > 0 && (
            <div className="flex justify-between border-t border-dashed border-linea px-4 py-2 text-[14px] text-gris">
              <span>Propina para {profesional}</span>
              <span className="tabular-nums">+ {precio(pr)}</span>
            </div>
          )}
          {!valido && <p className="border-t border-linea px-4 py-2 text-[13px] text-rojo">Ingresá el precio del servicio.</p>}
        </div>

        {/* Extras */}
        <div className="grid gap-3">
          <p className="text-[14px] font-medium">¿Se sumó algo durante el turno?</p>
          {sugeridos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {sugeridos.map((x) => (
                <Chip key={x.desc} activo={extras.some((e) => e.desc === x.desc)} onClick={() => alternar(x)}>
                  {x.desc} <span className="opacity-70">{precio(x.monto)}</span>
                </Chip>
              ))}
            </div>
          )}
          <div className="grid grid-cols-[minmax(0,1fr)_110px_auto] gap-2">
            <input className="campo h-11" placeholder="Otro extra" aria-label="Descripción del extra" value={otroDesc} onChange={(e) => setOtroDesc(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && agregarOtro()} />
            <input className="campo h-11 text-right" placeholder="$" inputMode="numeric" aria-label="Monto del extra" value={otroMonto} onChange={(e) => setOtroMonto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && agregarOtro()} />
            <button type="button" onClick={agregarOtro} disabled={!otroDesc.trim() || !soloNum(otroMonto)} className="btn-borde h-11 w-11 px-0" aria-label="Agregar extra">
              <Plus size={16} weight="bold" />
            </button>
          </div>
          {conPropina ? (
            <div className="grid gap-2">
              <label htmlFor="c-propina" className="text-[14px] font-medium">Propina <span className="font-normal text-gris">(va entera a {profesional})</span></label>
              <input id="c-propina" className="campo h-11" inputMode="numeric" placeholder="0" value={propina} onChange={(e) => setPropina(e.target.value)} autoFocus />
            </div>
          ) : (
            <button type="button" onClick={() => setConPropina(true)} className="flex min-h-[40px] w-fit items-center gap-1.5 text-[14px] text-madera hover:underline">
              <Plus size={14} weight="bold" /> Agregar propina
            </button>
          )}
        </div>

        {/* Pie fijo: un toque y queda registrado */}
        <div className="sticky bottom-0 -mx-5 border-t border-linea bg-papel px-5 pb-2 pt-4 sm:-mx-6 sm:px-6">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-gris">Total</span>
            <span className="font-serif text-[36px] leading-none"><Contador valor={precio(total)} /></span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => cobrar('efectivo')} disabled={!valido} className="btn min-h-[64px] flex-col gap-0.5 rounded-xl bg-verde px-1 text-papel active:scale-[0.98] disabled:opacity-40">
              <Money size={22} weight="bold" /> <span className="text-[14px]">Efectivo</span>
            </button>
            <button type="button" onClick={() => cobrar('transferencia')} disabled={!valido} className="btn min-h-[64px] flex-col gap-0.5 rounded-xl bg-madera px-1 text-papel active:scale-[0.98] disabled:opacity-40">
              <Bank size={22} weight="bold" /> <span className="text-[14px]">Transferencia</span>
            </button>
            <button
              type="button"
              onClick={() => setOtroMedio((v) => !v)}
              aria-expanded={otroMedio}
              disabled={!valido}
              className={`btn min-h-[64px] flex-col gap-0.5 rounded-xl border px-1 active:scale-[0.98] disabled:opacity-40 ${otroMedio ? 'border-tinta bg-tinta text-papel' : 'border-linea bg-hueso text-tinta'}`}
            >
              <DotsThreeCircle size={22} weight="bold" /> <span className="text-[14px]">Otro</span>
            </button>
          </div>
          <AnimatePresence initial={false}>
            {otroMedio && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-3 grid gap-2 rounded-xl border border-linea bg-hueso/60 p-3">
                  <label htmlFor="c-otro" className="text-[14px] font-medium">¿Cómo pagó?</label>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGERENCIAS_OTRO.map((x) => (
                      <button
                        key={x}
                        type="button"
                        onClick={() => setDetalleOtro(x)}
                        aria-pressed={detalleOtro === x}
                        className={`min-h-[34px] rounded-full border px-3 text-[13px] ${detalleOtro === x ? 'border-tinta bg-tinta text-papel' : 'border-linea bg-papel text-gris'}`}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                  <input
                    id="c-otro"
                    className="campo h-11"
                    placeholder="Ej.: pagó con gift card de cumpleaños"
                    value={detalleOtro}
                    maxLength={80}
                    onChange={(e) => setDetalleOtro(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && cobrar('otro')}
                    autoFocus
                  />
                  <p className="text-[12px] text-gris">Queda anotado en la caja y en el cierre, así nadie se queda con la duda.</p>
                  <button type="button" onClick={() => cobrar('otro')} disabled={!valido || !detalleOk} className="btn-oscuro min-h-[48px] disabled:opacity-40">
                    <Check size={16} weight="bold" /> Confirmar cobro
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <button
            type="button"
            onClick={onAusente}
            className="btn mt-2 min-h-[52px] w-full rounded-xl border border-rojo/25 bg-rojo-bg text-[15px] font-medium text-rojo active:scale-[0.98]"
          >
            <Prohibit size={18} weight="bold" /> No vino o canceló
          </button>
        </div>
      </div>
    </Panel>
  )
}

/* ======================= CIERRE EXITOSO ======================= */
function CierreExitoso({ fecha, r, contadoCierre, onListo, onHistorial }: { fecha: string; r: Resumen; contadoCierre?: number; onListo: () => void; onHistorial: () => void }) {
  const { pagos } = useAgenda()
  const q = gananciaNeta(r, fecha, pagos)
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Caja cerrada"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-verde px-6 py-10 text-papel"
    >
      <div className="grid w-full max-w-[380px] justify-items-center text-center">
        <svg viewBox="0 0 120 120" className="h-28 w-28" aria-hidden="true">
          <motion.circle cx="60" cy="60" r="52" fill="none" stroke="#cbb27f" strokeWidth="4" strokeLinecap="round"
            initial={{ pathLength: 0, rotate: -90 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: EASE }} style={{ originX: '50%', originY: '50%' }} />
          <motion.path d="M38 62 L53 77 L83 45" fill="none" stroke="#fbf8f3" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.55, duration: 0.45, ease: EASE }} />
        </svg>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.5, ease: EASE }} className="w-full">
          <p className="mt-6 font-serif text-[40px] leading-tight">Caja cerrada</p>
          <p className="text-papel/70">{fechaLarga(fecha)}</p>
          <p className="mt-6 font-serif text-[52px] leading-none"><Contador valor={precio(r.total)} /></p>
          <ul className="mt-6 divide-y divide-papel/15 rounded-xl border border-papel/15 text-left text-[14px]">
            {mediosPago.filter((m) => r.porMedio.get(m.id)).map((m) => (
              <li key={m.id} className="flex justify-between px-4 py-2.5"><span className="text-papel/75">{m.nombre}</span><span className="tabular-nums">{precio(r.porMedio.get(m.id)!)}</span></li>
            ))}
            {contadoCierre !== undefined && (
              <li className="flex justify-between px-4 py-2.5">
                <span className="text-papel/75">Arqueo de efectivo</span>
                <span className="tabular-nums">
                  {contadoCierre - (r.porMedio.get('efectivo') ?? 0) === 0
                    ? 'Cierra justo'
                    : contadoCierre - (r.porMedio.get('efectivo') ?? 0) > 0
                      ? `Sobran ${precio(contadoCierre - (r.porMedio.get('efectivo') ?? 0))}`
                      : `Faltan ${precio((r.porMedio.get('efectivo') ?? 0) - contadoCierre)}`}
                </span>
              </li>
            )}
            <li className="flex justify-between px-4 py-2.5"><span className="text-papel/75">Comisiones y propinas</span><span className="tabular-nums">{precio(r.comisiones + r.propinas)}</span></li>
            <li className="px-4 py-2.5 font-medium">
              <span className="flex justify-between"><span>Ganancia neta del estudio</span><span className="tabular-nums">{precio(q.total)}</span></span>
              <span className="mt-0.5 block text-right text-[12px] font-normal text-papel/75">
                {precio(q.queda.get('efectivo') ?? 0)} efectivo · {precio(q.queda.get('transferencia') ?? 0)} transf.
              </span>
            </li>
          </ul>
          <div className="mt-6 grid gap-2">
            <BotonesExportar fecha={fecha} r={r} grande />
            <button onClick={onHistorial} className="btn min-h-[48px] text-papel/80 hover:text-papel">
              <ClockCounterClockwise size={16} weight="bold" /> Ver historial de caja
            </button>
            <button onClick={onListo} className="btn min-h-[52px] rounded-xl bg-papel text-verde">Listo</button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}

/* ======================= EXPORTAR ======================= */
function filasCsv(dias: { fecha: string; r: Resumen }[]) {
  const nombreServ = (id: string) => servicios.find((s) => s.id === id)?.nombre ?? id
  const filas = [['Fecha', 'Hora', 'Clienta', 'Servicio', 'Profesional', 'Estado', 'Medio', 'Servicio $', 'Extras', 'Extras $', 'Propina $', 'Total $', 'Comisión $']]
  for (const { fecha, r } of dias) {
    for (const t of [...r.delDia].sort((a, b) => a.hora.localeCompare(b.hora))) {
      const l = r.liquidacion.find((x) => x.profesional.id === t.profesionalId)
      const c = t.cobro
      const com = c && l && !l.profesional.duena ? Math.round((totalCobro(c) * (l.profesional.comision ?? 0)) / 100) : 0
      filas.push([
        fecha, t.hora, t.nombre, nombreServ(t.servicioId), l?.profesional.nombre ?? '',
        c ? 'Cobrado' : t.ausente ? 'No vino' : 'Sin cobrar', c ? (c.detalleMedio ? `${nombreMedio(c.medio)}: ${c.detalleMedio}` : nombreMedio(c.medio)) : '',
        String(c?.monto ?? 0), c?.extras.map((x) => x.desc).join(' + ') ?? '', String(c ? c.extras.reduce((a, x) => a + x.monto, 0) : 0),
        String(c?.propina ?? 0), String(c ? totalCobro(c) + c.propina : 0), String(com),
      ])
    }
  }
  return '﻿' + filas.map((f) => f.map((v) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(';')).join('\n')
}

type Guardador = { save: (r: { filename: string; data: string }) => Promise<unknown> }
const hostClaude = () => (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude

/** Descarga el CSV. Dentro de la vista previa de Claude pasa por su permiso de descargas; en un sitio normal, enlace directo. */
async function descargar(nombre: string, contenido: string): Promise<boolean> {
  const host = hostClaude()
  if (host?.use) {
    try {
      const d = (await host.use('downloads')) as Guardador | null
      if (d) {
        await d.save({ filename: nombre, data: contenido })
        return true
      }
    } catch {
      return false
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
  } catch {
    return false
  }
}

const textoResumen = (fecha: string, r: Resumen) =>
  [
    `Caja Küyen · ${fechaLarga(fecha)}`,
    `Total cobrado: ${precio(r.total)}${r.propinas ? ` + propinas ${precio(r.propinas)}` : ''}`,
    ...mediosPago.filter((m) => r.porMedio.get(m.id)).map((m) => `· ${m.nombre}: ${precio(r.porMedio.get(m.id)!)}`),
    `Turnos: ${r.cobrados.length} cobrados, ${r.ausentes.length} no vinieron`,
    'Liquidación:',
    ...r.liquidacion.map((l) =>
      l.profesional.duena
        ? `· ${l.profesional.nombre} (dueña): ${precio(l.facturado)} al estudio${l.propinas ? `, propinas ${precio(l.propinas)}` : ''}`
        : `· ${l.profesional.nombre}: ${precio(l.comision + l.propinas)} (${l.profesional.comision}% de ${precio(l.facturado)}${l.propinas ? ` + propinas ${precio(l.propinas)}` : ''})`,
    ),
    `Ganancia neta del estudio: ${precio(r.neto)}`,
  ].join('\n')

function BotonesExportar({ fecha, r, grande }: { fecha: string; r: Resumen; grande?: boolean }) {
  const [estado, setEstado] = useState<'' | 'copiado' | 'bajado' | 'error'>('')
  const avisar = (e: typeof estado) => {
    setEstado(e)
    setTimeout(() => setEstado(''), 2200)
  }
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(textoResumen(fecha, r))
      avisar('copiado')
    } catch {
      avisar('error')
    }
  }
  const exportar = async () => avisar((await descargar(`caja-kuyen-${fecha}.csv`, filasCsv([{ fecha, r }]))) ? 'bajado' : 'error')
  const cls = grande
    ? 'btn min-h-[48px] flex-1 rounded-xl border border-papel/25 text-papel hover:bg-papel/10'
    : 'btn min-h-[44px] rounded-md border border-salvia-tx/25 bg-papel/60 px-3 text-[14px] text-salvia-tx hover:bg-papel'
  return (
    <div className={grande ? 'grid gap-2' : 'flex flex-wrap gap-2'}>
      <div className={grande ? 'flex gap-2' : 'contents'}>
        <button onClick={exportar} className={cls}>
          {estado === 'bajado' ? <Check size={16} weight="bold" /> : <DownloadSimple size={16} weight="bold" />} {estado === 'bajado' ? 'Descargado' : 'Exportar'}
        </button>
        <button onClick={copiar} className={cls}>
          {estado === 'copiado' ? <Check size={16} weight="bold" /> : <Copy size={16} weight="bold" />} {estado === 'copiado' ? 'Copiado' : grande ? 'Copiar' : 'Copiar resumen'}
        </button>
      </div>
      {estado === 'error' && <p className={`text-[13px] ${grande ? 'text-papel/80' : 'text-rojo'}`} role="alert">No se pudo descargar. Probá de nuevo o usá Copiar resumen.</p>}
    </div>
  )
}

/* ======================= HISTORIAL ======================= */
function Historial({ onAbrir }: { onAbrir: (fecha: string) => void }) {
  const { turnos, personal, cierres } = useAgenda()
  const hoy = new Date()
  const [mes, setMes] = useState({ y: hoy.getFullYear(), m: hoy.getMonth() })
  const [aviso, setAviso] = useState('')
  const clave = `${mes.y}-${String(mes.m + 1).padStart(2, '0')}`
  const todos = historialCaja(turnos, personal, cierres)
  const delMes = todos.filter((d) => d.fecha.startsWith(clave))
  const total = delMes.reduce((a, d) => a + d.total, 0)
  const comisiones = delMes.reduce((a, d) => a + d.comisiones + d.propinas, 0)
  const neto = delMes.reduce((a, d) => a + d.neto, 0)
  const efectivo = delMes.reduce((a, d) => a + (d.porMedio.get('efectivo') ?? 0), 0)
  const transf = delMes.reduce((a, d) => a + (d.porMedio.get('transferencia') ?? 0), 0)
  const max = Math.max(1, ...delMes.map((d) => d.total))
  const mover = (n: number) => setMes(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const esMesActual = mes.y === hoy.getFullYear() && mes.m === hoy.getMonth()

  const exportarMes = async () => {
    const ok = await descargar(`caja-kuyen-${clave}.csv`, filasCsv([...delMes].reverse().map((d) => ({ fecha: d.fecha, r: d }))))
    setAviso(ok ? 'Descargado' : 'Este navegador no permitió la descarga.')
    setTimeout(() => setAviso(''), 2200)
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-madera">Historial de caja</p>
          <h1 className="font-serif text-[32px] capitalize leading-tight md:text-[44px]">{MESES[mes.m]} {mes.y}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-borde w-11 px-0" onClick={() => mover(-1)} aria-label="Mes anterior"><CaretLeft size={16} weight="bold" /></button>
          <button className="btn-borde w-11 px-0" onClick={() => mover(1)} disabled={esMesActual} aria-label="Mes siguiente"><CaretRight size={16} weight="bold" /></button>
          <button className="btn-borde" onClick={exportarMes} disabled={!delMes.length}>
            <DownloadSimple size={16} weight="bold" /> {aviso === 'Descargado' ? 'Descargado' : 'Exportar mes'}
          </button>
        </div>
      </div>
      {aviso && aviso !== 'Descargado' && <p className="text-[13px] text-rojo" role="alert">{aviso}</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Dato titulo="Recaudado en el mes" valor={precio(total)} detalle={`${delMes.length} cajas cerradas`} />
        <Dato titulo="Comisiones" valor={precio(comisiones)} detalle="Incluye propinas" />
        <Dato titulo="Ganancia neta" valor={precio(neto)} />
        <Dato titulo="Promedio por día" valor={precio(delMes.length ? Math.round(total / delMes.length) : 0)} detalle={`Efectivo ${precio(efectivo)} · Transf. ${precio(transf)}`} />
      </div>

      <section className="overflow-hidden rounded-xl border border-linea bg-papel">
        <p className="border-b border-linea px-4 py-3 font-medium">Cajas cerradas</p>
        {delMes.length === 0 ? (
          <div className="p-4"><Vacio texto="No hay cajas cerradas este mes. Al cerrar la caja del día aparece acá." /></div>
        ) : (
          <ul className="divide-y divide-linea">
            {delMes.map((d, i) => {
              const dia = desdeIso(d.fecha)
              const ef = d.porMedio.get('efectivo') ?? 0
              const tr = d.porMedio.get('transferencia') ?? 0
              return (
                <motion.li key={d.fecha} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03, ease: EASE }}>
                  <button onClick={() => onAbrir(d.fecha)} className="grid w-full grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left hover:bg-hueso/60">
                    <span className="text-center leading-tight">
                      <span className="block font-serif text-[26px] tabular-nums">{dia.getDate()}</span>
                      <span className="block text-[11px] uppercase tracking-wider text-gris">{dia.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="flex h-2 overflow-hidden rounded-full bg-hueso" style={{ width: `${Math.max(8, (d.total / max) * 100)}%` }}>
                        <span className="h-full bg-verde" style={{ width: `${d.total ? (ef / d.total) * 100 : 0}%` }} />
                        <span className="h-full bg-madera" style={{ width: `${d.total ? (tr / d.total) * 100 : 0}%` }} />
                      </span>
                      <span className="mt-1.5 block truncate text-[12px] text-gris">
                        {d.cobrados.length} cobros · cerró {d.cierre.por} a las {horaDe(d.cierre.ts)}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-medium tabular-nums">{precio(d.total)}</span>
                      <span className="block text-[12px] text-gris tabular-nums">ganancia {precio(d.neto)}</span>
                    </span>
                  </button>
                </motion.li>
              )
            })}
          </ul>
        )}
      </section>
      <p className="flex items-center gap-4 text-[12px] text-gris">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-verde" /> Efectivo</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-madera" /> Transferencia</span>
      </p>
    </div>
  )
}

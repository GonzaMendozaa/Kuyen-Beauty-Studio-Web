import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CaretLeft, CaretRight, Check, Copy, LockSimple, LockSimpleOpen, Prohibit } from '@phosphor-icons/react'
import { mediosPago, precio, servicios, type MedioPago } from '../data'
import { fechaLarga, isoLocal, resumenCaja, sumarDias, useAgenda, type Turno } from '../agenda'
import { Chip, Dato, Panel, Vacio } from './Admin'

/* Caja: cobro de turnos, ausentes, cierre del día y liquidación de comisiones. */

const EASE = [0.16, 1, 0.3, 1] as const
const nombreMedio = (m: MedioPago) => mediosPago.find((x) => x.id === m)?.nombre ?? m
const horaDe = (ts: number) => new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ts))

export function Caja({ quien }: { quien: string }) {
  const { turnos, personal, cierres, editarTurno, cerrarDia, reabrirDia } = useAgenda()
  const hoy = isoLocal(new Date())
  const [fecha, setFecha] = useState(hoy)
  const [cobrando, setCobrando] = useState<Turno | null>(null)
  const [confirmarCierre, setConfirmarCierre] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const r = resumenCaja(fecha, turnos, personal)
  const cierre = cierres[fecha]
  const cerrado = !!cierre
  const nombreDe = (id?: string) => personal.find((p) => p.id === id)?.nombre ?? 'Sin asignar'
  const ordenados = [...r.delDia].sort((a, b) => a.hora.localeCompare(b.hora))
  const maxMedio = Math.max(1, ...r.porMedio.values())

  const textoResumen = () =>
    [
      `Cierre Küyen · ${fechaLarga(fecha)}`,
      `Total cobrado: ${precio(r.total)}${r.propinas ? ` + propinas ${precio(r.propinas)}` : ''}`,
      ...mediosPago.filter((m) => r.porMedio.get(m.id)).map((m) => `· ${m.nombre}: ${precio(r.porMedio.get(m.id)!)}`),
      `Turnos: ${r.cobrados.length} cobrados, ${r.ausentes.length} ausentes`,
      'Liquidación:',
      ...r.liquidacion.map((l) => `· ${l.profesional.nombre}: ${precio(l.comision + l.propinas)} (${l.profesional.comision}% de ${precio(l.facturado)}${l.propinas ? ` + propinas ${precio(l.propinas)}` : ''})`),
      `Neto estudio: ${precio(r.neto)}`,
    ].join('\n')

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(textoResumen())
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      /* el navegador no dejó copiar */
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-madera">Caja</p>
          <h1 className="font-serif text-[36px] leading-tight md:text-[44px]">{fechaLarga(fecha)}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-borde w-11 px-0" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior"><CaretLeft size={16} weight="bold" /></button>
          <button className="btn-borde" onClick={() => setFecha(hoy)} disabled={fecha === hoy}>Hoy</button>
          <button className="btn-borde w-11 px-0" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente"><CaretRight size={16} weight="bold" /></button>
        </div>
      </div>

      {cerrado && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-verde px-5 py-4 text-papel">
          <p className="flex items-center gap-2">
            <LockSimple size={18} weight="bold" className="text-[#cbb27f]" />
            Día cerrado a las {horaDe(cierre.ts)} por {cierre.por}. Los cobros quedan bloqueados.
          </p>
          <div className="flex gap-2">
            <button onClick={copiar} className="btn min-h-[40px] bg-papel/10 text-papel hover:bg-papel/20">
              {copiado ? <Check size={16} weight="bold" /> : <Copy size={16} weight="bold" />} {copiado ? 'Copiado' : 'Copiar resumen'}
            </button>
            <button onClick={() => reabrirDia(fecha)} className="btn min-h-[40px] text-papel/80 hover:text-papel">
              <LockSimpleOpen size={16} weight="bold" /> Reabrir
            </button>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Dato titulo="Total cobrado" valor={precio(r.total)} detalle={r.propinas ? `+ ${precio(r.propinas)} en propinas` : 'Sin propinas'} />
        <Dato titulo="Turnos" valor={`${r.cobrados.length} de ${r.delDia.length}`} detalle={`${r.pendientes.length} sin cobrar · ${r.ausentes.length} ausentes`} />
        <Dato titulo="Comisiones del equipo" valor={precio(r.comisiones + r.propinas)} detalle="Incluye propinas" />
        <Dato titulo="Neto del estudio" valor={precio(r.neto)} detalle="Cobrado menos comisiones" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Cobros del día */}
        <section className="overflow-hidden rounded-xl border border-linea bg-papel">
          <div className="flex items-center justify-between border-b border-linea px-4 py-3">
            <p className="font-medium">Turnos del día</p>
            <p className="text-[13px] text-gris">{r.pendientes.length ? `${r.pendientes.length} por cobrar` : 'Todo registrado'}</p>
          </div>
          {ordenados.length === 0 ? (
            <div className="p-4"><Vacio texto="No hay turnos este día." /></div>
          ) : (
            <ul className="divide-y divide-linea">
              {ordenados.map((t) => {
                const s = servicios.find((x) => x.id === t.servicioId)
                return (
                  <li key={t.id} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                    <span className="font-serif text-[20px] tabular-nums">{t.hora}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{t.nombre}</span>
                      <span className="block truncate text-[13px] text-gris">{s?.nombre} · {nombreDe(t.profesionalId)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      {t.cobro ? (
                        <>
                          <span className="text-right">
                            <span className="block whitespace-nowrap font-medium">{precio(t.cobro.monto + t.cobro.propina)}</span>
                            <span className="block text-[12px] text-salvia-tx">{nombreMedio(t.cobro.medio)}</span>
                          </span>
                          {!cerrado && (
                            <button onClick={() => editarTurno(t.id, { cobro: undefined })} className="min-h-[40px] px-1 text-[13px] text-gris hover:text-tinta">Deshacer</button>
                          )}
                        </>
                      ) : t.ausente ? (
                        <>
                          <span className="rounded-full bg-rojo-bg px-2 py-0.5 text-[12px] text-rojo">Ausente</span>
                          {!cerrado && (
                            <button onClick={() => editarTurno(t.id, { ausente: false })} className="min-h-[40px] px-1 text-[13px] text-gris hover:text-tinta">Deshacer</button>
                          )}
                        </>
                      ) : cerrado ? (
                        <span className="text-[13px] text-gris">Sin registrar</span>
                      ) : (
                        <>
                          <button onClick={() => editarTurno(t.id, { ausente: true })} className="grid h-10 w-10 place-items-center rounded-md text-gris hover:bg-rojo-bg hover:text-rojo" aria-label={`Marcar ausente a ${t.nombre}`} title="No vino">
                            <Prohibit size={17} weight="bold" />
                          </button>
                          <button onClick={() => setCobrando(t)} className="btn-primario min-h-[40px] px-4 text-[14px]">Cobrar</button>
                        </>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <div className="grid h-fit gap-6">
          {/* Medios de pago */}
          <section className="rounded-xl border border-linea bg-papel">
            <p className="border-b border-linea px-4 py-3 font-medium">Por medio de pago</p>
            <ul className="grid gap-3 p-4">
              {mediosPago.map((m) => {
                const v = r.porMedio.get(m.id) ?? 0
                return (
                  <li key={m.id}>
                    <div className="flex justify-between text-[14px]">
                      <span>{m.nombre}</span>
                      <span className="tabular-nums">{precio(v)}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-hueso">
                      <motion.div className="h-full rounded-full bg-verde" initial={{ width: 0 }} animate={{ width: `${(v / maxMedio) * 100}%` }} transition={{ duration: 0.6, ease: EASE }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>

          {/* Liquidación */}
          <section className="overflow-hidden rounded-xl border border-linea bg-papel">
            <p className="border-b border-linea px-4 py-3 font-medium">Liquidación del equipo</p>
            {r.liquidacion.length === 0 ? (
              <p className="p-4 text-[14px] text-gris">Todavía no hay cobros para liquidar.</p>
            ) : (
              <table className="w-full text-[14px]">
                <thead>
                  <tr className="text-left text-[12px] text-gris">
                    <th className="px-4 py-2 font-normal">Profesional</th>
                    <th className="px-2 py-2 text-right font-normal">Cobrado</th>
                    <th className="px-4 py-2 text-right font-normal">A pagar</th>
                  </tr>
                </thead>
                <tbody>
                  {r.liquidacion.map((l) => (
                    <tr key={l.profesional.id} className="border-t border-linea">
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-2">
                          <img src={l.profesional.foto} alt="" className="h-7 w-7 rounded-full object-cover" />
                          <span>
                            <span className="block">{l.profesional.nombre}</span>
                            <span className="block text-[12px] text-gris">{l.turnos} turnos · {l.profesional.comision}%</span>
                          </span>
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{precio(l.facturado)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        <span className="block font-medium">{precio(l.comision + l.propinas)}</span>
                        {l.propinas > 0 && <span className="block text-[12px] text-gris">incl. {precio(l.propinas)} propina</span>}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t border-linea bg-hueso/60 font-medium">
                    <td className="px-4 py-3">Neto del estudio</td>
                    <td className="px-2 py-3 text-right tabular-nums">{precio(r.total)}</td>
                    <td className="px-4 py-3 text-right font-serif text-[20px] tabular-nums">{precio(r.neto)}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </section>

          {!cerrado && (
            <section className="rounded-xl border border-linea bg-papel p-4">
              <AnimatePresence mode="wait" initial={false}>
                {confirmarCierre ? (
                  <motion.div key="conf" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <p className="font-medium">¿Cerrar la caja de este día?</p>
                    <p className="mt-1 text-[14px] text-gris">
                      {r.pendientes.length
                        ? `Quedan ${r.pendientes.length} turnos sin cobrar ni marcar como ausentes. Se cierran así.`
                        : 'Todos los turnos están registrados.'}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button className="btn-borde" onClick={() => setConfirmarCierre(false)}>Volver</button>
                      <button className="btn-oscuro" onClick={() => { cerrarDia(fecha, quien); setConfirmarCierre(false) }}>Cerrar día</button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button className="btn-oscuro w-full" onClick={() => setConfirmarCierre(true)}>
                      <LockSimple size={16} weight="bold" /> Cerrar caja del día
                    </button>
                    <p className="mt-2 text-center text-[13px] text-gris">Bloquea los cobros y deja el resumen listo para compartir.</p>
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
            onCobrar={(c) => {
              editarTurno(cobrando.id, { cobro: { ...c, ts: Date.now() }, ausente: false })
              setCobrando(null)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function FormCobro({
  turno, profesional, onCerrar, onCobrar,
}: { turno: Turno; profesional: string; onCerrar: () => void; onCobrar: (c: { monto: number; medio: MedioPago; propina: number }) => void }) {
  const s = servicios.find((x) => x.id === turno.servicioId)
  const [monto, setMonto] = useState(String(s?.precio ?? ''))
  const [propina, setPropina] = useState('')
  const [medio, setMedio] = useState<MedioPago>('efectivo')
  const m = Number(monto.replace(/\D/g, ''))
  const pr = Number(propina.replace(/\D/g, '')) || 0
  const valido = m > 0

  return (
    <Panel titulo="Cobrar turno" onCerrar={onCerrar}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (valido) onCobrar({ monto: m, medio, propina: pr })
        }}
        className="grid gap-6"
      >
        <div>
          <p className="font-serif text-[30px] leading-tight">{turno.nombre}</p>
          <p className="text-gris">{turno.hora} h · {s?.nombre} · con {profesional}</p>
        </div>
        <div className="grid gap-2">
          <label htmlFor="c-monto" className="text-[14px] font-medium">Monto del servicio</label>
          <input id="c-monto" className="campo text-[20px]" inputMode="numeric" value={monto} onChange={(e) => setMonto(e.target.value)} aria-invalid={!valido} />
          <p className={`text-[13px] ${valido ? 'text-gris' : 'text-rojo'}`}>
            {valido ? `Precio de lista: ${s ? precio(s.precio) : '—'}${s?.desde ? ' (desde)' : ''}. Ajustalo si sumó extras.` : 'Ingresá un monto.'}
          </p>
        </div>
        <fieldset>
          <legend className="mb-2 text-[14px] font-medium">Medio de pago</legend>
          <div className="flex flex-wrap gap-2">
            {mediosPago.map((x) => (
              <Chip key={x.id} activo={medio === x.id} onClick={() => setMedio(x.id)}>{x.nombre}</Chip>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-2">
          <label htmlFor="c-propina" className="text-[14px] font-medium">Propina <span className="font-normal text-gris">(opcional, va entera a la profesional)</span></label>
          <input id="c-propina" className="campo" inputMode="numeric" placeholder="0" value={propina} onChange={(e) => setPropina(e.target.value)} />
        </div>
        <div className="sticky bottom-0 -mx-6 border-t border-linea bg-papel px-6 pb-2 pt-4">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-gris">Total</span>
            <span className="font-serif text-[32px]">{precio(m + pr)}</span>
          </div>
          <button type="submit" className="btn-primario w-full" disabled={!valido}>
            <Check size={16} weight="bold" /> Registrar cobro
          </button>
        </div>
      </form>
    </Panel>
  )
}

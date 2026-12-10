import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, Eye, EyeSlash, PencilSimple, Plus, X } from '@phosphor-icons/react'
import { duracionTxt, img, precio, type Categoria, type Servicio } from '../data'
import { useAgenda } from '../agenda'
import { Chip, Panel, Vacio, leerFoto } from './Admin'

/* Catálogo editable: categorías (uñas, faciales, peluquería, podología…) y sus servicios.
   Lo que se pausa deja de aparecer en la web de clientas, pero queda en la agenda y la caja. */

const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'
const unico = (base: string, usados: string[]) => {
  let id = base
  for (let n = 2; usados.includes(id); n++) id = `${base}-${n}`
  return id
}
const soloNum = (s: string) => Number(s.replace(/\D/g, '')) || 0

export function Servicios() {
  const { categorias, servicios, personal, guardarServicio, guardarCategoria } = useAgenda()
  const [cat, setCat] = useState<string>(categorias[0]?.id ?? '')
  const [editCat, setEditCat] = useState<Categoria | 'nueva' | null>(null)
  const [editServ, setEditServ] = useState<Servicio | 'nuevo' | null>(null)
  const actual = categorias.find((c) => c.id === cat) ?? categorias[0]
  const lista = servicios.filter((s) => s.categoria === actual?.id)
  const fila = useRef<HTMLDivElement>(null)
  // en celular, la categoría elegida (o recién creada) queda a la vista en la fila de chips
  useEffect(() => {
    fila.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [cat, categorias.length])
  const quienes = personal.filter((p) => p.activo && actual && p.categorias.includes(actual.id))

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-madera">Catálogo</p>
          <h1 className="font-serif text-[32px] leading-tight md:text-[44px]">Servicios</h1>
          <p className="mt-1 max-w-[60ch] text-gris">Lo que cargues acá es lo que ve la clienta al reservar. Podés sumar rubros nuevos, como peluquería o podología.</p>
        </div>
        <button className="btn-borde" onClick={() => setEditCat('nueva')}>
          <Plus size={16} weight="bold" /> Nueva categoría
        </button>
      </div>

      <div ref={fila} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        {categorias.map((c) => (
          <Chip key={c.id} activo={actual?.id === c.id} onClick={() => setCat(c.id)}>
            <span className={c.activa ? '' : 'line-through opacity-60'}>{c.nombre}</span>
            <span className="opacity-60">{servicios.filter((s) => s.categoria === c.id).length}</span>
          </Chip>
        ))}
      </div>

      {!actual ? (
        <Vacio texto="Todavía no hay categorías. Creá la primera para empezar a cargar servicios." />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={actual.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
            {/* Ficha de la categoría */}
            <section className="h-fit overflow-hidden rounded-xl border border-linea bg-papel">
              <img src={actual.foto} alt="" className={`h-40 w-full object-cover ${actual.activa ? '' : 'grayscale'}`} />
              <div className="grid gap-3 p-4">
                <div>
                  <p className="font-serif text-[26px] leading-tight">{actual.nombre}</p>
                  <p className="text-[14px] text-gris">{actual.bajada || 'Sin descripción'}</p>
                </div>
                <p className="text-[13px] text-gris">
                  {quienes.length ? `La hacen: ${quienes.map((p) => p.nombre).join(', ')}.` : 'Nadie del equipo la tiene asignada: asignala en Equipo para que se pueda reservar.'}
                </p>
                {actual.extras.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[13px] text-gris">Extras para cobrar en caja</p>
                    <div className="flex flex-wrap gap-1.5">
                      {actual.extras.map((x) => (
                        <span key={x.desc} className="rounded-full bg-hueso px-2.5 py-1 text-[12px]">{x.desc} · {precio(x.monto)}</span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button className="btn-borde min-h-[44px] text-[14px]" onClick={() => setEditCat(actual)}><PencilSimple size={15} weight="bold" /> Editar</button>
                  <button className="btn-borde min-h-[44px] text-[14px]" onClick={() => guardarCategoria({ ...actual, activa: !actual.activa })}>
                    {actual.activa ? <><EyeSlash size={15} weight="bold" /> Pausar</> : <><Eye size={15} weight="bold" /> Activar</>}
                  </button>
                </div>
              </div>
            </section>

            {/* Servicios */}
            <section className="overflow-hidden rounded-xl border border-linea bg-papel">
              <div className="flex items-center justify-between border-b border-linea px-4 py-2">
                <p className="font-medium">{lista.length} {lista.length === 1 ? 'servicio' : 'servicios'}</p>
                <button className="btn-primario min-h-[40px] px-3 text-[14px]" onClick={() => setEditServ('nuevo')}><Plus size={15} weight="bold" /> Servicio</button>
              </div>
              {lista.length === 0 ? (
                <div className="p-4"><Vacio texto="Esta categoría no tiene servicios. Mientras esté vacía no aparece en la web." /></div>
              ) : (
                <ul className="divide-y divide-linea">
                  {lista.map((s) => (
                    <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                      <button className="min-w-0 flex-1 text-left" onClick={() => setEditServ(s)}>
                        <span className={`block truncate font-medium ${s.activo ? '' : 'text-gris line-through'}`}>{s.nombre}</span>
                        <span className="block truncate text-[13px] text-gris">{duracionTxt(s.duracion)} · {s.desde ? 'desde ' : ''}{precio(s.precio)}</span>
                      </button>
                      <button
                        onClick={() => guardarServicio({ ...s, activo: !s.activo })}
                        role="switch"
                        aria-checked={s.activo}
                        aria-label={`${s.activo ? 'Pausar' : 'Activar'} ${s.nombre}`}
                        className="grid min-h-[44px] place-items-center px-1"
                      >
                        <span className={`relative block h-6 w-10 rounded-full transition-colors ${s.activo ? 'bg-verde' : 'bg-linea'}`}>
                          <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 34 }} className={`absolute top-0.5 h-5 w-5 rounded-full bg-papel shadow ${s.activo ? 'right-0.5' : 'left-0.5'}`} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </motion.div>
        </AnimatePresence>
      )}

      <AnimatePresence>
        {editCat && (
          <FormCategoria
            inicial={editCat === 'nueva' ? null : editCat}
            usados={categorias.map((c) => c.id)}
            onCerrar={() => setEditCat(null)}
            onGuardar={(c) => {
              guardarCategoria(c)
              setCat(c.id)
              setEditCat(null)
            }}
          />
        )}
        {editServ && actual && (
          <FormServicio
            inicial={editServ === 'nuevo' ? null : editServ}
            categoria={actual.id}
            categorias={categorias}
            usados={servicios.map((s) => s.id)}
            onCerrar={() => setEditServ(null)}
            onGuardar={(s) => {
              guardarServicio(s)
              setEditServ(null)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function FormCategoria({ inicial, usados, onCerrar, onGuardar }: { inicial: Categoria | null; usados: string[]; onCerrar: () => void; onGuardar: (c: Categoria) => void }) {
  const [c, setC] = useState<Categoria>(() => inicial ?? { id: '', nombre: '', bajada: '', foto: '', extras: [], activa: true })
  const [tocado, setTocado] = useState(false)
  const [desc, setDesc] = useState('')
  const [monto, setMonto] = useState('')
  const [errFoto, setErrFoto] = useState<string | null>(null)
  const errNombre = c.nombre.trim().length < 2 ? 'Escribí el nombre de la categoría.' : null
  const foto = c.foto || img.general

  const sumarExtra = () => {
    if (!desc.trim() || !soloNum(monto)) return
    setC({ ...c, extras: [...c.extras, { desc: desc.trim(), monto: soloNum(monto) }] })
    setDesc('')
    setMonto('')
  }

  return (
    <Panel titulo={inicial ? `Editar ${inicial.nombre}` : 'Nueva categoría'} onCerrar={onCerrar}>
      <form
        noValidate
        className="grid gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          setTocado(true)
          if (errNombre) return
          onGuardar({ ...c, nombre: c.nombre.trim(), bajada: c.bajada.trim(), foto, id: inicial?.id ?? unico(slug(c.nombre), usados) })
        }}
      >
        <div className="flex items-center gap-4">
          <img src={foto} alt="" className="h-24 w-24 rounded-xl object-cover" />
          <div>
            <label className="btn-borde cursor-pointer">
              <Camera size={16} weight="bold" /> {c.foto ? 'Cambiar foto' : 'Subir foto'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  try {
                    setErrFoto(null)
                    setC({ ...c, foto: await leerFoto(f) })
                  } catch {
                    setErrFoto('No pudimos leer esa imagen. Probá con un JPG o PNG.')
                  }
                }}
              />
            </label>
            <p className="mt-2 text-[13px] text-gris">{errFoto ?? 'Se muestra en la web y al reservar.'}</p>
          </div>
        </div>
        <div className="grid gap-2">
          <label htmlFor="c-nombre" className="text-[14px] font-medium">Nombre</label>
          <input id="c-nombre" className="campo" value={c.nombre} onChange={(e) => setC({ ...c, nombre: e.target.value })} placeholder="Ej.: Peluquería" aria-invalid={tocado && !!errNombre} />
          {tocado && errNombre && <p className="text-[13px] text-rojo">{errNombre}</p>}
        </div>
        <div className="grid gap-2">
          <label htmlFor="c-bajada" className="text-[14px] font-medium">Descripción corta</label>
          <input id="c-bajada" className="campo" value={c.bajada} onChange={(e) => setC({ ...c, bajada: e.target.value })} placeholder="Ej.: Cortes, color y peinados." />
        </div>
        <fieldset className="grid gap-3">
          <legend className="mb-1 text-[14px] font-medium">Extras frecuentes <span className="font-normal text-gris">(aparecen al cobrar)</span></legend>
          {c.extras.length > 0 && (
            <ul className="divide-y divide-linea rounded-xl border border-linea">
              {c.extras.map((x, i) => (
                <li key={x.desc + i} className="flex items-center justify-between gap-2 py-1 pl-4 pr-1 text-[14px]">
                  <span className="truncate">{x.desc}</span>
                  <span className="flex items-center gap-1 tabular-nums">
                    {precio(x.monto)}
                    <button type="button" onClick={() => setC({ ...c, extras: c.extras.filter((_, j) => j !== i) })} className="grid h-10 w-10 place-items-center rounded-full text-gris hover:text-rojo" aria-label={`Quitar ${x.desc}`}>
                      <X size={14} weight="bold" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="grid grid-cols-[minmax(0,1fr)_110px_auto] gap-2">
            <input className="campo h-11" placeholder="Ej.: Baño de crema" aria-label="Nombre del extra" value={desc} onChange={(e) => setDesc(e.target.value)} />
            <input className="campo h-11 text-right" placeholder="$" inputMode="numeric" aria-label="Precio del extra" value={monto} onChange={(e) => setMonto(e.target.value)} />
            <button type="button" className="btn-borde h-11 w-11 px-0" onClick={sumarExtra} disabled={!desc.trim() || !soloNum(monto)} aria-label="Agregar extra"><Plus size={16} weight="bold" /></button>
          </div>
        </fieldset>
        <div className="sticky bottom-0 -mx-5 grid gap-2 border-t border-linea bg-papel px-5 pb-2 pt-4 sm:-mx-6 sm:px-6">
          <button type="submit" className="btn-primario">{inicial ? 'Guardar cambios' : 'Crear categoría'}</button>
          <button type="button" className="min-h-[44px] text-[14px] text-gris hover:text-tinta" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Panel>
  )
}

const DURACIONES = [30, 45, 60, 75, 90, 120, 150, 180]

function FormServicio({
  inicial, categoria, categorias, usados, onCerrar, onGuardar,
}: { inicial: Servicio | null; categoria: string; categorias: Categoria[]; usados: string[]; onCerrar: () => void; onGuardar: (s: Servicio) => void }) {
  const [s, setS] = useState<Servicio>(() => inicial ?? { id: '', categoria, nombre: '', detalle: '', duracion: 60, precio: 0, activo: true })
  const [precioTxt, setPrecioTxt] = useState(inicial ? String(inicial.precio) : '')
  const [tocado, setTocado] = useState(false)
  const errores = {
    nombre: s.nombre.trim().length < 2 ? 'Escribí el nombre del servicio.' : null,
    precio: soloNum(precioTxt) <= 0 ? 'Ingresá un precio.' : null,
  }
  return (
    <Panel titulo={inicial ? `Editar servicio` : 'Nuevo servicio'} onCerrar={onCerrar}>
      <form
        noValidate
        className="grid gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          setTocado(true)
          if (errores.nombre || errores.precio) return
          onGuardar({ ...s, nombre: s.nombre.trim(), detalle: s.detalle.trim(), precio: soloNum(precioTxt), id: inicial?.id ?? unico(slug(s.nombre), usados) })
        }}
      >
        <div className="grid gap-2">
          <label htmlFor="s-nombre" className="text-[14px] font-medium">Nombre</label>
          <input id="s-nombre" className="campo" value={s.nombre} onChange={(e) => setS({ ...s, nombre: e.target.value })} placeholder="Ej.: Corte y brushing" aria-invalid={tocado && !!errores.nombre} />
          {tocado && errores.nombre && <p className="text-[13px] text-rojo">{errores.nombre}</p>}
        </div>
        <div className="grid gap-2">
          <label htmlFor="s-detalle" className="text-[14px] font-medium">Qué incluye</label>
          <input id="s-detalle" className="campo" value={s.detalle} onChange={(e) => setS({ ...s, detalle: e.target.value })} placeholder="Una línea que lea la clienta" />
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[14px] font-medium">Categoría</legend>
          <div className="flex flex-wrap gap-2">
            {categorias.map((c) => (
              <Chip key={c.id} activo={s.categoria === c.id} onClick={() => setS({ ...s, categoria: c.id })}>{c.nombre}</Chip>
            ))}
          </div>
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[14px] font-medium">Duración</legend>
          <div className="grid grid-cols-4 gap-1.5">
            {DURACIONES.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={s.duracion === d}
                onClick={() => setS({ ...s, duracion: d })}
                className={`min-h-[44px] rounded-lg border text-[13px] ${s.duracion === d ? 'border-verde bg-verde text-papel' : 'border-linea bg-hueso'}`}
              >
                {duracionTxt(d)}
              </button>
            ))}
          </div>
          <p className="text-[13px] text-gris">Define cuánto lugar ocupa en la agenda.</p>
        </fieldset>
        <div className="grid gap-2">
          <label htmlFor="s-precio" className="text-[14px] font-medium">Precio</label>
          <input id="s-precio" className="campo text-[18px]" inputMode="numeric" value={precioTxt} onChange={(e) => setPrecioTxt(e.target.value)} placeholder="$" aria-invalid={tocado && !!errores.precio} />
          {tocado && errores.precio && <p className="text-[13px] text-rojo">{errores.precio}</p>}
          <label className="mt-1 flex min-h-[44px] items-center gap-3 text-[14px]">
            <input type="checkbox" className="h-5 w-5 accent-[#34432f]" checked={!!s.desde} onChange={(e) => setS({ ...s, desde: e.target.checked })} />
            Mostrar como "desde" (el precio final se ajusta en caja)
          </label>
        </div>
        <div className="sticky bottom-0 -mx-5 grid gap-2 border-t border-linea bg-papel px-5 pb-2 pt-4 sm:-mx-6 sm:px-6">
          <button type="submit" className="btn-primario">{inicial ? 'Guardar cambios' : 'Agregar servicio'}</button>
          <button type="button" className="min-h-[44px] text-[14px] text-gris hover:text-tinta" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Panel>
  )
}

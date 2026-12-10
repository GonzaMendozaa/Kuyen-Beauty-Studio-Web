import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Crown } from '@phosphor-icons/react'
import { img } from '../data'
import { useAgenda } from '../agenda'
import { Isotipo } from '../components/Marca'
import { Admin, type Sesion } from './Admin'

/* Panel del estudio: aplicación separada de la web de clientas.
   Prototipo: se elige el perfil para entrar. En producción: email y contraseña con Supabase Auth,
   y el rol (dueña o profesional) sale de la tabla de usuarios del estudio. */

const K_SESION = 'kuyen.sesion.v1'
const EASE = [0.16, 1, 0.3, 1] as const

function leerSesion(): Sesion | null {
  try {
    const raw = sessionStorage.getItem(K_SESION)
    return raw ? (JSON.parse(raw) as Sesion) : null
  } catch {
    return null
  }
}

export function AppPanel() {
  const [sesion, setSesion] = useState<Sesion | null>(leerSesion)
  const entrar = (s: Sesion) => {
    try {
      sessionStorage.setItem(K_SESION, JSON.stringify(s))
    } catch { /* sin almacenamiento */ }
    setSesion(s)
  }
  const salir = () => {
    try {
      sessionStorage.removeItem(K_SESION)
    } catch { /* sin almacenamiento */ }
    setSesion(null)
  }
  return (
    <div className="grano">
      <AnimatePresence mode="wait">
        {sesion ? (
          <motion.div key="panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Admin sesion={sesion} onSalir={salir} />
          </motion.div>
        ) : (
          <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Ingreso onEntrar={entrar} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Ingreso({ onEntrar }: { onEntrar: (s: Sesion) => void }) {
  const { activos } = useAgenda()
  const perfiles: (Sesion & { detalle: string; foto?: string })[] = [
    { rol: 'duena', nombre: 'Administración', detalle: 'Agenda de todo el equipo, disponibilidad y alta de personal' },
    ...activos.map((p) => ({ rol: 'profesional' as const, nombre: p.nombre, profId: p.id, detalle: `Solo su agenda · ${p.rol}`, foto: p.foto })),
  ]
  return (
    <div className="grid min-h-[100dvh] bg-hueso lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
      <div className="hidden p-6 lg:block">
        <div className="arco relative h-full overflow-hidden bg-verde">
          <motion.img
            src={img.interior}
            alt=""
            initial={{ scale: 1.08 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.6, ease: EASE }}
            className="absolute inset-0 h-full w-full object-cover object-[70%_50%]"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-verde/90 to-transparent p-10 pt-40 text-papel">
            <p className="max-w-[18ch] font-serif text-[44px] italic leading-[1.05]">El día del estudio, de un vistazo.</p>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[560px] flex-col justify-center px-6 py-12 sm:px-10">
        <div className="flex items-center gap-3">
          <Isotipo className="h-10 w-10 text-verde" />
          <div className="leading-tight">
            <p className="font-serif text-[22px] tracking-[0.18em]">KÜYEN</p>
            <p className="text-[12px] text-gris">Panel del estudio</p>
          </div>
        </div>
        <h1 className="mt-10 font-serif text-[44px] leading-[1.02]">Ingresar</h1>
        <p className="mt-2 text-gris">Elegí con qué perfil entrar. Cada rol ve solo lo que necesita.</p>

        <ul className="mt-8 grid gap-2.5">
          {perfiles.map((p, i) => (
            <motion.li key={p.profId ?? 'duena'} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.4, ease: EASE }}>
              <button
                onClick={() => onEntrar({ rol: p.rol, nombre: p.nombre, profId: p.profId })}
                className={`group flex w-full items-center gap-4 rounded-xl border p-4 text-left transition active:scale-[0.99] ${
                  p.rol === 'duena' ? 'border-verde bg-verde text-papel' : 'border-linea bg-papel hover:border-beige'
                }`}
              >
                {p.foto ? (
                  <img src={p.foto} alt="" className="arco h-12 w-10 object-cover" />
                ) : (
                  <span className="arco grid h-12 w-10 place-items-center bg-[#cbb27f] text-verde">
                    <Crown size={18} weight="bold" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{p.nombre}</span>
                  <span className={`block truncate text-[13px] ${p.rol === 'duena' ? 'text-papel/70' : 'text-gris'}`}>{p.detalle}</span>
                </span>
                <ArrowRight size={18} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
              </button>
            </motion.li>
          ))}
        </ul>
        <p className="mt-8 text-[13px] text-gris">
          Versión de prueba. En la versión final cada persona entra con su email y contraseña, y el rol se asigna desde Equipo.
        </p>
      </div>
    </div>
  )
}

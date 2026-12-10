import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, EyeSlash } from '@phosphor-icons/react'
import { img } from '../data'
import { ingresar, sesionVigente, type SesionPanel } from '../agenda'
import { Isotipo } from '../components/Marca'
import { Admin } from './Admin'

/* Panel del estudio: aplicación separada de la web de clientas.
   Cada persona entra con su cuenta y el rol define qué ve:
   administración ve agenda de todo el equipo, caja y equipo; una profesional, solo su agenda.
   En producción: Supabase Auth + tabla usuarios_panel (ver supabase/migrations/0002). */

const K_SESION = 'kuyen.sesion.v2'
const EASE = [0.16, 1, 0.3, 1] as const

function leerSesion(): SesionPanel | null {
  try {
    const raw = localStorage.getItem(K_SESION) ?? sessionStorage.getItem(K_SESION)
    const s = raw ? (JSON.parse(raw) as SesionPanel) : null
    return s && sesionVigente(s) ? s : null
  } catch {
    return null
  }
}

export function AppPanel() {
  const [sesion, setSesion] = useState<SesionPanel | null>(leerSesion)
  const entrar = (s: SesionPanel, recordar: boolean) => {
    try {
      ;(recordar ? localStorage : sessionStorage).setItem(K_SESION, JSON.stringify(s))
    } catch { /* sin almacenamiento */ }
    setSesion(s)
  }
  const salir = () => {
    try {
      localStorage.removeItem(K_SESION)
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

function Ingreso({ onEntrar }: { onEntrar: (s: SesionPanel, recordar: boolean) => void }) {
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [ver, setVer] = useState(false)
  const [recordar, setRecordar] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [sacudir, setSacudir] = useState(0)

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !clave) {
      setError('Completá tu email y tu contraseña.')
      setSacudir((n) => n + 1)
      return
    }
    setCargando(true)
    setError(null)
    const [r] = await Promise.all([ingresar(email, clave), new Promise((ok) => setTimeout(ok, 500))])
    setCargando(false)
    if ('error' in r) {
      setError(r.error)
      setSacudir((n) => n + 1)
      return
    }
    onEntrar(r, recordar)
  }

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

      <div className="mx-auto flex w-full max-w-[480px] flex-col justify-center px-6 py-12 sm:px-10">
        <div className="flex items-center gap-3">
          <Isotipo className="h-10 w-10 text-verde" />
          <div className="leading-tight">
            <p className="font-serif text-[22px] tracking-[0.18em]">KÜYEN</p>
            <p className="text-[12px] text-gris">Panel del estudio</p>
          </div>
        </div>
        <h1 className="mt-10 font-serif text-[44px] leading-[1.02]">Ingresar</h1>
        <p className="mt-2 text-gris">Entrá con tu cuenta. Vas a ver lo que corresponde a tu rol.</p>

        <motion.form
          key={sacudir}
          animate={sacudir ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
          transition={{ duration: 0.4 }}
          onSubmit={enviar}
          noValidate
          className="mt-8 grid gap-5"
        >
          <div className="grid gap-2">
            <label htmlFor="l-email" className="text-[14px] font-medium">Email</label>
            <input
              id="l-email"
              type="email"
              autoComplete="username"
              inputMode="email"
              className="campo"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!error}
              autoFocus
            />
          </div>
          <div className="grid gap-2">
            <label htmlFor="l-clave" className="text-[14px] font-medium">Contraseña</label>
            <div className="relative">
              <input
                id="l-clave"
                type={ver ? 'text' : 'password'}
                autoComplete="current-password"
                className="campo pr-12"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? 'l-error' : undefined}
              />
              <button
                type="button"
                onClick={() => setVer((v) => !v)}
                className="absolute inset-y-0 right-1 grid w-11 place-items-center text-gris hover:text-tinta"
                aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {ver ? <EyeSlash size={18} weight="bold" /> : <Eye size={18} weight="bold" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {error && (
              <motion.p
                id="l-error"
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden rounded-md bg-rojo-bg px-4 py-3 text-[14px] text-rojo"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px]">
            <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} className="h-5 w-5 accent-[#34432f]" />
            Mantener la sesión iniciada en este dispositivo
          </label>

          <button type="submit" className="btn-primario min-h-[52px]" disabled={cargando}>
            {cargando ? 'Ingresando…' : 'Ingresar'}
          </button>
          <p className="text-center text-[13px] text-gris">¿Olvidaste tu contraseña? Pedile a la administración que te asigne una nueva desde Equipo.</p>
        </motion.form>

        <div className="mt-10 rounded-xl border border-dashed border-linea p-4 text-[13px] text-gris">
          <p className="font-medium text-tinta">Cuentas de prueba</p>
          <p className="mt-1">Dueña: carolina@kuyen.com (atiende y administra)</p>
          <p>Recepción y caja: julieta@kuyen.com</p>
          <p>Administración: admin@kuyen.com</p>
          <p>Profesional: lucia@kuyen.com (también sofia, valentina, camila)</p>
          <p>Contraseña de todas: kuyen2026</p>
        </div>
      </div>
    </div>
  )
}

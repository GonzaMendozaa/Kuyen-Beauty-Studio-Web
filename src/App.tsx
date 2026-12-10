import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Nav } from './components/Nav'
import { Pie } from './components/Pie'
import { Inicio } from './pages/Inicio'
import { Reservar } from './pages/Reservar'
import { MisTurnos } from './pages/MisTurnos'
import { Admin } from './pages/Admin'

export type Ruta = 'inicio' | 'reservar' | 'mis-turnos' | 'admin'
const RUTAS: Ruta[] = ['inicio', 'reservar', 'mis-turnos', 'admin']

// Rutas por hash simple (#reservar) para que funcione en cualquier hosting estático.
// Un hash que no es ruta (#servicios, #contacto) es un ancla dentro del inicio.
function leerHash(): { ruta: Ruta; ancla: string | null } {
  const h = window.location.hash.replace('#', '')
  if ((RUTAS as string[]).includes(h)) return { ruta: h as Ruta, ancla: null }
  return { ruta: 'inicio', ancla: h || null }
}

export default function App() {
  const [{ ruta, ancla }, setEstado] = useState(leerHash)
  const [servicioInicial, setServicioInicial] = useState<string | null>(null)

  useEffect(() => {
    const f = () => setEstado(leerHash())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  useEffect(() => {
    if (ruta === 'inicio' && ancla) {
      const t = setTimeout(() => document.getElementById(ancla)?.scrollIntoView({ behavior: 'smooth' }), 60)
      return () => clearTimeout(t)
    }
    window.scrollTo({ top: 0 })
  }, [ruta, ancla])

  const reservarServicio = (id: string) => {
    setServicioInicial(id)
    window.location.hash = 'reservar'
  }

  return (
    <div className="grano flex min-h-[100dvh] flex-col">
      {ruta !== 'reservar' && ruta !== 'admin' && <Nav ruta={ruta} />}
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={ruta}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            {ruta === 'inicio' && <Inicio onReservar={reservarServicio} />}
            {ruta === 'reservar' && (
              <Reservar servicioInicial={servicioInicial} onListo={() => setServicioInicial(null)} />
            )}
            {ruta === 'mis-turnos' && <MisTurnos />}
            {ruta === 'admin' && <Admin />}
          </motion.div>
        </AnimatePresence>
      </main>
      {ruta !== 'reservar' && ruta !== 'admin' && <Pie />}
    </div>
  )
}

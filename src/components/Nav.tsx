import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { List, X } from '@phosphor-icons/react'
import { Logotipo } from './Marca'
import type { Ruta } from '../App'
import { esPropio, isoLocal, useTurnos } from '../agenda'

const links: { href: string; label: string; ruta?: Ruta }[] = [
  { href: '#inicio', label: 'Inicio', ruta: 'inicio' },
  { href: '#servicios', label: 'Servicios' },
  { href: '#espacio', label: 'El espacio' },
  { href: '#mis-turnos', label: 'Mis turnos', ruta: 'mis-turnos' },
]

export function Nav({ ruta }: { ruta: Ruta }) {
  const [abierto, setAbierto] = useState(false)
  const [scroll, setScroll] = useState(false)
  const { turnos } = useTurnos()
  const hoy = isoLocal(new Date())
  const proximos = turnos.filter((t) => esPropio(t) && t.estado === 'confirmado' && t.fecha >= hoy).length

  useEffect(() => {
    const el = document.getElementById('centinela-nav')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setScroll(!e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => setAbierto(false), [ruta])

  return (
    <>
      <div id="centinela-nav" className="absolute top-0 h-2 w-full" aria-hidden="true" />
      <header
        className={`sticky top-0 z-40 transition-colors duration-300 ${
          scroll || abierto ? 'border-b border-linea bg-hueso/85 backdrop-blur-md' : 'border-b border-transparent'
        }`}
      >
        <nav className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 md:px-8" aria-label="Principal">
          <a href="#inicio" aria-label="Küyen Beauty Studio, inicio">
            <Logotipo />
          </a>
          <ul className="hidden items-center gap-8 md:flex">
            {links.map((l) => {
              const activo = l.ruta === ruta && ruta !== 'inicio'
              return (
                <li key={l.href}>
                  <a
                    href={l.href}
                    className={`relative py-2 text-[15px] transition-colors ${activo ? 'text-tinta' : 'text-gris hover:text-tinta'}`}
                    aria-current={activo ? 'page' : undefined}
                  >
                    {l.label}
                    {l.ruta === 'mis-turnos' && proximos > 0 && (
                      <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-salvia px-1 text-[11px] font-medium text-salvia-tx">
                        {proximos}
                      </span>
                    )}
                    {activo && <motion.span layoutId="subrayado" className="absolute -bottom-0.5 left-0 h-px w-full bg-dorado" />}
                  </a>
                </li>
              )
            })}
          </ul>
          <div className="flex items-center gap-2">
            <a href="#reservar" className="btn-primario hidden sm:inline-flex">
              Reservar turno
            </a>
            <button
              className="grid h-11 w-11 place-items-center rounded-md text-tinta md:hidden"
              onClick={() => setAbierto((v) => !v)}
              aria-expanded={abierto}
              aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            >
              {abierto ? <X size={22} weight="bold" /> : <List size={22} weight="bold" />}
            </button>
          </div>
        </nav>
        <AnimatePresence>
          {abierto && (
            <motion.ul
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="border-t border-linea px-5 pb-6 pt-2 md:hidden"
            >
              {[...links, { href: '#reservar', label: 'Reservar turno' }].map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={() => setAbierto(false)} className="block border-b border-linea py-4 font-serif text-2xl">
                    {l.label}
                  </a>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </header>
    </>
  )
}

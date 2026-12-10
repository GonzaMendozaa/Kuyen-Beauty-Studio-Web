import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react'

/* Secciones "pin and scrub": quedan fijas en pantalla mientras el scroll avanza la animación.
   Sin librerías extra: position sticky + useScroll de motion. Con "reducir movimiento" se ven quietas y completas. */

/* ---------- Texto que se ilumina palabra por palabra ---------- */
function Palabra({ children, progreso, desde, hasta }: { children: ReactNode; progreso: MotionValue<number>; desde: number; hasta: number }) {
  const opacity = useTransform(progreso, [desde, hasta], [0.14, 1])
  const color = useTransform(progreso, [desde, hasta], ['#6e695f', '#23291f'])
  return (
    <motion.span style={{ opacity, color }} className="inline">
      {children}{' '}
    </motion.span>
  )
}

export function TextoQueSeIlumina({ texto, destacadas = [], arriba, abajo }: { texto: string; destacadas?: string[]; arriba?: ReactNode; abajo?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const quieto = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const palabras = texto.split(' ')
  const n = palabras.length
  return (
    <section ref={ref} className={quieto ? 'relative' : 'relative h-[260vh]'}>
      <div className={`${quieto ? '' : 'sticky top-0 h-[100dvh]'} flex items-center`}>
        <div className="mx-auto w-full max-w-[1100px] px-5 py-20 md:px-8">
          {arriba}
          <p className="mt-6 font-serif text-[34px] leading-[1.15] tracking-[-0.01em] sm:text-[44px] md:text-[60px]" aria-label={texto}>
            <span aria-hidden="true">
              {palabras.map((p, i) => {
                const limpia = p.replace(/[.,]/g, '')
                const texto = destacadas.includes(limpia) ? <em className="text-madera">{p}</em> : p
                if (quieto) return <span key={i}>{texto} </span>
                // la iluminación ocupa del 5% al 85% del recorrido, para que al final quede un respiro con todo encendido
                const desde = 0.05 + (i / n) * 0.8
                return (
                  <Palabra key={i} progreso={scrollYProgress} desde={desde} hasta={desde + 0.8 / n + 0.02}>
                    {texto}
                  </Palabra>
                )
              })}
            </span>
          </p>
          {abajo}
        </div>
      </div>
    </section>
  )
}

/* ---------- Foto que crece desde un arco hasta ocupar la pantalla ---------- */
export function FotoQueCrece({ src, alt, children }: { src: string; alt: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const quieto = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  // de un arco chico en el centro a la pantalla completa
  const lado = useTransform(scrollYProgress, [0, 0.6], [30, 0])
  const vert = useTransform(scrollYProgress, [0, 0.6], [16, 0])
  const radio = useTransform(scrollYProgress, [0, 0.6], [400, 0])
  const clipPath = useTransform([vert, lado, radio] as MotionValue<number>[], ([v, l, r]) => `inset(${v}% ${l}% ${v}% ${l}% round ${r}px ${r}px 24px 24px)`)
  const escala = useTransform(scrollYProgress, [0, 1], [1.3, 1])
  const textoOp = useTransform(scrollYProgress, [0.55, 0.8], [0, 1])
  const textoY = useTransform(scrollYProgress, [0.55, 0.8], [40, 0])
  const velo = useTransform(scrollYProgress, [0.45, 0.8], [0, 0.55])

  if (quieto)
    return (
      <div className="relative h-[80vh] overflow-hidden">
        <img src={src} alt={alt} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-tinta/50" />
        <div className="absolute inset-0 flex items-end">{children}</div>
      </div>
    )
  return (
    <section ref={ref} className="relative h-[240vh]">
      <div className="sticky top-0 h-[100dvh] overflow-hidden">
        <motion.div style={{ clipPath }} className="absolute inset-0">
          <motion.img src={src} alt={alt} style={{ scale: escala }} className="h-full w-full object-cover" />
          <motion.div style={{ opacity: velo }} className="absolute inset-0 bg-tinta" />
        </motion.div>
        <motion.div style={{ opacity: textoOp, y: textoY }} className="absolute inset-0 flex items-end">
          {children}
        </motion.div>
      </div>
    </section>
  )
}

/* ---------- Galería que avanza de costado mientras se baja ---------- */
export function GaleriaHorizontal({ children, encabezado }: { children: ReactNode; encabezado?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const fila = useRef<HTMLDivElement>(null)
  const quieto = useReducedMotion()
  const [distancia, setDistancia] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -distancia])
  const barra = useTransform(scrollYProgress, [0, 1], [0, 1])

  useLayoutEffect(() => {
    const medir = () => {
      if (fila.current) setDistancia(Math.max(0, fila.current.scrollWidth - window.innerWidth))
    }
    medir()
    const ro = new ResizeObserver(medir)
    if (fila.current) ro.observe(fila.current)
    window.addEventListener('resize', medir)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', medir)
    }
  }, [])

  if (quieto)
    return (
      <div>
        {encabezado}
        <div className="no-scrollbar overflow-x-auto">{<div className="flex w-max">{children}</div>}</div>
      </div>
    )
  return (
    // el alto define cuánto hay que bajar para recorrer toda la fila
    <section ref={ref} className="relative" style={{ height: `calc(100dvh + ${distancia}px)` }}>
      <div className="sticky top-0 flex h-[100dvh] flex-col justify-center overflow-hidden">
        {encabezado}
        <motion.div ref={fila} style={{ x }} className="flex w-max will-change-transform">
          {children}
        </motion.div>
        <div className="mx-auto mt-8 h-px w-full max-w-[1240px] px-5 md:px-8" aria-hidden="true">
          <div className="h-px w-full max-w-[280px] overflow-hidden bg-linea">
            <motion.div className="h-full origin-left bg-verde" style={{ scaleX: barra }} />
          </div>
        </div>
      </div>
    </section>
  )
}

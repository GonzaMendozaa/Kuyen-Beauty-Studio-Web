import { useEffect, useRef, useState, type ReactNode } from 'react'
import { animate, motion, useInView, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue, type TargetAndTransition } from 'motion/react'

/* Piezas de movimiento compartidas por la web y el panel.
   Todas respetan "reducir movimiento" del sistema (MotionConfig reducedMotion="user" + chequeos propios). */

const EASE = [0.16, 1, 0.3, 1] as const

/** Título que aparece palabra por palabra, cada una subiendo desde abajo de una máscara. */
export function TextoRevelado({ children, className = '', delay = 0, como = 'h1' }: { children: string; className?: string; delay?: number; como?: 'h1' | 'h2' | 'p' | 'span' }) {
  const Tag = motion[como]
  const palabras = children.split(' ')
  return (
    <Tag className={className} initial="oculto" whileInView="visible" viewport={{ once: true, margin: '-40px' }} aria-label={children}>
      {palabras.map((p, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom" aria-hidden="true">
          <motion.span
            className="inline-block"
            variants={{ oculto: { y: '105%' }, visible: { y: 0, transition: { delay: delay + i * 0.06, duration: 0.8, ease: EASE } } }}
          >
            {p}
            {i < palabras.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  )
}

/** Cuenta desde 0 hasta el número que hay dentro del texto ("$ 138.300", "9 de 12", "45%"). Mantiene el formato. */
export function Contador({ valor, className = '' }: { valor: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const visto = useInView(ref, { once: true })
  const quieto = useReducedMotion()
  // las horas (19:30) no se cuentan: se muestran tal cual
  const m = /\d:\d/.test(valor) ? null : valor.match(/\d[\d.]*/)
  const objetivo = m ? Number(m[0].replace(/\./g, '')) : NaN
  const previo = useRef(0)
  const [n, setN] = useState(quieto || !m ? objetivo : 0)

  useEffect(() => {
    if (!m || quieto || !visto || Number.isNaN(objetivo)) {
      setN(objetivo)
      return
    }
    const ctrl = animate(previo.current, objetivo, {
      duration: previo.current === 0 ? 1.1 : 0.5,
      ease: EASE,
      onUpdate: (v) => setN(Math.round(v)),
    })
    previo.current = objetivo
    return () => ctrl.stop()
  }, [objetivo, visto, quieto]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!m || Number.isNaN(objetivo)) return <span className={className}>{valor}</span>
  const conPuntos = m[0].includes('.') || objetivo >= 1000
  const txt = conPuntos ? n.toLocaleString('es-AR') : String(n)
  return (
    <span ref={ref} className={`[font-variant-numeric:lining-nums_tabular-nums] ${className}`} aria-label={valor}>
      <span aria-hidden="true">{valor.slice(0, m.index)}{txt}{valor.slice((m.index ?? 0) + m[0].length)}</span>
    </span>
  )
}

/** Banda de texto que se desplaza sola, sin fin. Se acelera un poco con el scroll. */
export function Marquesina({ items, separador }: { items: string[]; separador: ReactNode }) {
  const quieto = useReducedMotion()
  const fila = (
    <div className="flex shrink-0 items-center gap-8 pr-8">
      {items.map((t) => (
        <span key={t} className="flex items-center gap-8 whitespace-nowrap">
          <span>{t}</span>
          {separador}
        </span>
      ))}
    </div>
  )
  return (
    <div className="overflow-hidden" aria-hidden="true">
      <motion.div
        className="flex w-max"
        animate={quieto ? undefined : { x: ['0%', '-50%'] }}
        transition={{ duration: Math.max(18, items.length * 6), ease: 'linear', repeat: Infinity }}
      >
        {fila}
        {fila}
      </motion.div>
    </div>
  )
}

/** Línea fina arriba de todo que muestra cuánto se leyó de la página. */
export function ProgresoLectura() {
  const { scrollYProgress } = useScroll()
  const x = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  return <motion.div style={{ scaleX: x }} className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-dorado" aria-hidden="true" />
}

/** Desplazamiento vertical suave según el scroll (parallax) para una imagen dentro de su marco. */
export function useParallax(ref: React.RefObject<HTMLElement | null>, rango = 40): MotionValue<number> {
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  return useTransform(scrollYProgress, [0, 1], [-rango, rango])
}

/** Foto que se descubre desde abajo, como un arco que se abre, y después flota con el scroll. */
export function FotoViva({ src, alt, className = '', delay = 0, rango = 30, alMontar = false }: { src: string; alt: string; className?: string; delay?: number; rango?: number; alMontar?: boolean }) {
  // en el héroe se anima apenas carga; más abajo, cuando entra en pantalla
  const cuando = (v: TargetAndTransition) => (alMontar ? { animate: v } : { whileInView: v, viewport: { once: true, margin: '-40px' } })
  const ref = useRef<HTMLDivElement>(null)
  const y = useParallax(ref, rango)
  return (
    <motion.div
      ref={ref}
      className={`relative overflow-hidden bg-beige ${className}`}
      initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
      {...cuando({ clipPath: 'inset(0% 0% 0% 0%)' })}
      transition={{ duration: 1.1, delay, ease: EASE }}
    >
      <motion.img
        src={src}
        alt={alt}
        loading="lazy"
        style={{ y }}
        initial={{ scale: rango ? 1.25 : 1.08 }}
        {...cuando({ scale: rango ? 1.12 : 1 })}
        transition={{ duration: 1.6, delay, ease: EASE }}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </motion.div>
  )
}

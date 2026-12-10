/** Isotipo: luna creciente sobre ramas de olivo, como el logo del estudio. */
export function Isotipo({ className = '', color = 'currentColor' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none">
      <path d="M36 9.5a8.5 8.5 0 1 0 6 14.6A10 10 0 0 1 36 9.5z" fill={color} />
      <g stroke={color} strokeWidth="1.6" strokeLinecap="round">
        <path d="M32 58V30" />
        <path d="M32 52c-6-1-12-6-14-13M32 52c6-1 12-6 14-13" />
      </g>
      <g fill={color}>
        {[
          [24, 46, -40], [20, 40, -55], [18, 34, -75],
          [40, 46, 40], [44, 40, 55], [46, 34, 75],
          [28, 38, -20], [36, 38, 20], [32, 32, 0],
        ].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx="2.3" ry="5" transform={`rotate(${r} ${x} ${y})`} opacity={i > 5 ? 0.85 : 1} />
        ))}
      </g>
    </svg>
  )
}

export function Logotipo({ claro = false }: { claro?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Isotipo className={`h-9 w-9 ${claro ? 'text-[#cbb27f]' : 'text-verde'}`} />
      <span className="leading-none">
        <span className={`block font-serif text-[22px] tracking-[0.18em] ${claro ? 'text-papel' : 'text-tinta'}`}>KÜYEN</span>
        <span className={`mt-1 block text-[10px] tracking-[0.32em] ${claro ? 'text-[#cbb27f]' : 'text-dorado'}`}>BEAUTY STUDIO</span>
      </span>
    </span>
  )
}

/** Ramita dibujada a línea, para acompañar secciones. */
export function Ramita({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 160" className={className} fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
      <path d="M60 158C58 110 64 60 92 6" />
      {[[62, 130, -1], [61, 108, 1], [63, 86, -1], [67, 64, 1], [74, 44, -1], [82, 26, 1]].map(([x, y, s], i) => (
        <path key={i} d={`M${x} ${y}c${s * 18} -6 ${s * 30} -20 ${s * 32} -34c${s * -16} 4 ${s * -30} 16 ${s * -32} 34z`} />
      ))}
    </svg>
  )
}

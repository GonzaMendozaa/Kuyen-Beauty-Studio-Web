import { useCallback, useEffect, useState } from 'react'
import { DIAS_RESERVABLES, PASO_MINUTOS, horarios, profesionales, servicios, type Servicio } from './data'

export interface Turno {
  id: string
  servicioId: string
  profesionalId?: string
  fecha: string // YYYY-MM-DD (local)
  hora: string // HH:MM
  nombre: string
  telefono: string
  email: string
  notas: string
  creado: number
  estado: 'confirmado' | 'cancelado'
}

const KEY = 'kuyen.turnos.v1'

/* ---------- fechas locales (sin toISOString) ---------- */
export const pad = (n: number) => String(n).padStart(2, '0')
export const isoLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const desdeIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const aMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
export const aHora = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`

export const fechaLarga = (iso: string) => {
  const t = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(desdeIso(iso))
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/* ---------- persistencia ---------- */
function leer(): Turno[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Turno[]) : []
  } catch {
    return []
  }
}
function guardar(t: Turno[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(t))
  } catch {
    /* almacenamiento no disponible: la sesión sigue funcionando en memoria */
  }
}

let memoria: Turno[] = leer()
const oyentes = new Set<() => void>()
const emitir = () => oyentes.forEach((f) => f())

export function useTurnos() {
  const [turnos, setTurnos] = useState<Turno[]>(memoria)
  useEffect(() => {
    const f = () => setTurnos([...memoria])
    oyentes.add(f)
    return () => {
      oyentes.delete(f)
    }
  }, [])

  const agregar = useCallback((t: Omit<Turno, 'id' | 'creado' | 'estado'>) => {
    const nuevo: Turno = { ...t, id: Math.random().toString(36).slice(2, 10), creado: Date.now(), estado: 'confirmado' }
    memoria = [...memoria, nuevo]
    guardar(memoria)
    emitir()
    return nuevo
  }, [])

  const cancelar = useCallback((id: string) => {
    memoria = memoria.map((t) => (t.id === id ? { ...t, estado: 'cancelado' as const } : t))
    guardar(memoria)
    emitir()
  }, [])

  return { turnos, agregar, cancelar }
}

/* ---------- disponibilidad ----------
   Simula la agenda del estudio: turnos ya tomados por otras clientas (deterministas por fecha)
   más los reservados en este navegador. En producción esto viene del backend. */
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function ocupadosSimulados(fecha: string, profId: string): Array<[number, number]> {
  const dia = desdeIso(fecha).getDay()
  const h = horarios[dia]
  if (!h) return []
  const abre = aMin(h.abre)
  const cierra = aMin(h.cierra)
  const res: Array<[number, number]> = []
  let seed = hash(fecha + profId)
  const cant = 2 + (seed % 4)
  for (let i = 0; i < cant; i++) {
    seed = hash(fecha + profId + i)
    const slots = (cierra - abre) / PASO_MINUTOS
    const ini = abre + (seed % slots) * PASO_MINUTOS
    const dur = [30, 60, 60, 90][seed % 4]
    res.push([ini, ini + dur])
  }
  return res
}

/** Profesionales que hacen este servicio. */
export const profesionalesDe = (s: Servicio) => profesionales.filter((p) => p.categorias.includes(s.categoria))

function libresDe(fecha: string, servicio: Servicio, turnos: Turno[], profId: string, ahora: Date): string[] {
  const dia = desdeIso(fecha).getDay()
  const h = horarios[dia]
  if (!h) return []
  const abre = aMin(h.abre)
  const cierra = aMin(h.cierra)
  const ocupados = [
    ...ocupadosSimulados(fecha, profId),
    ...turnos
      .filter((t) => t.fecha === fecha && t.estado === 'confirmado' && (t.profesionalId ?? profId) === profId)
      .map((t): [number, number] => {
        const s = servicios.find((x) => x.id === t.servicioId)
        const ini = aMin(t.hora)
        return [ini, ini + (s?.duracion ?? 60)]
      }),
  ]
  const esHoy = fecha === isoLocal(ahora)
  const minimo = esHoy ? ahora.getHours() * 60 + ahora.getMinutes() + 60 : 0
  const libres: string[] = []
  for (let m = abre; m + servicio.duracion <= cierra; m += PASO_MINUTOS) {
    if (m < minimo) continue
    const fin = m + servicio.duracion
    if (ocupados.some(([a, b]) => m < b && fin > a)) continue
    libres.push(aHora(m))
  }
  return libres
}

/** Horarios libres para una profesional, o para cualquiera que haga el servicio si profId es null. */
export function horariosLibres(fecha: string, servicio: Servicio, turnos: Turno[], profId: string | null = null, ahora = new Date()): string[] {
  const ids = profId ? [profId] : profesionalesDe(servicio).map((p) => p.id)
  const set = new Set<string>()
  ids.forEach((id) => libresDe(fecha, servicio, turnos, id, ahora).forEach((h) => set.add(h)))
  return [...set].sort()
}

/** Para "primera disponible": qué profesional atiende en ese horario. */
export function asignarProfesional(fecha: string, hora: string, servicio: Servicio, turnos: Turno[]) {
  return profesionalesDe(servicio).find((p) => libresDe(fecha, servicio, turnos, p.id, new Date()).includes(hora)) ?? null
}

export function diasReservables(hoy = new Date()) {
  const ini = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const fin = new Date(ini)
  fin.setDate(fin.getDate() + DIAS_RESERVABLES)
  return { ini, fin }
}

/** Primer turno libre desde ahora, para el aviso del inicio. */
export function proximoLibre(servicio: Servicio, turnos: Turno[]) {
  const { ini } = diasReservables()
  for (let i = 0; i < 14; i++) {
    const d = new Date(ini)
    d.setDate(d.getDate() + i)
    const f = isoLocal(d)
    const l = horariosLibres(f, servicio, turnos)
    if (l.length) return { fecha: f, hora: l[0] }
  }
  return null
}

import { useCallback, useSyncExternalStore } from 'react'
import { DIAS_RESERVABLES, PASO_MINUTOS, horarios, profesionalesIniciales, servicios, type Profesional, type Servicio } from './data'

/* Agenda del estudio: turnos + personal en un único almacén.
   Hoy persiste en localStorage; en producción estas funciones pasan a Supabase
   (ver docs/stack-recomendado.md) sin tocar las pantallas. */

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
  /** web = reservado por la clienta en este dispositivo; demo = agenda de ejemplo; estudio = cargado por el equipo */
  origen?: 'web' | 'demo' | 'estudio'
}

const K_TURNOS = 'kuyen.turnos.v1'
const K_PERSONAL = 'kuyen.personal.v1'
const K_DEMO = 'kuyen.demo.v1'

/* ---------- fechas locales (sin toISOString) ---------- */
export const pad = (n: number) => String(n).padStart(2, '0')
export const isoLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const desdeIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const sumarDias = (iso: string, n: number) => {
  const d = desdeIso(iso)
  d.setDate(d.getDate() + n)
  return isoLocal(d)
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

export const duracionDe = (t: Turno) => servicios.find((s) => s.id === t.servicioId)?.duracion ?? 60
export const esPropio = (t: Turno) => !t.origen || t.origen === 'web'

/* ---------- persistencia ---------- */
function leer<T>(k: string, def: T): T {
  try {
    const raw = localStorage.getItem(k)
    return raw ? (JSON.parse(raw) as T) : def
  } catch {
    return def
  }
}
function escribir(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* sin almacenamiento: sigue en memoria */
  }
}

interface Estado {
  turnos: Turno[]
  personal: Profesional[]
}

let estado: Estado = {
  turnos: leer<Turno[]>(K_TURNOS, []),
  personal: leer<Profesional[]>(K_PERSONAL, profesionalesIniciales).map((p) => ({
    ...p,
    dias: p.dias ?? [1, 2, 3, 4, 5, 6],
    activo: p.activo ?? true,
  })),
}
const oyentes = new Set<() => void>()
function set(n: Partial<Estado>) {
  estado = { ...estado, ...n }
  if (n.turnos) escribir(K_TURNOS, estado.turnos)
  if (n.personal) escribir(K_PERSONAL, estado.personal)
  oyentes.forEach((f) => f())
}
const suscribir = (f: () => void) => {
  oyentes.add(f)
  return () => {
    oyentes.delete(f)
  }
}

export const nuevoId = () => Math.random().toString(36).slice(2, 10)

/* ---------- hook ---------- */
export function useAgenda() {
  const e = useSyncExternalStore(suscribir, () => estado)

  const agregar = useCallback((t: Omit<Turno, 'id' | 'creado' | 'estado'>) => {
    const nuevo: Turno = { origen: 'web', ...t, id: nuevoId(), creado: Date.now(), estado: 'confirmado' }
    set({ turnos: [...estado.turnos, nuevo] })
    return nuevo
  }, [])
  const cancelar = useCallback((id: string) => {
    set({ turnos: estado.turnos.map((t) => (t.id === id ? { ...t, estado: 'cancelado' as const } : t)) })
  }, [])
  const guardarProfesional = useCallback((p: Profesional) => {
    const existe = estado.personal.some((x) => x.id === p.id)
    set({ personal: existe ? estado.personal.map((x) => (x.id === p.id ? p : x)) : [...estado.personal, p] })
  }, [])
  const cambiarActivo = useCallback((id: string, activo: boolean) => {
    set({ personal: estado.personal.map((x) => (x.id === id ? { ...x, activo } : x)) })
  }, [])

  return {
    turnos: e.turnos,
    personal: e.personal,
    activos: e.personal.filter((p) => p.activo),
    agregar,
    cancelar,
    guardarProfesional,
    cambiarActivo,
  }
}
/** Alias usado por las pantallas de clienta. */
export const useTurnos = useAgenda

/* ---------- disponibilidad ---------- */
export const profesionalesDe = (s: Servicio) => estado.personal.filter((p) => p.activo && p.categorias.includes(s.categoria))

const trabaja = (p: Profesional, fecha: string) => p.dias.includes(desdeIso(fecha).getDay())

function libresDe(fecha: string, servicio: Servicio, profId: string, ahora: Date): string[] {
  const p = estado.personal.find((x) => x.id === profId)
  const h = horarios[desdeIso(fecha).getDay()]
  if (!p || !p.activo || !h || !trabaja(p, fecha)) return []
  const abre = aMin(h.abre)
  const cierra = aMin(h.cierra)
  const ocupados = estado.turnos
    .filter((t) => t.fecha === fecha && t.estado === 'confirmado' && t.profesionalId === profId)
    .map((t): [number, number] => [aMin(t.hora), aMin(t.hora) + duracionDe(t)])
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

/** Horarios libres con una profesional, o con cualquiera que haga el servicio si profId es null. */
export function horariosLibres(fecha: string, servicio: Servicio, profId: string | null = null, ahora = new Date()): string[] {
  const ids = profId ? [profId] : profesionalesDe(servicio).map((p) => p.id)
  const set = new Set<string>()
  ids.forEach((id) => libresDe(fecha, servicio, id, ahora).forEach((x) => set.add(x)))
  return [...set].sort()
}

/** Para "Cualquiera": quién atiende en ese horario. */
export function asignarProfesional(fecha: string, hora: string, servicio: Servicio) {
  return profesionalesDe(servicio).find((p) => libresDe(fecha, servicio, p.id, new Date()).includes(hora)) ?? null
}

export function diasReservables(hoy = new Date()) {
  const ini = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const fin = new Date(ini)
  fin.setDate(fin.getDate() + DIAS_RESERVABLES)
  return { ini, fin }
}

/** Primer turno libre desde ahora, para el aviso del inicio. */
export function proximoLibre(servicio: Servicio) {
  const hoy = isoLocal(new Date())
  for (let i = 0; i < 14; i++) {
    const f = sumarDias(hoy, i)
    const l = horariosLibres(f, servicio)
    if (l.length) return { fecha: f, hora: l[0] }
  }
  return null
}

/** Minutos ocupados / minutos trabajables de una profesional en un día (0 a 1). null si no trabaja. */
export function ocupacion(profId: string, fecha: string): number | null {
  const p = estado.personal.find((x) => x.id === profId)
  const h = horarios[desdeIso(fecha).getDay()]
  if (!p || !h || !trabaja(p, fecha)) return null
  const total = aMin(h.cierra) - aMin(h.abre)
  const usados = estado.turnos
    .filter((t) => t.fecha === fecha && t.estado === 'confirmado' && t.profesionalId === profId)
    .reduce((acc, t) => acc + duracionDe(t), 0)
  return Math.min(1, usados / total)
}

/* ---------- agenda de ejemplo ----------
   Se genera una sola vez para que el panel del estudio y la reserva muestren la misma ocupación. */
const CLIENTAS = [
  ['Agustina Ferreyra', '11 5234-8817'], ['Micaela Benítez', '11 6612-0394'], ['Rocío Paz', '11 4478-2350'],
  ['Florencia Godoy', '11 3391-7726'], ['Julieta Arce', '11 5870-1143'], ['Belén Sosa', '11 6025-4489'],
  ['Carolina Méndez', '11 4183-9902'], ['Antonella Ríos', '11 3746-5518'], ['Pilar Ledesma', '11 5509-2267'],
  ['Milagros Acosta', '11 6338-7054'], ['Guadalupe Vera', '11 4921-6630'], ['Natalia Correa', '11 5162-3398'],
]

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function sembrarDemo() {
  if (leer<boolean>(K_DEMO, false)) return
  const hoy = isoLocal(new Date())
  const nuevos: Turno[] = []
  const pasado = new Date(0)
  for (let i = 0; i < 21; i++) {
    const fecha = sumarDias(hoy, i)
    for (const p of estado.personal.filter((x) => x.activo)) {
      const cant = 2 + (hash(fecha + p.id) % 4)
      for (let k = 0; k < cant; k++) {
        const r = hash(fecha + p.id + k)
        const opciones = servicios.filter((s) => p.categorias.includes(s.categoria))
        const s = opciones[r % opciones.length]
        // se calcula sin el margen de "hoy" para que haya turnos también en horas ya pasadas
        estado = { ...estado, turnos: [...estado.turnos, ...nuevos.splice(0)] }
        const libres = libresDe(fecha, s, p.id, pasado)
        if (!libres.length) continue
        const hora = libres[(r >>> 3) % libres.length]
        const [nombre, telefono] = CLIENTAS[(r >>> 5) % CLIENTAS.length]
        nuevos.push({
          id: nuevoId(), servicioId: s.id, profesionalId: p.id, fecha, hora, nombre, telefono,
          email: '', notas: '', creado: Date.now(), estado: 'confirmado', origen: 'demo',
        })
      }
    }
  }
  set({ turnos: [...estado.turnos, ...nuevos] })
  escribir(K_DEMO, true)
}
sembrarDemo()

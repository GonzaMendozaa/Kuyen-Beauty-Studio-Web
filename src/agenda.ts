import { useCallback, useSyncExternalStore } from 'react'
import {
  _usarCatalogo, categorias, categoriasIniciales, cuentaAdminInicial, COMISION_POR_DEFECTO, DIAS_RESERVABLES, PASO_MINUTOS, horarios,
  profesionalesIniciales, servicios, serviciosIniciales, type Categoria, type MedioPago, type Profesional, type Servicio,
} from './data'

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
  /** cobro registrado en caja */
  cobro?: Cobro
  /** la clienta no vino */
  ausente?: boolean
}

export interface Extra {
  desc: string
  monto: number
}

export interface Cobro {
  /** precio del servicio reservado */
  monto: number
  /** lo que se sumó durante el turno */
  extras: Extra[]
  medio: MedioPago
  /** con "otro" medio: qué fue (QR, gift card, canje…) para que quede aclarado */
  detalleMedio?: string
  propina: number
  ts: number
  /** transferencia confirmada en la cuenta del estudio */
  verificado?: boolean
}

/** Servicio + extras (sin propina). */
export const totalCobro = (c: Cobro) => c.monto + c.extras.reduce((a, x) => a + x.monto, 0)

export interface Cierre {
  ts: number
  por: string
  /** efectivo contado en el arqueo al cerrar (si se contó) */
  contado?: number
}

const K_TURNOS = 'kuyen.turnos.v1'
const K_PERSONAL = 'kuyen.personal.v1'
const K_DEMO = 'kuyen.demo.v1'
const K_CIERRES = 'kuyen.cierres.v1'
const K_CATALOGO = 'kuyen.catalogo.v1'
const K_COBROS_DEMO = 'kuyen.cobros-demo.v2'
const K_HIST_DEMO = 'kuyen.historial-demo.v1'
const K_PAGOS = 'kuyen.pagos.v1'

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
  cierres: Record<string, Cierre>
  categorias: Categoria[]
  servicios: Servicio[]
  /** cómo se le paga a cada profesional su liquidación, por día: pagos[fecha][profId] */
  pagos: Record<string, Record<string, MedioPago>>
}

const catalogoGuardado = leer<{ categorias: Categoria[]; servicios: Servicio[] } | null>(K_CATALOGO, null)

// normaliza datos guardados con versiones anteriores (débito y crédito pasan a "otro", cobros sin extras)
const normalizarTurno = (t: Turno): Turno =>
  t.cobro
    ? { ...t, cobro: { ...t.cobro, extras: t.cobro.extras ?? [], medio: (['efectivo', 'transferencia'].includes(t.cobro.medio) ? t.cobro.medio : 'otro') as MedioPago } }
    : t

// datos guardados antes de que existiera la marca de dueña: se suma la dueña de ejemplo una sola vez
// datos guardados antes de que existieran la dueña y la recepción: se suman las de ejemplo una sola vez
function conDuenaDemo(l: Profesional[]) {
  const faltan = profesionalesIniciales.filter(
    (d) => (d.duena && !l.some((p) => p.duena || p.id === d.id)) || (d.recepcion && !l.some((p) => p.recepcion || p.id === d.id)),
  )
  return [...faltan, ...l]
}

let estado: Estado = {
  turnos: leer<Turno[]>(K_TURNOS, []).map(normalizarTurno),
  personal: conDuenaDemo(leer<Profesional[]>(K_PERSONAL, profesionalesIniciales)).map((p) => ({
    ...p,
    dias: p.dias ?? [1, 2, 3, 4, 5, 6],
    activo: p.activo ?? true,
    comision: p.comision ?? COMISION_POR_DEFECTO,
    // datos guardados antes de que existieran las cuentas: se completan con las de prueba
    email: p.email ?? profesionalesIniciales.find((x) => x.id === p.id)?.email,
    claveHash: p.claveHash ?? profesionalesIniciales.find((x) => x.id === p.id)?.claveHash,
  })),
  cierres: leer<Record<string, Cierre>>(K_CIERRES, {}),
  categorias: catalogoGuardado?.categorias ?? categoriasIniciales,
  servicios: catalogoGuardado?.servicios ?? serviciosIniciales,
  pagos: leer<Record<string, Record<string, MedioPago>>>(K_PAGOS, {}),
}
_usarCatalogo(estado.categorias, estado.servicios)
const oyentes = new Set<() => void>()
function set(n: Partial<Estado>) {
  estado = { ...estado, ...n }
  if (n.turnos) escribir(K_TURNOS, estado.turnos)
  if (n.personal) escribir(K_PERSONAL, estado.personal)
  if (n.cierres) escribir(K_CIERRES, estado.cierres)
  if (n.pagos) escribir(K_PAGOS, estado.pagos)
  if (n.categorias || n.servicios) {
    _usarCatalogo(estado.categorias, estado.servicios)
    escribir(K_CATALOGO, { categorias: estado.categorias, servicios: estado.servicios })
  }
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
  const editarTurno = useCallback((id: string, cambios: Partial<Turno>) => {
    set({ turnos: estado.turnos.map((t) => (t.id === id ? { ...t, ...cambios } : t)) })
  }, [])
  const guardarCategoria = useCallback((c: Categoria) => {
    const existe = estado.categorias.some((x) => x.id === c.id)
    set({ categorias: existe ? estado.categorias.map((x) => (x.id === c.id ? c : x)) : [...estado.categorias, c] })
  }, [])
  const guardarServicio = useCallback((sv: Servicio) => {
    const existe = estado.servicios.some((x) => x.id === sv.id)
    set({ servicios: existe ? estado.servicios.map((x) => (x.id === sv.id ? sv : x)) : [...estado.servicios, sv] })
  }, [])
  const cerrarDia = useCallback((fecha: string, por: string, contado?: number) => {
    set({ cierres: { ...estado.cierres, [fecha]: { ts: Date.now(), por, ...(contado !== undefined ? { contado } : {}) } } })
  }, [])
  const elegirPago = useCallback((fecha: string, profId: string, medio: MedioPago) => {
    set({ pagos: { ...estado.pagos, [fecha]: { ...estado.pagos[fecha], [profId]: medio } } })
  }, [])
  const reabrirDia = useCallback((fecha: string) => {
    const c = { ...estado.cierres }
    delete c[fecha]
    set({ cierres: c })
  }, [])

  return {
    turnos: e.turnos,
    personal: e.personal,
    /** quienes atienden turnos (sin recepción) */
    activos: e.personal.filter((p) => p.activo && !p.recepcion),
    agregar,
    cancelar,
    guardarProfesional,
    cambiarActivo,
    cierres: e.cierres,
    categorias: e.categorias,
    servicios: e.servicios,
    guardarCategoria,
    guardarServicio,
    editarTurno,
    cerrarDia,
    reabrirDia,
    pagos: e.pagos,
    elegirPago,
  }
}
/** Alias usado por las pantallas de clienta. */
export const useTurnos = useAgenda

/* ---------- acceso al panel ----------
   Prototipo: valida contra las cuentas guardadas. En producción: Supabase Auth + tabla usuarios_panel. */
export interface SesionPanel {
  /** duena: todo el panel · recepcion: agenda de todas y caja · profesional: solo su agenda */
  rol: 'duena' | 'recepcion' | 'profesional'
  nombre: string
  email: string
  profId?: string
}

export async function hashClave(clave: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kuyen:' + clave))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const normalizarEmail = (e: string) => e.trim().toLowerCase()

export async function ingresar(email: string, clave: string): Promise<SesionPanel | { error: string }> {
  const e = normalizarEmail(email)
  const h = await hashClave(clave)
  if (e === cuentaAdminInicial.email && h === cuentaAdminInicial.claveHash) {
    return { rol: 'duena', nombre: cuentaAdminInicial.nombre, email: e }
  }
  const p = estado.personal.find((x) => x.email && normalizarEmail(x.email) === e)
  if (!p || p.claveHash !== h) return { error: 'El email o la contraseña no son correctos.' }
  if (!p.activo) return { error: 'Tu cuenta está dada de baja. Hablá con la administración del estudio.' }
  // la dueña entra con su propia cuenta y ve todo el panel; también tiene su agenda
  return { rol: rolDe(p), nombre: p.nombre, email: e, profId: p.id }
}

const rolDe = (p: Profesional): SesionPanel['rol'] => (p.duena ? 'duena' : p.recepcion ? 'recepcion' : 'profesional')

/** Revisa que una sesión guardada siga siendo válida (por ejemplo, que la profesional no haya sido dada de baja). */
export function sesionVigente(s: SesionPanel) {
  if (s.rol === 'duena' && !s.profId) return s.email === cuentaAdminInicial.email
  const p = estado.personal.find((x) => x.id === s.profId)
  return !!p && p.activo && !!p.email && normalizarEmail(p.email) === s.email && rolDe(p) === s.rol
}

export const emailEnUso = (email: string, exceptoId?: string) => {
  const e = normalizarEmail(email)
  return e === cuentaAdminInicial.email || estado.personal.some((x) => x.id !== exceptoId && x.email && normalizarEmail(x.email) === e)
}

/* ---------- disponibilidad ---------- */
export const profesionalesDe = (s: Servicio) => estado.personal.filter((p) => p.activo && !p.recepcion && p.categorias.includes(s.categoria))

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
  ['Florencia Godoy', '11 3391-7726'], ['Renata Arce', '11 5870-1143'], ['Belén Sosa', '11 6025-4489'],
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
    for (const p of estado.personal.filter((x) => x.activo && !x.recepcion)) {
      const cant = 2 + (hash(fecha + p.id) % 4)
      for (let k = 0; k < cant; k++) {
        const r = hash(fecha + p.id + k)
        const opciones = servicios.filter((s) => s.activo && p.categorias.includes(s.categoria))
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

/* Cobros de ejemplo: los turnos de ejemplo que ya terminaron figuran cobrados (o ausentes). */
const MEDIOS_DEMO: MedioPago[] = ['efectivo', 'transferencia']
function cobroDemo(t: Turno): Partial<Turno> {
  const r = hash(t.id + t.fecha)
  if (r % 13 === 0) return { ausente: true }
  const s = servicios.find((x) => x.id === t.servicioId)
  const posibles = categorias.find((c) => c.id === s?.categoria)?.extras ?? []
  const extras = r % 3 === 0 && posibles.length ? [posibles[(r >>> 4) % posibles.length]] : []
  const [y, mo, d] = t.fecha.split('-').map(Number)
  const fin = new Date(y, mo - 1, d, 0, aMin(t.hora) + duracionDe(t) + 2 + (r % 9)).getTime()
  const otro = r % 17 === 0
  return {
    cobro: {
      monto: s?.precio ?? 0, extras, medio: otro ? 'otro' : MEDIOS_DEMO[(r >>> 5) % 2],
      ...(otro ? { detalleMedio: ['Gift card', 'QR de Mercado Pago', 'Canje'][r % 3] } : {}),
      propina: r % 5 === 0 ? 1000 : 0, ts: Math.min(fin, Date.now()),
    },
  }
}

function sembrarCobrosDemo() {
  const ahora = new Date()
  const hoy = isoLocal(ahora)
  if (leer<string>(K_COBROS_DEMO, '') === hoy) return
  const min = ahora.getHours() * 60 + ahora.getMinutes()
  set({
    turnos: estado.turnos.map((t) => {
      if (t.origen !== 'demo' || t.estado !== 'confirmado' || t.cobro || t.ausente) return t
      if (t.fecha > hoy || (t.fecha === hoy && aMin(t.hora) + duracionDe(t) > min)) return t
      return { ...t, ...cobroDemo(t) }
    }),
  })
  escribir(K_COBROS_DEMO, hoy)
}

/* Historial de ejemplo: los 30 días anteriores, con turnos cobrados y caja cerrada, para ver el historial. */
function sembrarHistorialDemo() {
  if (leer<boolean>(K_HIST_DEMO, false)) return
  const hoy = isoLocal(new Date())
  const nuevos: Turno[] = []
  const cierres: Record<string, Cierre> = { ...estado.cierres }
  for (let i = 30; i >= 1; i--) {
    const fecha = sumarDias(hoy, -i)
    const h = horarios[desdeIso(fecha).getDay()]
    if (!h) continue
    for (const p of estado.personal.filter((x) => x.activo && !x.recepcion && x.dias.includes(desdeIso(fecha).getDay()))) {
      const cant = 3 + (hash(fecha + p.id + 'h') % 4)
      for (let k = 0; k < cant; k++) {
        const r = hash(fecha + p.id + 'h' + k)
        const opciones = servicios.filter((s) => s.activo && p.categorias.includes(s.categoria))
        const s = opciones[r % opciones.length]
        estado = { ...estado, turnos: [...estado.turnos, ...nuevos.splice(0)] }
        const libres = libresDe(fecha, s, p.id, new Date(0))
        if (!libres.length) continue
        const [nombre, telefono] = CLIENTAS[(r >>> 5) % CLIENTAS.length]
        const t: Turno = {
          id: nuevoId(), servicioId: s.id, profesionalId: p.id, fecha, hora: libres[(r >>> 3) % libres.length], nombre, telefono,
          email: '', notas: '', creado: Date.now(), estado: 'confirmado', origen: 'demo',
        }
        nuevos.push({ ...t, ...cobroDemo(t) })
      }
    }
    const cierre = desdeIso(fecha)
    cierre.setHours(h.cierra === '15:00' ? 15 : 20, 10 + (hash(fecha) % 30))
    cierres[fecha] = { ts: cierre.getTime(), por: 'Administración' }
  }
  set({ turnos: [...estado.turnos, ...nuevos], cierres })
  escribir(K_HIST_DEMO, true)
}
sembrarHistorialDemo()
sembrarCobrosDemo()

/* ---------- caja ---------- */
export interface Liquidacion {
  profesional: Profesional
  turnos: number
  facturado: number
  comision: number
  propinas: number
}

export function resumenCaja(fecha: string, turnos: Turno[], personal: Profesional[]) {
  const delDia = turnos.filter((t) => t.fecha === fecha && t.estado === 'confirmado')
  const cobrados = delDia.filter((t) => t.cobro)
  const ausentes = delDia.filter((t) => t.ausente)
  const pendientes = delDia.filter((t) => !t.cobro && !t.ausente)
  const total = cobrados.reduce((a, t) => a + totalCobro(t.cobro!), 0)
  const extras = cobrados.reduce((a, t) => a + t.cobro!.extras.reduce((b, x) => b + x.monto, 0), 0)
  const propinas = cobrados.reduce((a, t) => a + t.cobro!.propina, 0)
  const porMedio = new Map<MedioPago, number>()
  cobrados.forEach((t) => porMedio.set(t.cobro!.medio, (porMedio.get(t.cobro!.medio) ?? 0) + totalCobro(t.cobro!) + t.cobro!.propina))
  const liquidacion: Liquidacion[] = personal
    .map((p) => {
      const suyos = cobrados.filter((t) => t.profesionalId === p.id)
      const facturado = suyos.reduce((a, t) => a + totalCobro(t.cobro!), 0)
      return {
        profesional: p,
        turnos: suyos.length,
        facturado,
        // la dueña no cobra comisión: lo suyo queda en el estudio
        comision: p.duena ? 0 : Math.round((facturado * (p.comision ?? COMISION_POR_DEFECTO)) / 100),
        propinas: suyos.reduce((a, t) => a + t.cobro!.propina, 0),
      }
    })
    .filter((l) => l.turnos > 0)
  const comisiones = liquidacion.reduce((a, l) => a + l.comision, 0)
  return { delDia, cobrados, ausentes, pendientes, total, extras, propinas, porMedio, liquidacion, comisiones, neto: total - comisiones }
}

/** Medio con el que se le paga a cada una (por defecto, efectivo). */
export const medioDePago = (pagos: Record<string, Record<string, MedioPago>>, fecha: string, profId: string): MedioPago => pagos[fecha]?.[profId] ?? 'efectivo'

/** Ganancia neta del estudio por medio de pago: lo cobrado menos lo que se le paga al equipo. */
export function gananciaNeta(r: ReturnType<typeof resumenCaja>, fecha: string, pagos: Record<string, Record<string, MedioPago>>) {
  const queda = new Map<MedioPago, number>(r.porMedio)
  let pagadoEf = 0
  let pagadoTr = 0
  for (const l of r.liquidacion) {
    if (l.profesional.duena) continue
    const monto = l.comision + l.propinas
    const m = medioDePago(pagos, fecha, l.profesional.id)
    queda.set(m, (queda.get(m) ?? 0) - monto)
    if (m === 'efectivo') pagadoEf += monto
    else pagadoTr += monto
  }
  const total = [...queda.values()].reduce((a, b) => a + b, 0)
  return { queda, pagadoEf, pagadoTr, total }
}

/** Historial de cajas cerradas, de la más reciente a la más vieja. */
export function historialCaja(turnos: Turno[], personal: Profesional[], cierres: Record<string, Cierre>) {
  return Object.entries(cierres)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([fecha, cierre]) => ({ fecha, cierre, ...resumenCaja(fecha, turnos, personal) }))
}

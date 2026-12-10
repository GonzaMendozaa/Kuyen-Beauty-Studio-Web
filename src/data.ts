import interior from './assets/img/interior.jpg'
import salita from './assets/img/salita.jpg'
import manicura from './assets/img/manicura.jpg'
import pedicura from './assets/img/pedicura.jpg'
import recepcion from './assets/img/recepcion.jpg'
import salida from './assets/img/salida.jpg'
import general from './assets/img/general.jpg'
import facial from './assets/img/facial.jpg'
import unas from './assets/img/unas.jpg'
import productos from './assets/img/productos.jpg'
import cabina from './assets/img/cabina.jpg'
import cejas from './assets/img/cejas.jpg'
import gotero from './assets/img/gotero.jpg'
import vela from './assets/img/vela.jpg'

export const img = {
  interior, salita, manicura, pedicura, recepcion, salida, general,
  facial, unas, productos, cabina, cejas, gotero, vela,
}

export const ESTUDIO = {
  nombre: 'Küyen Beauty Studio',
  lema: 'Belleza en armonía con tu esencia',
  zona: 'Villa Luzuriaga, Buenos Aires',
  instagram: 'https://instagram.com/',
  // Completar con el número real del estudio (formato internacional sin +, ej. 5491100000000).
  // Vacío: "Volver a WhatsApp" solo abre WhatsApp, sin chat precargado.
  whatsapp: '',
}

export type CategoriaId = string

export interface Categoria {
  id: CategoriaId
  nombre: string
  bajada: string
  foto: string
  /** extras que se suelen sumar durante el servicio, para cobrarlos en un toque */
  extras: { desc: string; monto: number }[]
  activa: boolean
}

// Catálogo inicial de ejemplo. Desde el panel (Servicios) se agregan, editan y pausan categorías y servicios.
export const categoriasIniciales: Categoria[] = [
  { id: 'faciales', nombre: 'Tratamientos faciales', bajada: 'Limpiezas, hidratación y rituales para cada tipo de piel.', foto: facial, activa: true, extras: [{ desc: 'Ampolla extra', monto: 4800 }, { desc: 'Máscara de colágeno', monto: 3000 }] },
  { id: 'unas', nombre: 'Uñas', bajada: 'Manicura, pedicura, semipermanente y esculpidas.', foto: unas, activa: true, extras: [{ desc: 'Nail art', monto: 3200 }, { desc: 'Retiro de material', monto: 4000 }, { desc: 'Reparación de uña', monto: 1500 }] },
  { id: 'cejas', nombre: 'Cejas y pestañas', bajada: 'Perfilado, laminado y lifting para una mirada natural.', foto: cejas, activa: true, extras: [{ desc: 'Henna', monto: 3500 }, { desc: 'Tinte de pestañas', monto: 4500 }] },
  { id: 'depilacion', nombre: 'Depilación', bajada: 'Cera tibia descartable, por zona o combinada.', foto: gotero, activa: true, extras: [{ desc: 'Zona extra', monto: 3500 }] },
]

export interface Servicio {
  id: string
  categoria: CategoriaId
  nombre: string
  detalle: string
  duracion: number // minutos
  precio: number
  desde?: boolean
  activo: boolean
}

// Precios y duraciones de ejemplo: reemplazar por los reales del estudio.
export const serviciosIniciales: Servicio[] = [
  { id: 'limpieza-profunda', categoria: 'faciales', nombre: 'Limpieza facial profunda', detalle: 'Extracción, exfoliación y máscara según tu piel', duracion: 75, precio: 24500, activo: true },
  { id: 'hidratacion', categoria: 'faciales', nombre: 'Hidratación con ácido hialurónico', detalle: 'Ritual de hidratación intensiva y masaje', duracion: 60, precio: 21800, activo: true },
  { id: 'dermaplaning', categoria: 'faciales', nombre: 'Dermaplaning', detalle: 'Renovación celular y piel más luminosa', duracion: 45, precio: 18900, activo: true },

  { id: 'semipermanente', categoria: 'unas', nombre: 'Esmaltado semipermanente', detalle: 'Manos, con preparación de cutículas', duracion: 60, precio: 12600, activo: true },
  { id: 'esculpidas', categoria: 'unas', nombre: 'Uñas esculpidas', detalle: 'Construcción completa en gel', duracion: 90, precio: 18400, activo: true },
  { id: 'kapping', categoria: 'unas', nombre: 'Kapping gel', detalle: 'Refuerzo sobre la uña natural', duracion: 75, precio: 15200, activo: true },
  { id: 'pedicura', categoria: 'unas', nombre: 'Pedicura spa', detalle: 'Baño, exfoliación, limado y esmaltado', duracion: 60, precio: 14700, activo: true },
  { id: 'nail-art', categoria: 'unas', nombre: 'Nail art', detalle: 'Diseño personalizado, se suma a tu servicio', duracion: 30, precio: 3200, desde: true, activo: true },

  { id: 'perfilado', categoria: 'cejas', nombre: 'Perfilado de cejas', detalle: 'Diseño según tu rostro, con pinza o hilo', duracion: 30, precio: 7800, activo: true },
  { id: 'laminado', categoria: 'cejas', nombre: 'Laminado de cejas', detalle: 'Incluye perfilado y nutrición', duracion: 45, precio: 13900, activo: true },
  { id: 'lifting', categoria: 'cejas', nombre: 'Lifting de pestañas', detalle: 'Curvatura natural que dura de 6 a 8 semanas', duracion: 60, precio: 15600, activo: true },

  { id: 'cara', categoria: 'depilacion', nombre: 'Rostro completo', detalle: 'Bozo, mentón y patillas', duracion: 30, precio: 6900, activo: true },
  { id: 'piernas', categoria: 'depilacion', nombre: 'Piernas completas', detalle: 'Cera tibia descartable', duracion: 45, precio: 11300, activo: true },
  { id: 'combo', categoria: 'depilacion', nombre: 'Combo piernas, axilas y cavado', detalle: 'La combinación más pedida', duracion: 60, precio: 17800, activo: true },
]

/* Catálogo vivo: lo actualiza el almacén (src/agenda.ts) cuando se edita desde el panel.
   Son "live bindings": quien importe `categorias` o `servicios` siempre lee la versión actual. */
export let categorias: Categoria[] = categoriasIniciales
export let servicios: Servicio[] = serviciosIniciales
export function _usarCatalogo(c: Categoria[], s: Servicio[]) {
  categorias = c
  servicios = s
}
/* Tono de cada categoría: colores suaves de la paleta de marca para dar vida a la reserva.
   Se asignan por orden, así una categoría nueva (peluquería, podología…) también recibe el suyo. */
export interface Tono { fondo: string; tinta: string; acento: string }
const TONOS: Tono[] = [
  { fondo: '#e6e9dd', tinta: '#3f5236', acento: '#6f8a5f' }, // salvia
  { fondo: '#f4e4dc', tinta: '#8a4b38', acento: '#c27c62' }, // arcilla rosada
  { fondo: '#f4ead6', tinta: '#7a5c2e', acento: '#b8955c' }, // dorado
  { fondo: '#efe3d3', tinta: '#6f4f33', acento: '#a57b52' }, // madera
  { fondo: '#e2ebe7', tinta: '#2f5248', acento: '#5f8a7d' }, // eucalipto
  { fondo: '#f1e6e8', tinta: '#7d4a55', acento: '#b07a86' }, // rosa viejo
]
export const tonoDe = (cat: CategoriaId | undefined): Tono => {
  const i = categorias.findIndex((c) => c.id === cat)
  return TONOS[(i < 0 ? 0 : i) % TONOS.length]
}
export const categoriasActivas = () => categorias.filter((c) => c.activa && servicios.some((s) => s.activo && s.categoria === c.id))
export const serviciosDe = (cat: CategoriaId) => servicios.filter((s) => s.activo && s.categoria === cat)

// Horario de atención. 0 = domingo … 6 = sábado. null = cerrado.
export const horarios: Record<number, { abre: string; cierra: string } | null> = {
  0: null,
  1: { abre: '10:00', cierra: '20:00' },
  2: { abre: '10:00', cierra: '20:00' },
  3: { abre: '10:00', cierra: '20:00' },
  4: { abre: '10:00', cierra: '20:00' },
  5: { abre: '10:00', cierra: '20:00' },
  6: { abre: '10:00', cierra: '15:00' },
}

export interface Profesional {
  id: string
  nombre: string
  rol: string
  categorias: CategoriaId[]
  foto: string
  dias: number[] // días que trabaja: 0 = domingo … 6 = sábado
  activo: boolean
  comision?: number // % de lo cobrado que se lleva la profesional
  email?: string // acceso al panel
  claveHash?: string // SHA-256 de la contraseña (en producción lo maneja Supabase Auth)
  /** la dueña: atiende como el resto, administra el local y cierra la caja. No lleva comisión: lo que cobra queda en el estudio. */
  duena?: boolean
  /** recepción y caja: trabaja en el local y administra la caja, pero no atiende servicios (no aparece en la reserva ni en la agenda) */
  recepcion?: boolean
}

// Contraseña de las cuentas de prueba: kuyen2026
export const CLAVE_DEMO_HASH = 'af3f711da7c4f18cb268394dd0779ba2fdbb39ee5512ba997cda07377e3fe27e'

export const cuentaAdminInicial = { email: 'admin@kuyen.com', nombre: 'Administración', claveHash: CLAVE_DEMO_HASH }

// Equipo inicial de ejemplo. Desde el panel del estudio se agregan, editan y dan de baja.
export const profesionalesIniciales: Profesional[] = [
  // nombre de ejemplo: reemplazar por el de la dueña real
  { id: 'julieta', email: 'julieta@kuyen.com', claveHash: CLAVE_DEMO_HASH, comision: 0, recepcion: true, nombre: 'Julieta', rol: 'Recepción y caja', categorias: [], foto: recepcion, dias: [1, 2, 3, 4, 5, 6], activo: true },
  { id: 'carolina', email: 'carolina@kuyen.com', claveHash: CLAVE_DEMO_HASH, comision: 0, duena: true, nombre: 'Carolina', rol: 'Dueña y cosmetóloga', categorias: ['faciales', 'cejas'], foto: cabina, dias: [1, 2, 3, 4, 5, 6], activo: true },
  { id: 'sofia', email: 'sofia@kuyen.com', claveHash: CLAVE_DEMO_HASH, comision: 40, nombre: 'Sofía', rol: 'Manicura y nail art', categorias: ['unas'], foto: unas, dias: [1, 2, 3, 4, 5], activo: true },
  { id: 'valentina', email: 'valentina@kuyen.com', claveHash: CLAVE_DEMO_HASH, comision: 45, nombre: 'Valentina', rol: 'Cosmetóloga', categorias: ['faciales', 'depilacion'], foto: facial, dias: [2, 3, 4, 5, 6], activo: true },
  { id: 'camila', email: 'camila@kuyen.com', claveHash: CLAVE_DEMO_HASH, comision: 40, nombre: 'Camila', rol: 'Cejas, pestañas y depilación', categorias: ['cejas', 'depilacion'], foto: cejas, dias: [1, 3, 5, 6], activo: true },
  { id: 'lucia', email: 'lucia@kuyen.com', claveHash: CLAVE_DEMO_HASH, comision: 35, nombre: 'Lucía', rol: 'Uñas y pedicura spa', categorias: ['unas'], foto: pedicura, dias: [1, 2, 4, 5, 6], activo: true },
]

export const fotoDeCategoria = (c: CategoriaId | undefined) => categorias.find((x) => x.id === c)?.foto ?? general

export type MedioPago = 'efectivo' | 'transferencia' | 'otro'
export const mediosPago: { id: MedioPago; nombre: string }[] = [
  { id: 'efectivo', nombre: 'Efectivo' },
  { id: 'transferencia', nombre: 'Transferencia' },
  { id: 'otro', nombre: 'Otro' },
]

export const COMISION_POR_DEFECTO = 40

export const DIAS_RESERVABLES = 60
export const PASO_MINUTOS = 30

export const faqs = [
  { p: '¿Con cuánta anticipación tengo que reservar?', r: 'Podés reservar hasta 45 días antes. Los turnos del mismo día se muestran mientras haya al menos una hora de margen.' },
  { p: '¿Cómo cancelo o cambio un turno?', r: 'Desde "Mis turnos" podés cancelarlo en un toque. Si querés otro horario, cancelalo y reservá de nuevo; te pedimos hacerlo con 24 horas de anticipación.' },
  { p: '¿Qué medios de pago aceptan?', r: 'Efectivo o transferencia en el local. Si necesitás pagar de otra forma, consultanos por WhatsApp.' },
  { p: '¿Tengo que llegar antes?', r: 'Con 5 minutos alcanza. Si es tu primer tratamiento facial, llegá 10 minutos antes para completar tu ficha.' },
]

export const precio = (n: number) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n)

export const duracionTxt = (m: number) => {
  const h = Math.floor(m / 60)
  const r = m % 60
  if (!h) return `${r} min`
  return r ? `${h} h ${r} min` : `${h} h`
}

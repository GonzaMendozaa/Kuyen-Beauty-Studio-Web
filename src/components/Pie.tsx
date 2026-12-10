import { InstagramLogo, MapPin, WhatsappLogo } from '@phosphor-icons/react'
import { ESTUDIO } from '../data'
import { Logotipo, Ramita } from './Marca'

export function Pie() {
  return (
    <footer className="relative overflow-hidden bg-verde text-papel">
      <Ramita className="pointer-events-none absolute -right-6 -top-4 h-64 w-48 text-[#cbb27f]/25" />
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-8 md:py-20">
        <div>
          <Logotipo claro />
          <p className="mt-6 max-w-[34ch] font-serif text-2xl italic leading-snug text-papel/90">
            Küyen es más que un estudio: es un lugar donde te cuidás, te conectás y te sentís vos.
          </p>
        </div>
        <div>
          <p className="text-[13px] text-[#cbb27f]">Visitanos</p>
          <p className="mt-3 flex items-start gap-2 text-papel/85">
            <MapPin size={18} weight="bold" className="mt-1 shrink-0" />
            {ESTUDIO.zona}
          </p>
          <p className="mt-3 text-papel/85">Lunes a viernes de 10 a 20 h</p>
          <p className="text-papel/85">Sábados de 10 a 15 h</p>
        </div>
        <div>
          <p className="text-[13px] text-[#cbb27f]">Seguinos</p>
          <ul className="mt-3 space-y-2">
            <li>
              <a href={ESTUDIO.instagram} className="inline-flex items-center gap-2 text-papel/85 hover:text-papel">
                <InstagramLogo size={18} weight="bold" /> Instagram
              </a>
            </li>
            {ESTUDIO.whatsapp && (
              <li>
                <a href={`https://wa.me/${ESTUDIO.whatsapp}`} className="inline-flex items-center gap-2 text-papel/85 hover:text-papel">
                  <WhatsappLogo size={18} weight="bold" /> WhatsApp
                </a>
              </li>
            )}
          </ul>
          <a href="#reservar" className="btn mt-6 bg-papel text-verde hover:bg-hueso">
            Reservar turno
          </a>
        </div>
      </div>
      <div className="border-t border-papel/10">
        <p className="mx-auto max-w-[1240px] px-5 py-5 text-[13px] text-papel/55 md:px-8">
          © {new Date().getFullYear()} {ESTUDIO.nombre}
          <a href="#admin" className="float-right text-papel/55 hover:text-papel">Acceso equipo</a>
        </p>
      </div>
    </footer>
  )
}

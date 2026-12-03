import { Link, useLocation } from 'react-router'
import { cn } from '@/lib/cn'

const secciones = [
  { texto: 'Personal', ruta: '/app/nomina/personal', vistas: ['personal', 'tabulador', 'carnets'] },
  { texto: 'Anticipos / Préstamos', ruta: '/app/nomina/anticipos', vistas: ['anticipos'] },
  { texto: 'Nómina', ruta: '/app/nomina/asistencia', vistas: ['asistencia', 'procesos', 'recibos'] },
  { texto: 'Vacaciones', ruta: '/app/nomina/vacaciones', vistas: ['vacaciones'] },
  { texto: 'Descansos', ruta: '/app/nomina/descansos', vistas: ['descansos'] },
  { texto: 'Administrativo', ruta: '/app/nomina/administrativo', vistas: ['administrativo'] },
  { texto: 'Minutas', ruta: '/app/nomina/minutas', vistas: ['minutas'] },
  { texto: 'Catálogos', ruta: '/app/nomina/parametros', vistas: ['parametros', 'conceptos', 'prestaciones'] },
]

export function NavegacionRrhh() {
  const { pathname } = useLocation()
  const vista = pathname.split('/')[3] ?? ''
  return (
    <header className="mb-5">
      <div className="border-royal-600 mb-3 border-b-2 pb-3 text-2xl font-semibold">
        RRHH · <span className="text-royal-600 dark:text-royal-300">Nómina La Cantera</span>
      </div>
      <nav aria-label="Secciones de RRHH" className="border-hairline flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg border p-1">
        {secciones.map(({ texto, ruta, vistas }) => {
          const activa = vistas.includes(vista)
          return <Link key={ruta} to={ruta} aria-current={activa ? 'location' : undefined}
            className={cn('shrink-0 rounded-md px-3 py-2 text-sm',
              activa ? 'bg-royal-600 font-semibold text-white' : 'text-ink/70 hover:bg-ink/5')}>
            {texto}
          </Link>
        })}
      </nav>
    </header>
  )
}

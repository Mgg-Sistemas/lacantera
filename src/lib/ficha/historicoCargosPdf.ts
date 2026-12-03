import { rpc } from '@/lib/api/rpc'
import type { Empleado } from '@/lib/api/nomina'
import { fechaHora } from '@/lib/formato'

interface CambioCargo {
  fecha: string
  empleado_id: number
  anterior: string | null
  nuevo: string | null
  departamento: string | null
  motivo: string | null
  registrado_por: string | null
}

export async function armarHistoricoCargos(gente: Empleado[], empresa: string) {
  const [cambios, { jsPDF }] = await Promise.all([
    rpc<CambioCargo[]>('rrhh_historico_cargos', { p_ids: gente.map((p) => p.id) }),
    import('jspdf'),
  ])
  const personas = new Map(gente.map((p) => [p.id, p]))
  const pdf = new jsPDF({ format: 'a4', compress: true })
  const encabezado = () => {
    pdf.setFontSize(15)
    pdf.text('Histórico de cargos', 15, 18)
    pdf.setFontSize(10)
    pdf.text(empresa, 15, 25)
    return 36
  }
  let y = encabezado()
  if (!cambios.length) pdf.text('No hay cambios de cargo registrados para el personal filtrado.', 15, y)
  for (const cambio of cambios) {
    const persona = personas.get(cambio.empleado_id)
    if (!persona) continue
    const lineas: string[] = pdf.splitTextToSize([
      `${fechaHora(cambio.fecha)} · ${persona.nombres} ${persona.apellidos} · ${persona.cedula}`,
      `${cambio.anterior ?? 'Sin cargo'} a ${cambio.nuevo ?? 'Sin cargo'} · ${cambio.departamento ?? 'Sin departamento'}`,
      `Motivo: ${cambio.motivo ?? 'Sin motivo registrado'} · Registrado por: ${cambio.registrado_por ?? 'Sin indicar'}`,
    ].join('\n'), 180)
    for (const linea of lineas) {
      if (y > 278) { pdf.addPage(); y = encabezado() }
      pdf.text(linea, 15, y)
      y += 5
    }
    y += 4
  }
  return { blob: pdf.output('blob'), nombre: 'historico-de-cargos.pdf', titulo: 'Histórico de cargos', descripcion: 'Cambios de cargo del personal filtrado.' }
}

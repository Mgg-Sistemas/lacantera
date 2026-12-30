import type { Empleado } from '@/lib/api/nomina'
import { labelBanco } from '@/shared/lib/bancos'
import type { CuentaPago } from './datosBancarios'
import { cuentasParaReporte } from './reporteCuentasBancarias'

const digitos = (texto?: string | null) => (texto ?? '').replace(/\D/g, '')

export function cuentasReporteEmpleado(
  empleado: Pick<Empleado, 'banco' | 'numero_cuenta' | 'tipo_cuenta' | 'telefono_pago'>,
  adicionales: CuentaPago[] = [],
) {
  const numero = digitos(empleado.numero_cuenta)
  const mismaCuenta = adicionales.find((c) => c.tipo === 'transferencia' && digitos(c.cuenta) === numero)
  const tipo = empleado.tipo_cuenta === 'CORRIENTE' ? 'corriente' : empleado.tipo_cuenta === 'AHORRO' ? 'ahorro' : undefined
  const principal: CuentaPago = {
    id: 'ficha',
    tipo: 'transferencia',
    principal: true,
    cuenta: numero,
    banco: empleado.banco?.trim() || mismaCuenta?.banco,
    tipo_cuenta: tipo ?? mismaCuenta?.tipo_cuenta,
    titular: mismaCuenta?.titular,
  }
  const cuentas = cuentasParaReporte({ cuentas: numero ? [principal, ...adicionales] : adicionales }, () => ({}))
  const pagosMoviles = adicionales.filter((c) => c.tipo === 'pago_movil' && c.telefono)
  const movil = pagosMoviles.find((c) => c.principal) ?? pagosMoviles[0]
  const bancoMovil = empleado.banco?.trim() || movil?.banco
  if (!cuentas.length && bancoMovil) {
    cuentas.push({ banco_cuenta: labelBanco(bancoMovil), numero_cuenta: '', titular_cuenta: '', tipo_cuenta: '' })
  }
  return { cuentas, telefonoPago: empleado.telefono_pago?.trim() || movil?.telefono?.trim() || '' }
}

import { describe, expect, it } from 'vitest'
import { nombreDeTabla, narracion, type Movimiento } from '@/lib/api/auditoria'
import type { SesionConEventos } from '@/lib/api/auditoriaAnalitica'
import {
  CAMPOS_POR_DEFECTO_AUDITORIA,
  esColumnaAplicableModoAuditoria,
  extraerHallazgosAuditoria,
  filtrarDatosAuditoria,
  procesarFilasReporteAuditoria,
  resumirActividadHumana,
  type ModoAgrupacionAuditoria,
} from './reporteMoldeable'

function mockMov(id: number, over: Partial<Movimiento> = {}): Movimiento {
  return {
    id,
    ocurrido_en: '2026-12-07T14:00:00Z',
    usuario_id: 'u-1',
    usuario: 'maria',
    nombre: 'María Pérez',
    tabla: 'compras_ordenes',
    operacion: 'INSERT',
    fila_id: String(id),
    etiqueta: `OC-${id}`,
    antes: null,
    despues: { total: 100 },
    cambios: null,
    ip: '190.10.0.1',
    modulo: 'Compras',
    envio_correo: null,
    envio_motivo: null,
    motivo: null,
    origen: '/rpc/crear_orden',
    sesion_id: 's-1',
    ...over,
  }
}

function mockSesion(over: Partial<SesionConEventos> = {}): SesionConEventos {
  return {
    id: 's-1',
    usuario_id: 'u-1',
    usuario: 'maria',
    nombre: 'María Pérez',
    inicio_en: '2026-12-07T13:50:00Z',
    ultimo_latido: '2026-12-07T14:30:00Z',
    fin_en: '2026-12-07T14:35:00Z',
    motivo_fin: 'salida_voluntaria',
    dispositivo: 'Chrome · Windows',
    ip: '190.10.0.1',
    estado: 'cerrada',
    duracion_segundos: 2700,
    acciones_count: 2,
    fuente: 'registrada',
    eventos: [],
    modulos: ['Compras', 'Precios'],
    resumenActividad: '2 acciones',
    ...over,
  }
}

describe('reporteMoldeable de Auditoría (legibilidad humana)', () => {
  it('conserva las columnas humanas interpretacion y detalle_cambios en todos los modos por defecto', () => {
    const modos: ModoAgrupacionAuditoria[] = ['usuario', 'sesion', 'modulo', 'modulo_usuario', 'operacion', 'hora', 'dia', 'semana', 'mes', 'detallado']
    for (const modo of modos) {
      expect(esColumnaAplicableModoAuditoria('interpretacion', modo)).toBe(true)
      expect(esColumnaAplicableModoAuditoria('detalle_cambios', modo)).toBe(true)
      for (const col of CAMPOS_POR_DEFECTO_AUDITORIA[modo]) {
        expect(esColumnaAplicableModoAuditoria(col, modo)).toBe(true)
      }
    }
  })

  it('resume actividad por entidad/operación y prioriza cambios reales Antes → Después', () => {
    const movs: Movimiento[] = [
      mockMov(1, { tabla: 'compras_ordenes', operacion: 'INSERT', etiqueta: 'OC-1' }),
      mockMov(2, { tabla: 'compras_ordenes', operacion: 'INSERT', etiqueta: 'OC-2' }),
      mockMov(3, {
        tabla: 'precios_venta',
        operacion: 'UPDATE',
        modulo: 'Facturación',
        etiqueta: 'Arena lavada',
        antes: { precio: 12 },
        despues: { precio: 15 },
        cambios: ['precio'],
        motivo: 'Ajuste semanal',
      }),
    ]
    const ses = mockSesion({ eventos: movs, acciones_count: 3 })
    const texto = resumirActividadHumana(movs, 3)
    expect(texto).toContain('Orden de compra (2 altas)')
    expect(texto).toContain('Precio de venta (1 edición)')

    const { filas } = procesarFilasReporteAuditoria(movs, [ses], 'usuario', 'acciones')
    expect(filas).toHaveLength(1)
    expect(filas[0].interpretacion).toContain('3 acciones en:')
    expect(filas[0].detalle_cambios).toContain('Arena lavada')
    expect(filas[0].detalle_cambios).toContain('12 → 15')
    expect(filas[0].detalle_cambios).toContain('Motivo: Ajuste semanal')
  })

  it('no cuenta accesos (incluida una descarga de respaldo) como trabajo ni produce segmentos vacíos', () => {
    const respaldo: Movimiento = mockMov(1, {
      tabla: 'respaldo',
      operacion: 'ACCESO',
      etiqueta: 'X · 5 tablas · 100 filas',
      modulo: 'RESPALDO',
    })
    const texto = resumirActividadHumana([respaldo], 3)
    expect(texto).toContain('Solo consulta / navegación')
    expect(texto).not.toContain('Respaldo de base ()')

    const { filas, resumen } = procesarFilasReporteAuditoria([respaldo], [], 'detallado', 'acciones')
    expect(filas).toHaveLength(1)
    expect(filas[0].acciones).toBe(0)
    expect(filas[0].inserts).toBe(0)
    expect(filas[0].updates).toBe(0)
    expect(filas[0].deletes).toBe(0)
    expect(filas[0].accesos).toBe(1)
    expect(resumen.totalAcciones).toBe(0)
    expect(resumen.totalAccesos).toBe(1)
  })

  it('Por Sesión recorta los eventos internos con filtros cruzados y recalcula sus cuentas', () => {
    const movs: Movimiento[] = [
      mockMov(1, { tabla: 'compras_ordenes', operacion: 'INSERT', modulo: 'Compras', sesion_id: 's-1' }),
      mockMov(2, { tabla: 'inventario_movimientos', operacion: 'UPDATE', modulo: 'Inventario', sesion_id: 's-1' }),
    ]
    const ses = mockSesion({
      id: 's-1',
      eventos: movs,
      acciones_count: 2,
      modulos: ['Compras', 'Inventario'],
    })
    const filtrados = filtrarDatosAuditoria(movs, [ses], {
      incluirSistema: true,
      usuariosSel: [],
      modulosSel: ['Compras'],
      operacionesSel: [],
      tablasSel: [],
      estadosSesionSel: [],
    })
    expect(filtrados.movimientos).toHaveLength(1)
    expect(filtrados.sesiones[0].eventos).toHaveLength(1)
    expect(filtrados.sesiones[0].acciones_count).toBe(1)
    expect(filtrados.sesiones[0].modulos).toEqual(['Compras'])

    const { filas } = procesarFilasReporteAuditoria(filtrados.movimientos, filtrados.sesiones, 'sesion', 'acciones')
    expect(filas[0].acciones).toBe(1)
    expect(filas[0].inserts).toBe(1)
    expect(filas[0].updates).toBe(0)
    expect(filas[0].modulo).toBe('Compras')
    expect(filas[0].tabla_label).not.toContain('Inventario')
  })

  it('en Detallado, fecha_fin no lleva tokens de tono; queda em dash', () => {
    const { filas } = procesarFilasReporteAuditoria([mockMov(1)], [], 'detallado', 'acciones')
    expect(filas[0].fecha_fin).toBe('—')
    expect(['success', 'info', 'danger', 'royal', 'warning']).not.toContain(filas[0].fecha_fin)
  })

  it('detecta hallazgos críticos: bajas, seguridad/claves, áreas sensibles y cierres sin botón Salir', () => {
    const movs: Movimiento[] = [
      mockMov(10, { tabla: 'compras_ordenes', operacion: 'DELETE', etiqueta: 'OC-999' }),
      mockMov(11, { tabla: 'rol_permisos', operacion: 'UPDATE', modulo: 'Usuarios', etiqueta: 'COMPRAS' }),
      mockMov(12, { tabla: 'tasas_cambio', operacion: 'INSERT', modulo: 'Tesorería', etiqueta: 'BCV 920' }),
    ]
    const ses = mockSesion({ estado: 'inactiva', motivo_fin: 'inactiva', eventos: movs })
    const hallazgos = extraerHallazgosAuditoria(movs, [ses])
    const ids = hallazgos.map((h) => h.id)
    expect(ids).toEqual(expect.arrayContaining(['bajas', 'seguridad', 'sensibles', 'sesiones-sin-cierre']))
    expect(hallazgos.find((h) => h.id === 'bajas')?.severidad).toBe('alta')
  })

  it('agrupa correctamente en modo modulo_usuario y traduce eventos de delivery', () => {
    const movs = [
      mockMov(1, { usuario_id: 'u-1', usuario: 'maria', nombre: 'María Pérez', modulo: 'Compras' }),
      mockMov(2, { usuario_id: 'u-2', usuario: 'carlos', nombre: 'Carlos Ruiz', modulo: 'Compras' }),
      mockMov(3, {
        usuario_id: 'u-1',
        usuario: 'maria',
        nombre: 'María Pérez',
        modulo: 'Delivery',
        tabla: 'delivery_pedidos',
        operacion: 'UPDATE',
        despues: { estado: 'entregado', almacen_entrega: 'Almacén General', repartidor_nombre: 'Luis' },
      }),
    ]
    const { filas } = procesarFilasReporteAuditoria(movs, [], 'modulo_usuario', 'acciones')
    expect(filas).toHaveLength(3)
    expect(filas.map((f) => `${f.modulo}:${f.usuario_label}`)).toContain('Compras:María Pérez (@maria)')
    expect(nombreDeTabla('delivery_pedidos')).toBe('Pedido de delivery')
    expect(narracion(movs[2], () => null)).toContain('entregado en Almacén General (Luis)')
  })
})

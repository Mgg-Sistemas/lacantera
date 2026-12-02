import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useBusquedaDocumentos } from './busqueda'

const { consultar } = vi.hoisted(() => ({ consultar: vi.fn() }))
vi.mock('@tanstack/react-query', () => ({ useQuery: consultar }))
vi.mock('@/lib/supabase', () => {
  const from = (tabla: string) => ({
    select: () => ({
      or: (filtro: string) => ({
        limit: async () => ({
          data: tabla === 'compras_ordenes' && filtro === 'oc_codigo.ilike.%0063%,codigo.ilike.%0063%'
            ? [{ id: 63, codigo: 'SP-2026-0035', oc_codigo: 'OC-2026-0063' }]
            : [],
          error: null,
        }),
      }),
    }),
  })
  return { supabase: { from } }
})

describe('búsqueda general de órdenes de compra', () => {
  beforeEach(() => consultar.mockClear())

  it('encuentra la OC por su correlativo y enlaza a su detalle', async () => {
    useBusquedaDocumentos('0063', (modulo) => modulo === 'COMPRAS')
    const { queryFn } = consultar.mock.calls[0][0]
    await expect(queryFn()).resolves.toEqual([
      { tipo: 'Compras', titulo: 'OC-2026-0063', detalle: 'SP-2026-0035', to: '/app/pedidos?detalle=63' },
    ])
  })

  it('omite Compras si el usuario carece de permiso de lectura', async () => {
    useBusquedaDocumentos('0063', () => false)
    const { queryFn } = consultar.mock.calls[0][0]
    await expect(queryFn()).resolves.toEqual([])
  })
})

import { Link } from 'react-router'
import {
  AlertTriangle,
  ArrowLeftRight,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Layers,
  Receipt,
  Shield,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Truck,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

export type CategoriaExtendida =
  | 'TODOS'
  | 'COMPRAS'
  | 'FISCAL'
  | 'ALMACEN'
  | 'VENTAS'
  | 'ROMANA'
  | 'COMBUSTIBLE'
  | 'MAQUINARIA'
  | 'NOMINA'
  | 'BANCOS'
  | 'SISTEMA'

function DefsFlechasSvg() {
  return (
    <defs>
      <marker id="dlv-arrow-orange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#ea580c" />
      </marker>
      <marker id="dlv-arrow-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
      </marker>
      <marker id="dlv-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#22c55e" />
      </marker>
      <marker id="dlv-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
      </marker>
      <marker id="dlv-arrow-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
      </marker>
    </defs>
  )
}

export function DiagramasFlujosExtendidos({
  coincide,
}: {
  coincide: (cat: CategoriaExtendida) => boolean
}) {
  return (
    <>
      {/* ========================================================================= */}
      {/* CASO 9: SOLICITUD, FLUJO DE COMPRAS, MULTIPROVEEDOR Y REINTENTOS (SVG) */}
      {/* ========================================================================= */}
      {coincide('COMPRAS') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <ShoppingCart className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 font-mono">
                    CASO 09 · PEDIDOS Y COMPRAS
                  </span>
                  <span className="text-2xs text-ink/50">Circuito Completo &amp; Reintentos</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Flujo de Solicitud a OC, Compra Multi-Proveedor y Recuperación ante Errores
                </h3>
                <p className="text-xs text-ink/65">
                  Mapa completo desde «+ Nueva solicitud» con bifurcación multi-proveedor y rutas de retorno sin borrar historial.
                </p>
              </div>
            </div>
            <Link to="/app/pedidos">
              <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                Abrir Pedidos
              </Button>
            </Link>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 185" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              {/* Nodo 1: SP */}
              <rect x="8" y="34" width="112" height="48" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" strokeWidth="1.6" />
              <text x="64" y="54" fill="#38bdf8" fontSize="9" fontWeight="bold" textAnchor="middle">1. SOLICITUD (SP)</text>
              <text x="64" y="68" fill="currentColor" fontSize="8.5" textAnchor="middle">+ Nueva solicitud</text>

              <line x1="120" y1="58" x2="148" y2="58" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#dlv-arrow-sky)" />

              {/* Nodo 2: Revisión Almacén */}
              <rect x="150" y="34" width="116" height="48" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#f59e0b" strokeWidth="1.6" />
              <text x="208" y="54" fill="#f59e0b" fontSize="9" fontWeight="bold" textAnchor="middle">2. ALMACÉN / SP</text>
              <text x="208" y="68" fill="currentColor" fontSize="8.5" textAnchor="middle">Aprobar faltante</text>

              <line x1="266" y1="58" x2="294" y2="58" stroke="#f59e0b" strokeWidth="1.8" markerEnd="url(#dlv-arrow-amber)" />

              {/* Nodo 3: Rombo Cotización */}
              <polygon points="355,20 415,58 355,96 295,58" fill="currentColor" fillOpacity="0.08" stroke="#f59e0b" strokeWidth="1.8" />
              <text x="355" y="55" fill="#f59e0b" fontSize="8.5" fontWeight="bold" textAnchor="middle">¿Elegir</text>
              <text x="355" y="66" fill="currentColor" fontSize="8.5" fontWeight="bold" textAnchor="middle">Ofertas?</text>

              {/* Rama Superior: Oferta Única */}
              <path d="M 402,42 L 442,24" stroke="#ea580c" strokeWidth="1.6" markerEnd="url(#dlv-arrow-orange)" />
              <rect x="444" y="6" width="128" height="36" rx="5" fill="currentColor" fillOpacity="0.07" stroke="#ea580c" strokeWidth="1.4" />
              <text x="508" y="21" fill="#ea580c" fontSize="8.5" fontWeight="bold" textAnchor="middle">OFERTA ÚNICA</text>
              <text x="508" y="34" fill="currentColor" fontSize="8" textAnchor="middle">1 Proveedor → 1 OC</text>

              {/* Rama Inferior: Multi-Proveedor */}
              <path d="M 402,74 L 442,90" stroke="#ea580c" strokeWidth="1.6" markerEnd="url(#dlv-arrow-orange)" />
              <rect x="444" y="70" width="128" height="44" rx="5" fill="#ea580c" fillOpacity="0.12" stroke="#ea580c" strokeWidth="1.6" />
              <text x="508" y="86" fill="#ea580c" fontSize="8.5" fontWeight="bold" textAnchor="middle">🧩 MULTI-PROVEEDOR</text>
              <text x="508" y="99" fill="currentColor" fontSize="7.8" textAnchor="middle">Sub-OC Prov A + Sub-OC B</text>

              {/* Convergencia Aprobar OC -> Pagar -> Recepción */}
              <path d="M 572,24 L 606,46" stroke="#22c55e" strokeWidth="1.6" markerEnd="url(#dlv-arrow-green)" />
              <path d="M 572,92 L 606,70" stroke="#22c55e" strokeWidth="1.6" markerEnd="url(#dlv-arrow-green)" />

              <rect x="608" y="28" width="124" height="62" rx="6" fill="#22c55e" fillOpacity="0.12" stroke="#22c55e" strokeWidth="1.8" />
              <text x="670" y="46" fill="#22c55e" fontSize="9" fontWeight="bold" textAnchor="middle">✔ APROBAR Y CERRAR</text>
              <text x="670" y="59" fill="currentColor" fontSize="8" textAnchor="middle">Método/Pago → Retiro</text>
              <text x="670" y="72" fill="currentColor" fontSize="8" textAnchor="middle">Recepción → ✓ Finalizar</text>

              {/* Lazo inferior de Reintento / Corrección */}
              <path
                d="M 655,92 C 655,148 355,152 355,100"
                stroke="#f43f5e"
                strokeWidth="1.6"
                strokeDasharray="4,3"
                markerEnd="url(#dlv-arrow-rose)"
              />
              <rect x="260" y="138" width="350" height="36" rx="6" fill="#09090b" fillOpacity="0.55" stroke="#f43f5e" strokeOpacity="0.6" strokeWidth="1.2" />
              <text x="435" y="153" fill="#fb7185" fontSize="8.5" fontWeight="bold" textAnchor="middle">
                RUTAS DE REINTENTO SIN BORRAR LA SP
              </text>
              <text x="435" y="166" fill="currentColor" fontSize="8" textAnchor="middle">
                ↩ Re-elegir oferta · ⚠ Proveedor desistió · ✎ Editar OC / Método · ⊘ Anular OC
              </text>
            </svg>
          </div>

          <div className="p-3 rounded-control bg-amber-500/10 border border-amber-500/20 text-xs text-ink/85 flex items-center gap-2.5">
            <AlertTriangle className="size-4 text-amber-600 shrink-0" />
            <span>
              <strong>Regla práctica:</strong> Cargar al menos 2 cotizaciones (indicando si cotizan en BCV, USDT o USD efectivo) habilita la comparativa automática antes de emitir cualquier OC.
            </span>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 10: LOGÍSTICA DE RETIRO Y CAMBIO MOTO ↔ CARGA PESADA (SVG) */}
      {/* ========================================================================= */}
      {coincide('COMPRAS') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <Truck className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 font-mono">
                    CASO 10 · LOGÍSTICA Y DELIVERY
                  </span>
                  <span className="text-2xs text-ink/50">Confirmar Retiro &amp; Reelección</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Confirmar Retiro: Delivery (Moto), Carga Pesada o Entrega a Domicilio
                </h3>
                <p className="text-xs text-ink/65">
                  Enrutamiento visual desde la Orden de Compra hacia las flotas móviles y conmutación entre Moto y Camión.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/app/delivery">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Delivery
                </Button>
              </Link>
              <Link to="/app/carga-pesada">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Carga Pesada
                </Button>
              </Link>
            </div>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 165" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              {/* OC Lista */}
              <rect x="10" y="54" width="136" height="58" rx="7" fill="currentColor" fillOpacity="0.08" stroke="#ea580c" strokeWidth="1.8" />
              <text x="78" y="75" fill="#ea580c" fontSize="9" fontWeight="bold" textAnchor="middle">ORDEN LISTA (OC)</text>
              <text x="78" y="90" fill="currentColor" fontSize="8.5" fontWeight="bold" textAnchor="middle">🚚 Confirmar retiro</text>
              <text x="78" y="103" fill="currentColor" fillOpacity="0.65" fontSize="7.5" textAnchor="middle">+ Almacén destino</text>

              {/* Tres flechas de despacho */}
              <path d="M 146,66 L 232,30" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#dlv-arrow-sky)" />
              <line x1="146" y1="83" x2="232" y2="83" stroke="#f59e0b" strokeWidth="1.8" markerEnd="url(#dlv-arrow-amber)" />
              <path d="M 146,100 L 232,135" stroke="#22c55e" strokeWidth="1.8" markerEnd="url(#dlv-arrow-green)" />

              {/* Rama 1: Moto Delivery SVG */}
              <rect x="236" y="8" width="290" height="44" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" strokeWidth="1.5" />
              {/* Ícono moto simplificado SVG */}
              <g transform="translate(248, 17)">
                <circle cx="8" cy="20" r="6" stroke="#38bdf8" strokeWidth="1.8" />
                <circle cx="34" cy="20" r="6" stroke="#38bdf8" strokeWidth="1.8" />
                <path d="M 8,20 L 18,12 L 28,12 L 34,20 M 16,12 L 14,7 L 21,7" stroke="currentColor" strokeWidth="1.8" />
                <rect x="3" y="8" width="10" height="7" rx="1" fill="#ea580c" fillOpacity="0.7" />
              </g>
              <text x="305" y="25" fill="#38bdf8" fontSize="9" fontWeight="bold">DELIVERY · MOTO / MOTOCARGA</text>
              <text x="305" y="39" fill="currentColor" fontSize="8">Entra directo a vista móvil /app/delivery</text>

              {/* Rama 2: Camión Carga Pesada SVG */}
              <rect x="236" y="61" width="290" height="44" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#f59e0b" strokeWidth="1.6" />
              {/* Ícono camión simplificado SVG */}
              <g transform="translate(246, 69)">
                <rect x="0" y="6" width="24" height="14" rx="2" fill="#b45309" fillOpacity="0.55" stroke="currentColor" strokeWidth="1.4" />
                <path d="M 24,20 L 24,9 L 33,9 L 38,14 L 38,20 Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="8" cy="22" r="4" fill="#18181b" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="31" cy="22" r="4" fill="#18181b" stroke="currentColor" strokeWidth="1.4" />
              </g>
              <text x="305" y="78" fill="#f59e0b" fontSize="9" fontWeight="bold">CARGA PESADA · CAMIÓN / FLETE</text>
              <text x="305" y="92" fill="currentColor" fontSize="8">Exclusiva del rol Carga Pesada (/app/carga-pesada)</text>

              {/* Rama 3: Entrega Proveedor SVG */}
              <rect x="236" y="114" width="290" height="44" rx="6" fill="#22c55e" fillOpacity="0.09" stroke="#22c55e" strokeWidth="1.5" />
              <g transform="translate(248, 123)">
                <polygon points="18,0 34,11 2,11" fill="#22c55e" fillOpacity="0.4" stroke="#22c55e" strokeWidth="1.4" />
                <rect x="6" y="11" width="24" height="13" stroke="currentColor" strokeWidth="1.4" />
              </g>
              <text x="305" y="131" fill="#22c55e" fontSize="9" fontWeight="bold">CON ENTREGA A DOMICILIO</text>
              <text x="305" y="145" fill="currentColor" fontSize="8">Trae el proveedor directo · NO sale en colas Delivery</text>

              {/* Conector derecho: Cambio de Moto <-> Carga Pesada */}
              <path d="M 532,30 C 564,30 564,82 532,82" stroke="#ea580c" strokeWidth="1.8" markerStart="url(#dlv-arrow-orange)" markerEnd="url(#dlv-arrow-orange)" />
              <rect x="572" y="25" width="158" height="62" rx="6" fill="#ea580c" fillOpacity="0.1" stroke="#ea580c" strokeWidth="1.4" />
              <text x="651" y="44" fill="#ea580c" fontSize="8.8" fontWeight="bold" textAnchor="middle">🔄 REELEGIR TRANSPORTE</text>
              <text x="651" y="58" fill="currentColor" fontSize="7.8" textAnchor="middle">Cambia de Moto ↔ Camión</text>
              <text x="651" y="70" fill="currentColor" fontSize="7.8" textAnchor="middle">antes de recibir en almacén</text>

              {/* Destino final Almacén */}
              <path d="M 526,136 L 651,136 L 651,105" stroke="#22c55e" strokeWidth="1.5" strokeDasharray="3,2" />
              <rect x="572" y="115" width="158" height="42" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#22c55e" strokeWidth="1.5" />
              <text x="651" y="134" fill="#22c55e" fontSize="8.8" fontWeight="bold" textAnchor="middle">📦 RECEPCIÓN EN SITIO</text>
              <text x="651" y="147" fill="currentColor" fontSize="7.8" textAnchor="middle">Foto + Almacén destino</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 11: DUEÑOS Y ALMACENES/CONTAINERS DE TERCEROS (SVG) */}
      {/* ========================================================================= */}
      {coincide('ALMACEN') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <Layers className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 font-mono">
                    CASO 11 · PROPIEDAD DE INVENTARIO
                  </span>
                  <span className="text-2xs text-ink/50">Aislamiento Patrimonial</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Dueños de Material, Almacenes de Terceros (Gobernación) y Alta en 1 Paso
                </h3>
                <p className="text-xs text-ink/65">
                  Separación física y contable: cada producto cargado hereda automáticamente el propietario del almacén destino.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/app/inventario/duenos">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Dueños
                </Button>
              </Link>
              <Link to="/app/inventario/almacenes">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Almacenes
                </Button>
              </Link>
            </div>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 160" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              {/* Paso 1: Nuevo Dueño */}
              <rect x="10" y="45" width="150" height="72" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" strokeWidth="1.6" />
              <circle cx="34" cy="68" r="10" fill="#38bdf8" fillOpacity="0.2" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="34" y="72" fill="#38bdf8" fontSize="10" fontWeight="bold" textAnchor="middle">👤</text>
              <text x="98" y="65" fill="#38bdf8" fontSize="8.8" fontWeight="bold" textAnchor="middle">1. DUEÑOS</text>
              <text x="85" y="83" fill="currentColor" fontSize="8" textAnchor="middle">+ Nuevo dueño</text>
              <text x="85" y="96" fill="currentColor" fillOpacity="0.65" fontSize="7.5" textAnchor="middle">Ej: GOBERNACIÓN / TERCERO</text>

              <line x1="160" y1="81" x2="205" y2="81" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#dlv-arrow-sky)" />

              {/* Alta 1 paso central */}
              <rect x="208" y="48" width="152" height="66" rx="6" fill="currentColor" fillOpacity="0.08" stroke="#ea580c" strokeWidth="1.7" />
              <text x="284" y="68" fill="#ea580c" fontSize="8.8" fontWeight="bold" textAnchor="middle">2. ALTA EN 1 PASO</text>
              <text x="284" y="83" fill="currentColor" fontSize="8" textAnchor="middle">+ Nuevo producto + Stock</text>
              <text x="284" y="97" fill="currentColor" fillOpacity="0.65" fontSize="7.5" textAnchor="middle">Código automático según prefijo</text>

              {/* Bifurcación hacia Propio vs Tercero */}
              <path d="M 360,68 L 430,38" stroke="#ea580c" strokeWidth="1.8" markerEnd="url(#dlv-arrow-orange)" />
              <path d="M 360,94 L 430,124" stroke="#22c55e" strokeWidth="1.8" markerEnd="url(#dlv-arrow-green)" />

              {/* Almacén Propio SVG */}
              <rect x="434" y="10" width="296" height="58" rx="7" fill="#ea580c" fillOpacity="0.09" stroke="#ea580c" strokeWidth="1.6" />
              <g transform="translate(448, 22)">
                <polygon points="18,0 36,10 0,10" fill="#ea580c" fillOpacity="0.5" stroke="#ea580c" strokeWidth="1.3" />
                <rect x="3" y="10" width="30" height="22" stroke="currentColor" strokeWidth="1.3" />
                <rect x="12" y="18" width="12" height="14" fill="currentColor" fillOpacity="0.3" />
              </g>
              <text x="500" y="30" fill="#ea580c" fontSize="9" fontWeight="bold">ALMACÉN LA CANTERA (ALM-…)</text>
              <text x="500" y="44" fill="currentColor" fontSize="8">Stock hereda dueño LA CANTERA · Suma al balance $</text>
              <text x="500" y="57" fill="currentColor" fillOpacity="0.65" fontSize="7.5">Visible en Inventario Propio y Reporte Dinámico</text>

              {/* Container Terceros SVG */}
              <rect x="434" y="90" width="296" height="60" rx="7" fill="#22c55e" fillOpacity="0.09" stroke="#22c55e" strokeWidth="1.6" />
              <g transform="translate(448, 106)">
                <rect x="0" y="0" width="36" height="26" rx="2" fill="#22c55e" fillOpacity="0.25" stroke="#22c55e" strokeWidth="1.4" />
                <line x1="9" y1="3" x2="9" y2="23" stroke="#22c55e" strokeWidth="1.4" />
                <line x1="18" y1="3" x2="18" y2="23" stroke="#22c55e" strokeWidth="1.4" />
                <line x1="27" y1="3" x2="27" y2="23" stroke="#22c55e" strokeWidth="1.4" />
              </g>
              <text x="500" y="111" fill="#22c55e" fontSize="9" fontWeight="bold">CONTAINER / SITIO TERCEROS (CNT-…)</text>
              <text x="500" y="125" fill="currentColor" fontSize="8">Hereda dueño GOBERNACIÓN · Permite entrada sin costo ($0)</text>
              <text x="500" y="138" fill="currentColor" fillOpacity="0.65" fontSize="7.5">Aislado en pestaña «Gobernación / Terceros»</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 12: DOCUMENTOS EN ADMINISTRACIÓN Y PARÁMETROS RETENCIONES (SVG) */}
      {/* ========================================================================= */}
      {coincide('FISCAL') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-violet-500/15 text-violet-600 font-mono">
                    CASO 12 · CONFIGURACIÓN Y DOCUMENTOS
                  </span>
                  <span className="text-2xs text-ink/50">Administración &amp; Parámetros Fiscales</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Carga Documental en Administración y Parámetros del Módulo de Retenciones
                </h3>
                <p className="text-xs text-ink/65">
                  Semáforo de vigencias documentales y panel de configuración por empresa para retener sin errores.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/app/administracion?tab=documentos">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Administración
                </Button>
              </Link>
              <Link to="/app/retenciones">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Retenciones
                </Button>
              </Link>
            </div>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 155" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              {/* Panel Izquierdo: Administración Documentos + Semáforo */}
              <rect x="8" y="10" width="338" height="135" rx="8" fill="currentColor" fillOpacity="0.05" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="24" y="30" fill="#38bdf8" fontSize="9.5" fontWeight="bold">ADMINISTRACIÓN · DOCUMENTOS (HASTA 10 / LOTE)</text>
              {/* Carpeta / archivo SVG */}
              <rect x="24" y="42" width="128" height="86" rx="5" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.3" />
              <text x="88" y="60" fill="currentColor" fontSize="8.5" fontWeight="bold" textAnchor="middle">RIF · Solvencias · Pólizas</text>
              <rect x="36" y="70" width="104" height="12" rx="2" fill="#22c55e" fillOpacity="0.25" />
              <text x="88" y="79" fill="#22c55e" fontSize="7.5" fontWeight="bold" textAnchor="middle">Vigente (&gt; 60 días)</text>
              <rect x="36" y="87" width="104" height="12" rx="2" fill="#f59e0b" fillOpacity="0.25" />
              <text x="88" y="96" fill="#f59e0b" fontSize="7.5" fontWeight="bold" textAnchor="middle">Aviso 60d / 30d / 15d</text>
              <rect x="36" y="104" width="104" height="12" rx="2" fill="#f43f5e" fillOpacity="0.25" />
              <text x="88" y="113" fill="#fb7185" fontSize="7.5" fontWeight="bold" textAnchor="middle">Vencido → Pulsar Renovar</text>

              <rect x="166" y="42" width="166" height="86" rx="5" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.25" />
              <text x="178" y="60" fill="#ea580c" fontSize="8.5" fontWeight="bold">Multi-Empresa en Cabecera</text>
              <text x="178" y="76" fill="currentColor" fontSize="7.8">1. Elija Empresa (MITS u otra)</text>
              <text x="178" y="91" fill="currentColor" fontSize="7.8">2. Suba PDFs y fije vencimiento</text>
              <text x="178" y="106" fill="currentColor" fontSize="7.8">3. Sincroniza padrón hacia Retenciones</text>

              <line x1="346" y1="78" x2="386" y2="78" stroke="#ea580c" strokeWidth="2" markerEnd="url(#dlv-arrow-orange)" />

              {/* Panel Derecho: Retenciones ⚙ Parámetros */}
              <rect x="390" y="10" width="342" height="135" rx="8" fill="currentColor" fillOpacity="0.05" stroke="#a855f7" strokeWidth="1.5" />
              <text x="406" y="30" fill="#c084fc" fontSize="9.5" fontWeight="bold">RETENCIONES · CONSOLA «⚙ PARÁMETROS»</text>

              <rect x="406" y="42" width="150" height="86" rx="5" fill="currentColor" fillOpacity="0.06" stroke="#ea580c" strokeOpacity="0.6" />
              <text x="418" y="59" fill="#ea580c" fontSize="8.2" fontWeight="bold">AJUSTES INICIALES</text>
              <text x="418" y="75" fill="currentColor" fontSize="7.6">• Ficha fiscal, Firma &amp; Sello</text>
              <text x="418" y="89" fill="currentColor" fontSize="7.6">• Estatus Kanban elegibles</text>
              <text x="418" y="103" fill="currentColor" fontSize="7.6">• Gestión de empresas &amp; Buzón</text>
              <text x="418" y="117" fill="currentColor" fontSize="7.6">• Perfil fiscal por proveedor</text>

              <rect x="568" y="42" width="150" height="86" rx="5" fill="currentColor" fillOpacity="0.06" stroke="#a855f7" strokeOpacity="0.65" />
              <text x="580" y="59" fill="#c084fc" fontSize="8.2" fontWeight="bold">AJUSTES AVANZADOS</text>
              <text x="580" y="75" fill="currentColor" fontSize="7.6">• Agente IVA / Esp. (IGTF)</text>
              <text x="580" y="89" fill="currentColor" fontSize="7.6">• Conceptos ISLR (Dec. 1.808)</text>
              <text x="580" y="103" fill="currentColor" fontSize="7.6">• UT, % IVA (75/100) y Supuestos</text>
              <text x="580" y="117" fill="currentColor" fontSize="7.6">• Serie R14 inicial y Períodos</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 13: CONTROL DE DESPACHO Y FORMATO DE SALIDA AUTORIZADA (SVG) */}
      {/* ========================================================================= */}
      {coincide('ROMANA') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <ClipboardCheck className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 font-mono">
                    CASO 13 · SEGURIDAD Y DESPACHO
                  </span>
                  <span className="text-2xs text-ink/50">Control de Despacho &amp; Garita</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Control de Despacho Diario y Formato de Salida Autorizada
                </h3>
                <p className="text-xs text-ink/65">
                  Garita de salida con evidencia fotográfica, triple firma y trazabilidad separada en Control de Despacho.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/app/control-despacho">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Control Despacho
                </Button>
              </Link>
              <Link to="/app/salidas">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Salidas
                </Button>
              </Link>
            </div>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 135" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              {/* Camión saliendo + Garita SVG */}
              <rect x="8" y="98" width="215" height="6" rx="2" fill="currentColor" fillOpacity="0.3" />
              <g transform="translate(22, 42)">
                <rect x="0" y="14" width="68" height="30" rx="3" fill="#b45309" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.5" />
                <path d="M 68,44 L 68,18 L 88,18 L 96,28 L 96,44 Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="18" cy="48" r="8" fill="#18181b" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="52" cy="48" r="8" fill="#18181b" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="82" cy="48" r="8" fill="#18181b" stroke="currentColor" strokeWidth="1.4" />
              </g>
              {/* Barrera Garita */}
              <rect x="148" y="66" width="12" height="32" fill="#71717a" rx="1" />
              <line x1="154" y1="68" x2="205" y2="30" stroke="#ea580c" strokeWidth="4" strokeLinecap="round" />
              <text x="180" y="20" fill="#ea580c" fontSize="8" fontWeight="bold" textAnchor="middle">GARITA</text>

              <line x1="226" y1="68" x2="262" y2="68" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#dlv-arrow-sky)" />

              {/* Paso Fotos y 3 Firmas */}
              <rect x="266" y="22" width="214" height="92" rx="7" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="373" y="42" fill="#38bdf8" fontSize="9" fontWeight="bold" textAnchor="middle">📷 ANEXO Y FIRMAS DE SALIDA</text>
              <text x="373" y="59" fill="currentColor" fontSize="8" textAnchor="middle">Foto de carga visible + Precinto</text>
              <rect x="282" y="70" width="56" height="28" rx="3" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.25" />
              <text x="310" y="87" fill="currentColor" fontSize="7.2" textAnchor="middle">Despachador</text>
              <rect x="345" y="70" width="56" height="28" rx="3" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.25" />
              <text x="373" y="87" fill="currentColor" fontSize="7.2" textAnchor="middle">Conductor</text>
              <rect x="408" y="70" width="56" height="28" rx="3" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.25" />
              <text x="436" y="87" fill="currentColor" fontSize="7.2" textAnchor="middle">Vigilante</text>

              <line x1="480" y1="68" x2="516" y2="68" stroke="#22c55e" strokeWidth="1.8" markerEnd="url(#dlv-arrow-green)" />

              {/* Planilla + PDF */}
              <rect x="520" y="22" width="212" height="92" rx="7" fill="#22c55e" fillOpacity="0.09" stroke="#22c55e" strokeWidth="1.6" />
              <text x="626" y="44" fill="#22c55e" fontSize="9" fontWeight="bold" textAnchor="middle">PDF LIMPIO + AUDITORÍA</text>
              <text x="626" y="63" fill="currentColor" fontSize="8" textAnchor="middle">Oculta filas sin usar automáticamente</text>
              <text x="626" y="81" fill="currentColor" fontSize="8" textAnchor="middle">/app/control-despacho audita viajes</text>
              <text x="626" y="96" fill="currentColor" fillOpacity="0.7" fontSize="7.4" textAnchor="middle">sin dar permiso a editar báscula</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 14: BUZÓN MÓVIL, MULTI-EMPRESA, TXT IVA Y XML ISLR (SVG) */}
      {/* ========================================================================= */}
      {coincide('FISCAL') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <Smartphone className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 font-mono">
                    CASO 14 · CAPTACIÓN MÓVIL Y SENIAT
                  </span>
                  <span className="text-2xs text-ink/50">Buzón Teléfono &amp; Declaración</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Buzón Móvil Multi-Empresa, Control de Retenciones y Exportación TXT/XML
                </h3>
                <p className="text-xs text-ink/65">
                  Captura móvil desde obra hasta emisión de comprobante R14 y archivo oficial para SENIAT.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/app/retenciones?tab=buzon">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Buzón Móvil
                </Button>
              </Link>
              <Link to="/app/retenciones?tab=reportes">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Reportes TXT/XML
                </Button>
              </Link>
            </div>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 140" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              {/* Teléfono SVG */}
              <rect x="20" y="14" width="76" height="112" rx="10" fill="#18181b" stroke="#38bdf8" strokeWidth="1.8" />
              <rect x="27" y="26" width="62" height="78" rx="4" fill="#09090b" />
              <text x="58" y="48" fill="#38bdf8" fontSize="14" textAnchor="middle">📷</text>
              <text x="58" y="68" fill="#ffffff" fontSize="7.5" fontWeight="bold" textAnchor="middle">FACTURA</text>
              <text x="58" y="82" fill="#ea580c" fontSize="7" textAnchor="middle">Vista Teléfono</text>
              <text x="58" y="96" fill="#a1a1aa" fontSize="6.5" textAnchor="middle">+ Empresa</text>

              <line x1="96" y1="70" x2="146" y2="70" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#dlv-arrow-sky)" />

              {/* Buzón */}
              <rect x="150" y="34" width="144" height="72" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#f59e0b" strokeWidth="1.6" />
              <text x="222" y="54" fill="#f59e0b" fontSize="8.8" fontWeight="bold" textAnchor="middle">📥 BUZÓN MÓVIL / POR HACER</text>
              <text x="222" y="71" fill="currentColor" fontSize="8" textAnchor="middle">Verifica RIF, N° Control</text>
              <text x="222" y="85" fill="currentColor" fontSize="7.8" textAnchor="middle">«Retener» o «No aplica»</text>

              <line x1="294" y1="70" x2="340" y2="70" stroke="#ea580c" strokeWidth="1.8" markerEnd="url(#dlv-arrow-orange)" />

              {/* Emisión R14 */}
              <rect x="344" y="30" width="158" height="80" rx="6" fill="#ea580c" fillOpacity="0.1" stroke="#ea580c" strokeWidth="1.7" />
              <text x="423" y="50" fill="#ea580c" fontSize="9" fontWeight="bold" textAnchor="middle">COMPROBANTE R14</text>
              <text x="423" y="66" fill="currentColor" fontSize="8" textAnchor="middle">IVA (75/100%) · ISLR Dec. 1808</text>
              <text x="423" y="80" fill="currentColor" fontSize="8" textAnchor="middle">Municipal / IGTF por empresa</text>
              <text x="423" y="94" fill="currentColor" fillOpacity="0.65" fontSize="7.4" textAnchor="middle">PDF + sello vigente</text>

              <path d="M 502,55 L 552,36" stroke="#22c55e" strokeWidth="1.7" markerEnd="url(#dlv-arrow-green)" />
              <path d="M 502,85 L 552,104" stroke="#22c55e" strokeWidth="1.7" markerEnd="url(#dlv-arrow-green)" />

              {/* TXT & XML */}
              <rect x="556" y="14" width="174" height="48" rx="6" fill="#22c55e" fillOpacity="0.11" stroke="#22c55e" strokeWidth="1.5" />
              <text x="643" y="34" fill="#22c55e" fontSize="8.8" fontWeight="bold" textAnchor="middle">📄 TXT SENIAT IVA</text>
              <text x="643" y="48" fill="currentColor" fontSize="7.8" textAnchor="middle">16 campos tabulados (AAAAMM)</text>

              <rect x="556" y="78" width="174" height="48" rx="6" fill="#22c55e" fillOpacity="0.11" stroke="#22c55e" strokeWidth="1.5" />
              <text x="643" y="98" fill="#22c55e" fontSize="8.8" fontWeight="bold" textAnchor="middle">📄 XML SENIAT ISLR</text>
              <text x="643" y="112" fill="currentColor" fontSize="7.8" textAnchor="middle">Consolidado por período fiscal</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 15: COMPRA DIRECTA VS SERVICIOS VS GASTOS (SVG) */}
      {/* ========================================================================= */}
      {coincide('COMPRAS') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <Receipt className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 font-mono">
                    CASO 15 · CANALES ALTERNOS DE COMPRA
                  </span>
                  <span className="text-2xs text-ink/50">Directa, Servicios y Gastos</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Decisión de Canal: Compra Directa vs Solicitud de Servicio vs Gastos
                </h3>
                <p className="text-xs text-ink/65">
                  Árbol de decisión visual según el tipo de desembolso e impacto en almacén.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/app/compras/directa">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Compra Directa
                </Button>
              </Link>
              <Link to="/app/gastos">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Gastos
                </Button>
              </Link>
            </div>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 148" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              <polygon points="82,34 152,74 82,114 12,74" fill="currentColor" fillOpacity="0.08" stroke="#f59e0b" strokeWidth="1.8" />
              <text x="82" y="70" fill="#f59e0b" fontSize="8.5" fontWeight="bold" textAnchor="middle">¿QUÉ SE</text>
              <text x="82" y="82" fill="currentColor" fontSize="8.5" fontWeight="bold" textAnchor="middle">TRAMITA?</text>

              <path d="M 152,60 L 240,28" stroke="#38bdf8" strokeWidth="1.7" markerEnd="url(#dlv-arrow-sky)" />
              <line x1="152" y1="74" x2="240" y2="74" stroke="#f59e0b" strokeWidth="1.7" markerEnd="url(#dlv-arrow-amber)" />
              <path d="M 152,88 L 240,120" stroke="#22c55e" strokeWidth="1.7" markerEnd="url(#dlv-arrow-green)" />

              {/* Canal 1 */}
              <rect x="244" y="8" width="486" height="38" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" strokeWidth="1.4" />
              <text x="262" y="30" fill="#38bdf8" fontSize="9" fontWeight="bold">🛒 COMPRA DIRECTA</text>
              <text x="415" y="30" fill="currentColor" fontSize="8">Emergencia puntual sin licitación → Registra soporte directo (/app/compras/directa)</text>

              {/* Canal 2 */}
              <rect x="244" y="55" width="486" height="38" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#f59e0b" strokeWidth="1.4" />
              <text x="262" y="77" fill="#f59e0b" fontSize="9" fontWeight="bold">🛠 SOLICITUD SERVICIO</text>
              <text x="415" y="77" fill="currentColor" fontSize="8">Intangible (reparación/gas/grúa) → «🔧 Servicio realizado» sin entrar a depósito</text>

              {/* Canal 3 */}
              <rect x="244" y="102" width="486" height="38" rx="6" fill="#22c55e" fillOpacity="0.08" stroke="#22c55e" strokeWidth="1.4" />
              <text x="262" y="124" fill="#22c55e" fontSize="9" fontWeight="bold">🧾 MÓDULO GASTOS</text>
              <text x="415" y="124" fill="currentColor" fontSize="8">Factura física / caja chica con categoría, moneda y fotografía (/app/gastos)</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 16: REVISIÓN PREVIA DE ALMACÉN ANTES DE COMPRAS (SVG) */}
      {/* ========================================================================= */}
      {coincide('COMPRAS') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 font-mono">
                    CASO 16 · CONTROL PREVIO DE STOCK
                  </span>
                  <span className="text-2xs text-ink/50">Revisión Almacén en Pedidos</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Filtro «🔍 Revisión Almacén»: Despacho Interno vs Compra del Faltante
                </h3>
                <p className="text-xs text-ink/65">
                  Compuerta visual que divide lo disponible en Almacén General del remanente real por cotizar.
                </p>
              </div>
            </div>
            <Link to="/app/pedidos?scope=almacen_revision">
              <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                Ir a Revisión Almacén
              </Button>
            </Link>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 135" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              <rect x="10" y="38" width="160" height="58" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" strokeWidth="1.6" />
              <text x="90" y="59" fill="#38bdf8" fontSize="8.8" fontWeight="bold" textAnchor="middle">SOLICITUD DE PEDIDO</text>
              <text x="90" y="75" fill="currentColor" fontSize="8.5" textAnchor="middle">Ej: Solicitan 10 Filtros</text>

              <line x1="170" y1="67" x2="220" y2="67" stroke="#38bdf8" strokeWidth="1.8" markerEnd="url(#dlv-arrow-sky)" />

              {/* Estante Almacén */}
              <rect x="224" y="28" width="176" height="78" rx="6" fill="currentColor" fillOpacity="0.08" stroke="#f59e0b" strokeWidth="1.8" />
              <text x="312" y="49" fill="#f59e0b" fontSize="8.8" fontWeight="bold" textAnchor="middle">🔍 REVISIÓN ALMACÉN</text>
              <text x="312" y="65" fill="currentColor" fontSize="8" textAnchor="middle">Estante tiene: 4 en stock</text>
              <text x="312" y="81" fill="#ea580c" fontSize="8" fontWeight="bold" textAnchor="middle">Faltan: 6 («A comprar»)</text>

              <path d="M 400,50 L 464,34" stroke="#22c55e" strokeWidth="1.8" markerEnd="url(#dlv-arrow-green)" />
              <path d="M 400,84 L 464,100" stroke="#ea580c" strokeWidth="1.8" markerEnd="url(#dlv-arrow-orange)" />

              <rect x="468" y="10" width="262" height="48" rx="6" fill="#22c55e" fillOpacity="0.1" stroke="#22c55e" strokeWidth="1.6" />
              <text x="599" y="30" fill="#22c55e" fontSize="8.8" fontWeight="bold" textAnchor="middle">4 UDS → SALIDA INTERNA (/app/salidas)</text>
              <text x="599" y="44" fill="currentColor" fontSize="7.8" textAnchor="middle">Si cubre el 100%, cierra aquí como Atendida Almacén</text>

              <rect x="468" y="76" width="262" height="48" rx="6" fill="#ea580c" fillOpacity="0.1" stroke="#ea580c" strokeWidth="1.6" />
              <text x="599" y="96" fill="#ea580c" fontSize="8.8" fontWeight="bold" textAnchor="middle">6 UDS → COMPRAS («A COMPRAR»)</text>
              <text x="599" y="110" fill="currentColor" fontSize="7.8" textAnchor="middle">Solo el faltante avanza a cotización y aprobación de OC</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 17: TRASLADOS, MANDAR AL TALLER Y CONTEO FÍSICO (SVG) */}
      {/* ========================================================================= */}
      {coincide('ALMACEN') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <ArrowLeftRight className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 font-mono">
                    CASO 17 · MOVIMIENTOS DE DEPÓSITO
                  </span>
                  <span className="text-2xs text-ink/50">Traslados, Taller y Conteos</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Traslados entre Almacenes, Mandar al Taller (Reparables) y Conteo Físico
                </h3>
                <p className="text-xs text-ink/65">
                  Circuito visual de traslado espejo, ciclo cerrado de reparación en taller y auditoría ciega en estante.
                </p>
              </div>
            </div>
            <Link to="/app/inventario">
              <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                Ir a Inventario
              </Button>
            </Link>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 155" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              {/* Bahía Origen -> Destino */}
              <rect x="10" y="14" width="170" height="58" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="95" y="36" fill="#38bdf8" fontSize="8.8" fontWeight="bold" textAnchor="middle">ALMACÉN ORIGEN</text>
              <text x="95" y="52" fill="currentColor" fontSize="8" textAnchor="middle">Descuenta cantidad (−)</text>

              <line x1="184" y1="43" x2="296" y2="43" stroke="#ea580c" strokeWidth="2" markerEnd="url(#dlv-arrow-orange)" />
              <text x="240" y="34" fill="#ea580c" fontSize="8" fontWeight="bold" textAnchor="middle">⇄ Trasladar</text>

              <rect x="300" y="14" width="175" height="58" rx="6" fill="#22c55e" fillOpacity="0.09" stroke="#22c55e" strokeWidth="1.5" />
              <text x="387" y="36" fill="#22c55e" fontSize="8.8" fontWeight="bold" textAnchor="middle">ALMACÉN DESTINO</text>
              <text x="387" y="52" fill="currentColor" fontSize="8" textAnchor="middle">Acredita espejo (+)</text>

              {/* Circuito Taller Reparables */}
              <rect x="10" y="92" width="465" height="50" rx="6" fill="currentColor" fillOpacity="0.05" stroke="#f59e0b" strokeWidth="1.5" />
              <text x="24" y="114" fill="#f59e0b" fontSize="8.8" fontWeight="bold">🔧 CICLO REPARABLE:</text>
              <text x="150" y="114" fill="currentColor" fontSize="8">Pieza con check «Mandar al taller» →</text>
              <text x="150" y="129" fill="currentColor" fillOpacity="0.8" fontSize="7.8">Operaciones › Mandar al taller → Reparación → Retorno disponible</text>

              {/* Panel Conteo Físico & Sin Costo */}
              <rect x="498" y="14" width="232" height="128" rx="7" fill="currentColor" fillOpacity="0.06" stroke="#ea580c" strokeWidth="1.5" />
              <text x="614" y="38" fill="#ea580c" fontSize="9" fontWeight="bold" textAnchor="middle">📋 AUDITORÍA DE DEPÓSITO</text>
              <rect x="514" y="50" width="200" height="36" rx="4" fill="currentColor" fillOpacity="0.07" />
              <text x="614" y="66" fill="currentColor" fontSize="8" fontWeight="bold" textAnchor="middle">Acta de conteo físico</text>
              <text x="614" y="79" fill="currentColor" fillOpacity="0.7" fontSize="7.3" textAnchor="middle">Impresión a ciegas sin mostrar stock teórico</text>
              <rect x="514" y="94" width="200" height="36" rx="4" fill="#f59e0b" fillOpacity="0.14" />
              <text x="614" y="110" fill="#f59e0b" fontSize="8" fontWeight="bold" textAnchor="middle">⚠ Botón Sin Costo</text>
              <text x="614" y="123" fill="currentColor" fillOpacity="0.8" fontSize="7.3" textAnchor="middle">Filtra stock propio pendiente por valorar</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 18: FACTURACIÓN CONSOLIDADA Y NOTA DE DÉBITO BCV (SVG) */}
      {/* ========================================================================= */}
      {coincide('VENTAS') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <FileText className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 font-mono">
                    CASO 18 · VENTAS Y FACTURACIÓN
                  </span>
                  <span className="text-2xs text-ink/50">Ciclo Comercial Completo</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  De Cotización a Factura Consolidada, Cobros y Notas de Débito / Crédito
                </h3>
                <p className="text-xs text-ink/65">
                  Embudo visual de múltiples viajes despachados hacia factura única y ajuste cambiario oficial.
                </p>
              </div>
            </div>
            <Link to="/app/facturacion">
              <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                Ir a Facturación
              </Button>
            </Link>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 140" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              {/* Notas de Entrega */}
              <rect x="10" y="14" width="128" height="30" rx="4" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" />
              <text x="74" y="33" fill="currentColor" fontSize="8" textAnchor="middle">NE-101 · 15.2 tn</text>
              <rect x="10" y="54" width="128" height="30" rx="4" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" />
              <text x="74" y="73" fill="currentColor" fontSize="8" textAnchor="middle">NE-102 · 18.4 tn</text>
              <rect x="10" y="94" width="128" height="30" rx="4" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" />
              <text x="74" y="113" fill="currentColor" fontSize="8" textAnchor="middle">NE-103 · 14.9 tn</text>

              <path d="M 138,29 L 198,64" stroke="#ea580c" strokeWidth="1.6" markerEnd="url(#dlv-arrow-orange)" />
              <line x1="138" y1="69" x2="198" y2="69" stroke="#ea580c" strokeWidth="1.6" markerEnd="url(#dlv-arrow-orange)" />
              <path d="M 138,109 L 198,74" stroke="#ea580c" strokeWidth="1.6" markerEnd="url(#dlv-arrow-orange)" />

              {/* Factura Consolidada */}
              <rect x="202" y="34" width="180" height="70" rx="7" fill="#ea580c" fillOpacity="0.1" stroke="#ea580c" strokeWidth="1.7" />
              <text x="292" y="55" fill="#ea580c" fontSize="9" fontWeight="bold" textAnchor="middle">FACTURA CONSOLIDADA</text>
              <text x="292" y="70" fill="currentColor" fontSize="8" textAnchor="middle">«Facturar seleccionadas»</text>
              <text x="292" y="85" fill="currentColor" fillOpacity="0.7" fontSize="7.4" textAnchor="middle">Totaliza viajes · Tasa origen T1</text>

              <path d="M 382,56 L 444,36" stroke="#f59e0b" strokeWidth="1.7" markerEnd="url(#dlv-arrow-amber)" />
              <path d="M 382,82 L 444,102" stroke="#f43f5e" strokeWidth="1.7" markerEnd="url(#dlv-arrow-rose)" />

              {/* Nota Débito */}
              <rect x="448" y="12" width="282" height="50" rx="6" fill="#22c55e" fillOpacity="0.09" stroke="#22c55e" strokeWidth="1.5" />
              <text x="589" y="31" fill="#22c55e" fontSize="8.8" fontWeight="bold" textAnchor="middle">Tasa cobro T2 &gt; T1 → NOTA DE DÉBITO</text>
              <text x="589" y="46" fill="currentColor" fontSize="7.8" textAnchor="middle">Ajusta base imponible e IVA del diferencial cambiario</text>

              {/* Nota Crédito */}
              <rect x="448" y="76" width="282" height="50" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#f43f5e" strokeWidth="1.5" />
              <text x="589" y="95" fill="#fb7185" fontSize="8.8" fontWeight="bold" textAnchor="middle">Devolución / Descuento → NOTA DE CRÉDITO</text>
              <text x="589" y="110" fill="currentColor" fontSize="7.8" textAnchor="middle">Reversa monto fiscal sin borrar la factura del libro</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 19: PERSONAL, ASISTENCIA, COMEDOR Y NÓMINA 0163 (SVG) */}
      {/* ========================================================================= */}
      {coincide('NOMINA') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <Users className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 font-mono">
                    CASO 19 · TALENTO HUMANO Y NÓMINA
                  </span>
                  <span className="text-2xs text-ink/50">Ciclo Quincenal Integral</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Asistencia Diaria, Comedor QR, Nómina Tesoro (0163) y Finiquito
                </h3>
                <p className="text-xs text-ink/65">
                  Flujo visual desde marcación en frente y comedor hasta dispersión bancaria y solvencia al egresar.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/app/asistencia">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Asistencia
                </Button>
              </Link>
              <Link to="/app/nomina">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Nómina
                </Button>
              </Link>
            </div>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 135" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              <rect x="8" y="16" width="166" height="44" rx="5" fill="currentColor" fillOpacity="0.06" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="91" y="34" fill="#38bdf8" fontSize="8.5" fontWeight="bold" textAnchor="middle">📋 ASISTENCIA DIARIA</text>
              <text x="91" y="48" fill="currentColor" fontSize="7.6" textAnchor="middle">Días, reposos, faltas y extras</text>

              <rect x="8" y="74" width="166" height="44" rx="5" fill="currentColor" fillOpacity="0.06" stroke="#f59e0b" strokeWidth="1.5" />
              <text x="91" y="92" fill="#f59e0b" fontSize="8.5" fontWeight="bold" textAnchor="middle">🍽 COMEDOR CARNET QR</text>
              <text x="91" y="106" fill="currentColor" fontSize="7.6" textAnchor="middle">1 ración/turno (10m corrección)</text>

              <path d="M 174,38 L 222,58" stroke="#38bdf8" strokeWidth="1.6" markerEnd="url(#dlv-arrow-sky)" />
              <path d="M 174,96 L 222,76" stroke="#f59e0b" strokeWidth="1.6" markerEnd="url(#dlv-arrow-amber)" />

              <rect x="226" y="34" width="154" height="66" rx="6" fill="#ea580c" fillOpacity="0.1" stroke="#ea580c" strokeWidth="1.6" />
              <text x="303" y="54" fill="#ea580c" fontSize="8.8" fontWeight="bold" textAnchor="middle">NÓMINA / PRENÓMINA</text>
              <text x="303" y="70" fill="currentColor" fontSize="7.8" textAnchor="middle">Cruza días + préstamos</text>
              <text x="303" y="83" fill="currentColor" fontSize="7.6" textAnchor="middle">Cierra período quincenal</text>

              <line x1="380" y1="67" x2="414" y2="67" stroke="#ea580c" strokeWidth="1.8" markerEnd="url(#dlv-arrow-orange)" />

              <rect x="418" y="34" width="150" height="66" rx="6" fill="currentColor" fillOpacity="0.06" stroke="#22c55e" strokeWidth="1.5" />
              <text x="493" y="53" fill="#22c55e" fontSize="8.5" fontWeight="bold" textAnchor="middle">🏦 TESORO 0163</text>
              <text x="493" y="69" fill="currentColor" fontSize="7.6" textAnchor="middle">20 dígitos · Empieza 0163</text>
              <text x="493" y="82" fill="currentColor" fontSize="7.6" textAnchor="middle">Archivo 44 cols masivo</text>

              <line x1="568" y1="67" x2="598" y2="67" stroke="#22c55e" strokeWidth="1.8" markerEnd="url(#dlv-arrow-green)" />

              <rect x="602" y="34" width="130" height="66" rx="6" fill="#22c55e" fillOpacity="0.1" stroke="#22c55e" strokeWidth="1.5" />
              <text x="667" y="54" fill="#22c55e" fontSize="8.3" fontWeight="bold" textAnchor="middle">FINIQUITO RRHH</text>
              <text x="667" y="69" fill="currentColor" fontSize="7.5" textAnchor="middle">Exige Solvencia de</text>
              <text x="667" y="81" fill="currentColor" fontSize="7.5" textAnchor="middle">Asignaciones primero</text>
            </svg>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* CASO 20: USUARIOS, AUDITORÍA INMUTABLE Y PWA/PUSH (SVG) */}
      {/* ========================================================================= */}
      {coincide('SISTEMA') && (
        <section className="rounded-card border border-hairline bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-control bg-tierra-600/10 text-tierra-600 flex items-center justify-center shrink-0">
                <Shield className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-violet-500/15 text-violet-600 font-mono">
                    CASO 20 · GOBERNANZA Y DISPOSITIVO
                  </span>
                  <span className="text-2xs text-ink/50">Seguridad, Auditoría &amp; App Móvil</span>
                </div>
                <h3 className="font-titular text-base sm:text-lg font-bold text-ink">
                  Control de Accesos, Auditoría Inmutable (Timeline/Fichas) y PWA + Push
                </h3>
                <p className="text-xs text-ink/65">
                  Arquitectura de seguridad por almacén/rol, bitácora en base de datos y sincronización de notificaciones en equipo.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/app/config/usuarios">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Usuarios
                </Button>
              </Link>
              <Link to="/app/cuenta">
                <Button size="sm" variant="outline" icon={<ExternalLink className="size-3.5" />}>
                  Mi Cuenta / PWA
                </Button>
              </Link>
            </div>
          </div>

          <div className="w-full bg-canvas/80 rounded-control border border-hairline p-4 overflow-x-auto">
            <svg viewBox="0 0 740 140" className="w-full min-w-[660px] h-auto text-ink" fill="none">
              <DefsFlechasSvg />
              {/* Usuarios y Almacenes */}
              <rect x="8" y="18" width="214" height="104" rx="7" fill="currentColor" fillOpacity="0.06" stroke="#ea580c" strokeWidth="1.5" />
              <text x="115" y="40" fill="#ea580c" fontSize="9" fontWeight="bold" textAnchor="middle">🔐 USUARIOS Y PERMISOS</text>
              <text x="115" y="58" fill="currentColor" fontSize="8" textAnchor="middle">Rol + Lectura / Escritura</text>
              <text x="115" y="74" fill="currentColor" fontSize="8" textAnchor="middle">+ Almacenes permitidos</text>
              <text x="115" y="96" fill="currentColor" fillOpacity="0.65" fontSize="7.4" textAnchor="middle">/app/config/usuarios</text>

              <line x1="222" y1="70" x2="254" y2="70" stroke="#a855f7" strokeWidth="1.8" markerEnd="url(#dlv-arrow-sky)" />

              {/* Auditoría Timeline visual */}
              <rect x="258" y="18" width="234" height="104" rx="7" fill="currentColor" fillOpacity="0.06" stroke="#a855f7" strokeWidth="1.5" />
              <text x="375" y="39" fill="#c084fc" fontSize="9" fontWeight="bold" textAnchor="middle">🛡️ AUDITORÍA INMUTABLE (ADMIN)</text>
              <line x1="286" y1="52" x2="286" y2="108" stroke="#ea580c" strokeWidth="2.2" />
              <circle cx="286" cy="58" r="4" fill="#22c55e" />
              <circle cx="286" cy="80" r="4" fill="#ea580c" />
              <circle cx="286" cy="102" r="4" fill="#38bdf8" />
              <text x="300" y="61" fill="currentColor" fontSize="7.8">Timeline + Antes → Después</text>
              <text x="300" y="83" fill="currentColor" fontSize="7.8">Reporte Dinámico (Fichas / Tabla)</text>
              <text x="300" y="105" fill="currentColor" fontSize="7.8">Exportar PDF / Excel / CSV</text>

              <line x1="492" y1="70" x2="524" y2="70" stroke="#22c55e" strokeWidth="1.8" markerEnd="url(#dlv-arrow-green)" />

              {/* PWA + Push */}
              <rect x="528" y="18" width="204" height="104" rx="7" fill="#22c55e" fillOpacity="0.09" stroke="#22c55e" strokeWidth="1.6" />
              <text x="630" y="40" fill="#22c55e" fontSize="9" fontWeight="bold" textAnchor="middle">📲 PWA Y PUSH (/app/cuenta)</text>
              <text x="630" y="59" fill="currentColor" fontSize="8" textAnchor="middle">Instalar App (Chrome / iOS Safari)</text>
              <text x="630" y="75" fill="currentColor" fontSize="8" textAnchor="middle">SW Activo + Permiso + Sonido</text>
              <text x="630" y="95" fill="currentColor" fillOpacity="0.7" fontSize="7.4" textAnchor="middle">Filtros push por módulo habilitado</text>
            </svg>
          </div>
        </section>
      )}
    </>
  )
}

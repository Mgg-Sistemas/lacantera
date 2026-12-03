import { pdfSafe } from '@/shared/lib/pdfSafe'
import { logoComoImagen } from '@/lib/ficha/logo'
import { fmtMonto, type FilaReporteCompras } from '@/lib/reportesCompras'
import type { Orden } from '@/lib/api/pedidos'
import type { EmpresaPapel } from '@/lib/ficha/papel'

const ordenarCodigo = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

export function resumenOc(filas: readonly FilaReporteCompras[]) {
  const pendientes = filas.filter((f) => (f.grupo === 'por_pagar' || f.grupo === 'cuenta_abierta')
    && f.saldo > 0 && (f.tipo !== 'OC' || /^OC-/i.test(f.codigo)))
  return [...new Map(pendientes.map((f) => [f.origen + ':' + f.id, f])).values()]
    .sort((a, b) => ordenarCodigo.compare(a.codigo, b.codigo))
}

const importeAPagarCentavos = (fila: FilaReporteCompras) => Math.round(fila.saldo * 100)

export async function construirResumenOcPdf(filas: readonly FilaReporteCompras[], periodo: string, empresa: EmpresaPapel, registros: readonly Orden[] = []) {
  const [{ jsPDF }, logo] = await Promise.all([
    import('jspdf'), logoComoImagen(256, false).catch(() => ''),
  ]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pendientes = resumenOc(filas);
  const porId = new Map(registros.map((o) => [o.id, o]));
  const margen = 14;
  const ancho = 182;
  const limite = 282;
  let y = 16;

  const naranja = [255, 138, 0] as const;
  const tinta = [30, 41, 59] as const;
  const gris = [100, 116, 139] as const;
  const inicioTarjetas = 54;

  function encabezado() {
    const cajaLogo = 14;
    if (logo) doc.addImage(logo, 'PNG', margen, 10, cajaLogo, cajaLogo);
    const x = logo ? margen + cajaLogo + 4 : margen;
    doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...tinta);
    doc.text(pdfSafe(empresa.razonSocial), x, 17);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...gris);
    doc.text('RIF: ' + empresa.rif, x, 22);
    doc.setDrawColor(...naranja).setLineWidth(.65).line(margen, 27, margen + ancho, 27);
    doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...tinta);
    doc.text('Resumen de OC y servicios', margen, 38);
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...gris);
    doc.text(pdfSafe(periodo), margen, 45);
    y = inicioTarjetas;
  }

  let primera = true;
  for (const moneda of ['USD', 'Bs'] as const) {
    const todas = pendientes.filter((f) => f.moneda === moneda);
    if (!todas.length) continue;
    if (!primera) doc.addPage();
    primera = false;
    const monedaTexto = moneda === 'USD' ? 'USD' : 'Bs';
    const importe = (n: number) => fmtMonto(n, moneda);
    const ordenes = todas.filter((f) => f.tipo === 'OC');
    const servicios = todas.filter((f) => f.tipo !== 'OC');
    const total = (f: FilaReporteCompras[]) => f.reduce((a, b) => a + importeAPagarCentavos(b), 0) / 100;
    const totalOc = total(ordenes);
    const totalServicios = total(servicios);
    encabezado();
    const indicadores = [
      ['Total de OC', String(ordenes.length)],
      ['Total OC (' + monedaTexto + ')', importe(totalOc)],
      ['Total de servicios', String(servicios.length)],
      ['Total servicios (' + monedaTexto + ')', importe(totalServicios)],
    ];
    const anchoIndicador = (ancho - 12) / indicadores.length;
    for (const [i, [etiqueta, valor]] of indicadores.entries()) {
      const x = margen + i * (anchoIndicador + 4);
      doc.setDrawColor(226, 232, 240).setFillColor(250, 247, 245).setLineWidth(.25).roundedRect(x, y, anchoIndicador, 19, 2, 2, 'FD');
      doc.setFillColor(...naranja).rect(x + 2, y, anchoIndicador - 4, .9, 'F');
      doc.setTextColor(...tinta);
      doc.setFontSize(9).text(etiqueta, x + 4, y + 6);
      doc.setFont('helvetica', 'bold').setFontSize(12).text(valor, x + 4, y + 14, { maxWidth: anchoIndicador - 8 });
      doc.setFont('helvetica', 'normal');
    }
    y += 25;

    const totalConsolidado = totalOc + totalServicios;
    const proveedores = new Map<string, { saldo: number; cantidad: number }>();
    for (const fila of todas) {
      const proveedor = fila.proveedor?.trim() || 'Sin proveedor registrado';
      const grupo = proveedores.get(proveedor) ?? { saldo: 0, cantidad: 0 };
      grupo.saldo += importeAPagarCentavos(fila) / 100;
      grupo.cantidad++;
      proveedores.set(proveedor, grupo);

    }

    function bloqueResumen(titulo: string, monto: number, detalle: string, verde = false) {
      doc.setDrawColor(226, 232, 240).setFillColor(248, 250, 252).roundedRect(margen, y, ancho, 18, 2, 2, 'FD');
      const fondo = verde ? [22, 163, 74] : naranja;
      doc.setFillColor(fondo[0], fondo[1], fondo[2]).rect(margen, y, 1.2, 18, 'F');
      doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(...tinta);
      doc.text(pdfSafe(titulo), margen + 5, y + 6);
      const color = verde ? fondo : tinta;
      doc.setTextColor(color[0], color[1], color[2]);
      doc.text(importe(monto), margen + ancho - 5, y + 6, { align: 'right' });
      doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...gris);
      doc.text(pdfSafe(detalle), margen + 5, y + 13);
      y += 22;
    }

    if (todas.length) {
      bloqueResumen('TOTAL CONSOLIDADO (' + monedaTexto + ')', totalConsolidado, `${todas.length} operaciones · ${proveedores.size} proveedores`, true);
      if (y > limite - 45) { doc.addPage(); encabezado(); }
      doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...naranja);
      doc.text('RESUMEN POR PROVEEDOR', margen, y + 4);
      y += 9;
      const tarjetas = [...proveedores].sort((a, b) => b[1].saldo - a[1].saldo);
      const anchoProveedor = (ancho - 4) / 2;
      for (let i = 0; i < tarjetas.length; i += 2) {
        if (y > limite - 26) { doc.addPage(); encabezado(); }
        tarjetas.slice(i, i + 2).forEach(([proveedor, grupo], j) => {
          const x = margen + j * (anchoProveedor + 4);
          doc.setDrawColor(226, 232, 240).setFillColor(254, 252, 248).roundedRect(x, y, anchoProveedor, 22, 2, 2, 'FD');
          doc.setFillColor(...naranja).rect(x, y + 1, 1.2, 20, 'F');
          doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...tinta);
          const nombre = doc.splitTextToSize(pdfSafe(proveedor), anchoProveedor - 8) as string[];
          doc.text(nombre.slice(0, 2), x + 4, y + 5);
          doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(22, 163, 74);
          doc.text(importe(grupo.saldo), x + 4, y + 17);
          doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...gris);
          doc.text(`${grupo.cantidad} op. · ${(totalConsolidado > 0 ? grupo.saldo / totalConsolidado * 100 : 0).toFixed(1)}%`, x + anchoProveedor - 4, y + 17, { align: 'right' });
        });
        y += 26;
      }
    }

    function dibujarTarjeta(orden: FilaReporteCompras) {
      doc.setFont('helvetica', 'normal').setFontSize(10);
      const detalleOrden = orden.origen === 'orden' ? porId.get(orden.id) : undefined;
      const detalle = [
        ...(orden.grupo === 'cuenta_abierta' ? ['Cuenta a crédito · saldo pendiente'] : []),
        ...(detalleOrden?.solicitante_nombre ? ['Quién solicita: ' + detalleOrden.solicitante_nombre] : []),
        ...(detalleOrden?.unidad_solicitante ? ['Unidad solicitante: ' + detalleOrden.unidad_solicitante] : []),
        'Proveedor: ' + orden.proveedor,
        ...(orden.tipo !== 'OC' && detalleOrden?.finalidad ? ['Finalidad: ' + detalleOrden.finalidad] : []),
        'Nota: ' + (detalleOrden?.notas?.trim() || orden.motivo),
      ];
      const lineas = doc.splitTextToSize(pdfSafe(detalle.join('\n')), ancho - 10) as string[];
      let offset = 0;
      while (offset < lineas.length) {
        const alto = 14 + Math.min(lineas.length - offset, 50) * 4.5;
        if (y + alto > limite && (alto <= limite - inicioTarjetas || limite - y < 35)) {
          doc.addPage();
          encabezado();
        }
        const cantidad = Math.min(lineas.length - offset, Math.floor((limite - y - 14) / 4.5));
        const altoBloque = 14 + cantidad * 4.5;
        doc.setDrawColor(226, 232, 240).setFillColor(254, 252, 248).setLineWidth(.25);
        doc.roundedRect(margen, y, ancho, altoBloque, 2, 2, 'FD');
        doc.setFillColor(...naranja).rect(margen, y + 2, 1, altoBloque - 4, 'F');
        doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...tinta);
        doc.text(pdfSafe(orden.codigo + (offset ? ' (continuación)' : '')), margen + 5, y + 7);
        doc.text(importe(importeAPagarCentavos(orden) / 100), margen + ancho - 5, y + 7, { align: 'right' });
        doc.setFont('helvetica', 'normal').setFontSize(10);
        lineas.slice(offset, offset + cantidad).forEach((linea, i) => doc.text(linea, margen + 5, y + 13 + i * 4.5));
        offset += cantidad;
        y += altoBloque + 4;
      }
    }
    const grupos: [string, FilaReporteCompras[]][] = [
      ['Órdenes de compra', ordenes.filter((f) => f.grupo !== 'cuenta_abierta')],
      ['Servicios', servicios.filter((f) => f.grupo !== 'cuenta_abierta')],
      ['Cuentas a crédito pendientes', [...ordenes, ...servicios].filter((f) => f.grupo === 'cuenta_abierta')],
    ];
    for (const [titulo, filas] of grupos) {
      if (!filas.length) continue;
      if (limite - y < 46) { doc.addPage(); encabezado(); }
      doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...tinta);
      doc.text(pdfSafe(titulo), margen, y + 4);
      y += 9;
      for (const fila of filas) dibujarTarjeta(fila);
    }
  }
  if (primera) {
    encabezado();
    doc.text('No hay órdenes o servicios pendientes de pago.', margen, y);
  }
  const paginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina++) {
    doc.setPage(pagina);
    doc.setDrawColor(226, 232, 240).setLineWidth(.25).line(margen, 285, margen + ancho, 285);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...gris);
    doc.text('Reporte de Compras', margen, 290);
    doc.text('Página ' + pagina + ' / ' + paginas, margen + ancho, 290, { align: 'right' });
  }
  return doc;
}

export async function armarResumenOcPdf(
  filas: readonly FilaReporteCompras[], periodo: string, empresa: EmpresaPapel, registros: readonly Orden[],
) {
  const doc = await construirResumenOcPdf(filas, periodo, empresa, registros);
  return { blob: doc.output('blob'), nombre: 'resumen-de-oc-y-servicios.pdf' };
}

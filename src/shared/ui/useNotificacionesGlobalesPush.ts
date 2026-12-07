/* ============================================================
   La Cantera · Hook Global de Notificaciones Push & Recordatorios
   ------------------------------------------------------------
   Se monta una única vez en AppLayout para mantener vivas:
   1. Las notificaciones nativas en segundo plano al llegar eventos
      nuevos en Realtime (`public.notificaciones`).
   2. Las alertas de vigencia documental de Administración (1 vez por
      sesión si el usuario tiene acceso a COMPRAS).
   3. Los recordatorios programados de fin de jornada (retenciones,
      administración y centro de costo / acopio).
   ============================================================ */
import { useEffect, useRef } from 'react';
import { useNotificaciones } from '@/lib/api/notificaciones';
import { useMisRoles } from '@/lib/api/catalogo';
import { useMiPerfil, useMisPermisos } from '@/lib/api/usuarios';
import { useSesion } from '@/lib/sesion';
import { fuePushEmitidoLocalmente } from '@/shared/lib/notify';
import { playNotificationSound } from '@/shared/lib/sound';
import {
  configurarPermisosPush,
  emitirWebPush,
  isPushHabilitado,
  sincronizarSuscripcionPushExistente,
  type ModuloNotifKey,
} from '@/shared/lib/webpush';
import { useRecordatorioJornada } from '@/shared/ui/RecordatorioJornada';
import { crearRepoSupabase } from '@/modules/administracion/admin.repository';
import {
  dispararSonidoAlertaAdmin,
  emitirNotificacionPushNativa,
  evaluarAlertasDocumentos,
} from '@/modules/administracion/notificacionesAdministracion';

const SESSION_PUSH_IDS_KEY = 'lacantera.notif.push_emitidos_v1';
const SESSION_ADMIN_DOCS_KEY = 'lacantera.admin.alertas_notificadas_session';

function mapearModuloNotif(modulo: string): ModuloNotifKey | undefined {
  const m = modulo.trim().toLowerCase();
  if (m === 'compras' || m === 'pedidos') return 'compras';
  if (m === 'retenciones') return 'retenciones';
  if (m === 'administracion') return 'administracion';
  if (m === 'tesoreria') return 'tesoreria';
  if (m === 'inventario' || m === 'almacen' || m === 'salidas') return 'inventario';
  if (m === 'maquinaria' || m === 'flota') return 'maquinaria';
  if (m === 'combustible') return 'combustible';
  if (m === 'cocina' || m === 'alimentacion') return 'cocina';
  if (m === 'acopio' || m === 'costos' || m === 'centro_costo') return 'acopio';
  if (m === 'contabilidad') return 'contabilidad';
  if (m === 'delivery' || m === 'carga_pesada') return 'delivery';
  return undefined;
}

function leerIdsPushEmitidos(): Set<string> {
  try {
    const raw = sessionStorage.getItem(SESSION_PUSH_IDS_KEY);
    return new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set<string>();
  }
}

function guardarIdsPushEmitidos(ids: Set<string>): void {
  try {
    // Limitar a los últimos 150 IDs para evitar crecimiento indefinido
    const arr = Array.from(ids).slice(-150);
    sessionStorage.setItem(SESSION_PUSH_IDS_KEY, JSON.stringify(arr));
  } catch {
    /* ignore */
  }
}

export function useNotificacionesGlobalesPush(): void {
  const { session, usuario } = useSesion();
  const { data: miPerfil } = useMiPerfil();
  const { roles } = useMisRoles();
  const { puede, resuelto } = useMisPermisos();
  const { data: notificaciones } = useNotificaciones();

  useEffect(() => {
    configurarPermisosPush(session && resuelto ? (modulo) => puede(modulo, 'LECTURA') : null);
    if (session && resuelto) {
      void sincronizarSuscripcionPushExistente();
    }
    return () => configurarPermisosPush(null);
  }, [session, resuelto, puede]);

  const isAdmin = roles.includes('ADMIN');
  const puedeVerCompras = resuelto && puede('COMPRAS', 'LECTURA');
  const puedeEscribirCompras = resuelto && puede('COMPRAS', 'ESCRITURA');
  const puedeVerRetenciones = resuelto && puede('RETENCIONES', 'LECTURA');

  // Recordatorios de fin de jornada activos incluso fuera de cada módulo
  useRecordatorioJornada({
    modulo: 'retenciones',
    tieneEscritura: puedeVerRetenciones,
    isAdmin,
    rolesUsuario: roles,
    cargo: miPerfil?.cargo ?? null,
    usuario: miPerfil?.usuario ?? usuario ?? null,
  });

  useRecordatorioJornada({
    modulo: 'administracion',
    tieneEscritura: puedeEscribirCompras,
    isAdmin,
    rolesUsuario: roles,
    cargo: miPerfil?.cargo ?? null,
    usuario: miPerfil?.usuario ?? usuario ?? null,
  });

  useRecordatorioJornada({
    modulo: 'acopio',
    tieneEscritura: puedeVerCompras,
    isAdmin,
    rolesUsuario: roles,
    cargo: miPerfil?.cargo ?? null,
    usuario: miPerfil?.usuario ?? usuario ?? null,
  });

  // Marca de tiempo al montar para no disparar push retroactivo al abrir la app
  const montadoEnRef = useRef<number>(Date.now());
  const chequeoAdminHechoRef = useRef<string | null>(null);

  // 1. Watcher global de notificaciones Realtime (`public.notificaciones`)
  useEffect(() => {
    if (!session || !notificaciones?.length) return;

    const emitidos = leerIdsPushEmitidos();
    const limiteTiempo = montadoEnRef.current - 5_000;

    const nuevas = notificaciones.filter((n) => {
      if (n.leida) return false;
      const clave = String(n.id);
      if (emitidos.has(clave)) return false;
      const creadaMs = Date.parse(n.creada_en);
      if (!Number.isFinite(creadaMs) || creadaMs < limiteTiempo) return false;
      return true;
    });

    if (nuevas.length === 0) return;

    let huboCambio = false;
    let huboAvisoNuevoExterno = false;
    for (const n of nuevas) {
      emitidos.add(String(n.id));
      huboCambio = true;

      if (fuePushEmitidoLocalmente(n.titulo)) continue;
      huboAvisoNuevoExterno = true;

      if (isPushHabilitado()) {
        void emitirWebPush({
          titulo: n.titulo,
          cuerpo: n.detalle || 'Tienes una nueva notificación en La Cantera.',
          url: n.ruta || '/app',
          modulo: mapearModuloNotif(n.modulo),
          tag: `lacantera-notif-${n.id}`,
          vibrar: n.importancia !== 'INFO',
        });
      }
    }

    if (huboCambio) {
      guardarIdsPushEmitidos(emitidos);
    }
    if (huboAvisoNuevoExterno) {
      try {
        playNotificationSound();
      } catch {
        /* ignore */
      }
    }
  }, [session, notificaciones]);

  // 2. Chequeo inicial silencioso de alertas de documentos de Administración
  useEffect(() => {
    if (!session || !puedeVerCompras) return;
    const uid = session.user.id;
    if (chequeoAdminHechoRef.current === uid) return;
    chequeoAdminHechoRef.current = uid;

    let cancelado = false;
    void (async () => {
      try {
        const docs = await crearRepoSupabase().listDocumentos();
        if (cancelado || !docs.length) return;

        const { nuevasParaSonar } = evaluarAlertasDocumentos(docs);
        if (!nuevasParaSonar.length) return;

        let yaNotificados: Set<string>;
        try {
          const raw = sessionStorage.getItem(SESSION_ADMIN_DOCS_KEY);
          yaNotificados = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
        } catch {
          yaNotificados = new Set<string>();
        }

        const pendientes = nuevasParaSonar.filter(
          (a) => !yaNotificados.has(`${a.docId}_${a.hitoActual}`),
        );
        if (!pendientes.length) return;

        for (const p of pendientes) {
          yaNotificados.add(`${p.docId}_${p.hitoActual}`);
        }
        try {
          sessionStorage.setItem(SESSION_ADMIN_DOCS_KEY, JSON.stringify(Array.from(yaNotificados)));
        } catch {
          /* ignore */
        }

        dispararSonidoAlertaAdmin();
        const urgente = pendientes[0];
        const titulo =
          pendientes.length === 1
            ? `💼 Alerta de Documento · ${urgente.empresaClave}`
            : `💼 Administración: ${pendientes.length} alertas de vigencia`;
        const cuerpo =
          pendientes.length === 1
            ? `${urgente.nombre}: ${urgente.mensaje}`
            : `Revisa los documentos próximos a vencer o vencidos (${urgente.nombre} y ${pendientes.length - 1} más).`;
        void emitirNotificacionPushNativa(titulo, cuerpo, '/app/administracion');
      } catch {
        /* silencioso si el módulo aún no tiene tablas aplicadas o permisos */
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [session, puedeVerCompras]);
}

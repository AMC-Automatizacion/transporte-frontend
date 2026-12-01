/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: estados.ts
 * Responsabilidad: El diccionario único estado → variante del badge (y su símbolo).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sección 12 del DS y tabla «Diccionario de estados» de `docs/design-system-ejecucion.md`.
 * Ninguna pantalla elige el color de un estado: lo pide a `StatusBadge`, que lee aquí.
 *
 *   success   Aprobado, Firmado, Disponible, Resuelta, Al día, Asignado, Emitida, Vigente, Activo, Listo
 *   warning   Pendiente, Por vencer, Taller, Carga media, Devuelto, Sin asignar, Por revisar
 *   info      En revisión, Asignado hoy, Nueva, Listo para aprobar, En transporte
 *
 * La carga del personal es un SEMÁFORO (2026-11-27, plan `PLAN-carga-circular.md`, reemplaza al
 * diccionario de la mañana): Carga baja = success, Carga media = warning y Carga alta = error, el
 * mismo de `utils/cargaPersonal.util.ts` y del anillo `ui/CargaRing`.
 *   error     Rechazado, Vencida, Falló, Fuera de plazo, Carga alta
 *   ghost     Borrador, Obsoleta, Sin estado, Inactivo, De baja, Cerrada, Propios medios…
 *
 * Todo estado lleva símbolo Y palabra (regla 6). Lo que no está aquí sale neutro (ghost), con su
 * texto tal cual. La clave se compara sin tildes ni mayúsculas.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

/** Las variantes del badge del DS. */
export type VarianteBadge =
  | "success"
  | "warning"
  | "info"
  | "error"
  | "primary"
  | "outline"
  | "ghost";

export interface EstadoVisual {
  variante: VarianteBadge;
  /** Símbolo de un carácter, delante del texto. Decorativo: el texto ya lo dice. */
  icono: string;
}

const EXITO: EstadoVisual = { variante: "success", icono: "✓" };
const AVISO: EstadoVisual = { variante: "warning", icono: "!" };
const INFO: EstadoVisual = { variante: "info", icono: "⟳" };
const ERROR: EstadoVisual = { variante: "error", icono: "✕" };
const NEUTRO: EstadoVisual = { variante: "ghost", icono: "·" };

/** Por texto en minúsculas y sin tildes. */
const DICCIONARIO: Record<string, EstadoVisual> = {
  aprobado: EXITO,
  aprobada: EXITO,
  "aprobado y firmado": EXITO,
  firmado: EXITO,
  firmada: EXITO,
  disponible: EXITO,
  resuelta: EXITO,
  resuelto: EXITO,
  "al dia": EXITO,
  asignado: EXITO,
  asignada: EXITO,
  emitida: EXITO,
  emitido: EXITO,
  vigente: EXITO,
  activo: EXITO,
  activa: EXITO,
  listo: EXITO,
  lista: EXITO,
  // La fila de la carga inicial que el servidor da por buena.
  valida: EXITO,
  "ventana abierta": EXITO,
  "carga baja": EXITO,
  pendiente: AVISO,
  // La hoja de ruta que cambió después de emitirse (Planificar el día, paso 4).
  "pendiente (cambio posterior)": AVISO,
  "por vencer": AVISO,
  "en cola": AVISO,
  taller: AVISO,
  "en taller": AVISO,
  "carga alta": ERROR,
  "sin asignar": AVISO,
  "por revisar": AVISO,
  devuelto: { variante: "warning", icono: "↩" },
  devuelta: { variante: "warning", icono: "↩" },
  "en revision": INFO,
  "asignado hoy": INFO,
  generando: INFO,
  nueva: INFO,
  nuevo: INFO,
  "listo para aprobar": INFO,
  "en transporte": INFO,
  "carga media": AVISO,
  rechazado: ERROR,
  rechazada: ERROR,
  vencida: ERROR,
  vencido: ERROR,
  fallo: ERROR,
  fallido: ERROR,
  "con errores": ERROR,
  "fuera de plazo": ERROR,
  borrador: { variante: "ghost", icono: "✎" },
  obsoleta: NEUTRO,
  caducado: NEUTRO,
  caducada: NEUTRO,
  obsoleto: NEUTRO,
  "sin estado": NEUTRO,
  cerrada: NEUTRO,
  cerrado: NEUTRO,
  "cerrado (sin firma)": NEUTRO,
  desactivada: NEUTRO,
  desactivado: NEUTRO,
  inactivo: NEUTRO,
  inactiva: NEUTRO,
  "de baja": NEUTRO,
  "propios medios": NEUTRO,
  "otra institucion": NEUTRO,
  "ventana cerrada": NEUTRO,
  ocupado: { variante: "ghost", icono: "•" },
};

const clave = (texto: string | null | undefined): string =>
  (texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

/** Cómo se ve un estado. Lo desconocido, neutro. */
export const estadoVisual = (texto: string | null | undefined): EstadoVisual =>
  DICCIONARIO[clave(texto)] ?? NEUTRO;

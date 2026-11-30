/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: clasesBoton.ts
 * Responsabilidad: Decidir, en un solo sitio, las clases de un botón por variante y tamaño.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * VARIANTES DEL DS (sección 08): primary · outline · soft · ghost · error · softError · success ·
 * secondary. Las variantes con nombre en español son las que escribían las pantallas con el
 * `Boton` anterior; se conservan hasta la fase 3 y cada una cae en la del DS que le corresponde:
 *
 *   primario → primary            secundario, advertencia, advertenciaRelleno → outline
 *   acento, neutroAzul → soft     peligro, peligroTexto, destructiva, eliminarSuave, bajaSuave → softError
 *   fantasma, enlace → ghost      peligroRelleno → error      exito, exitoRelleno → success
 *
 * El DS no tiene botón naranja: lo que confirmaba «Devolver» o «Reabrir» pasa a outline.
 * TAMAÑOS: sm 2rem (tablas y tarjetas) · md 2.5rem; el `lg` heredado mide como md.
 * El aspecto vive en `styles/ui/ds-controles.css` (clases `ds-btn-*`) y en el tema de daisyUI.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

/** Las variantes del DS. */
export type VarianteBotonDs =
  | "primary"
  | "outline"
  | "soft"
  | "ghost"
  | "error"
  | "softError"
  | "success"
  | "secondary";

/** Los nombres que aún escriben las pantallas (fase 3 los retira). */
export type VarianteBotonHeredada =
  | "primario"
  | "secundario"
  | "acento"
  | "peligro"
  | "exito"
  | "advertencia"
  | "advertenciaRelleno"
  | "exitoRelleno"
  | "peligroTexto"
  | "enlace"
  | "peligroRelleno"
  | "fantasma"
  | "destructiva"
  | "neutroAzul"
  | "bajaSuave"
  | "eliminarSuave";

export type VarianteBoton = VarianteBotonDs | VarianteBotonHeredada;

export type TamanoBoton = "sm" | "md" | "lg";

/** A qué variante del DS cae cada nombre. */
export const VARIANTE_DS: Record<VarianteBoton, VarianteBotonDs> = {
  primary: "primary",
  outline: "outline",
  soft: "soft",
  ghost: "ghost",
  error: "error",
  softError: "softError",
  success: "success",
  secondary: "secondary",
  primario: "primary",
  secundario: "outline",
  advertencia: "outline",
  advertenciaRelleno: "outline",
  acento: "soft",
  neutroAzul: "soft",
  peligro: "softError",
  peligroTexto: "softError",
  destructiva: "softError",
  eliminarSuave: "softError",
  bajaSuave: "softError",
  fantasma: "ghost",
  enlace: "ghost",
  peligroRelleno: "error",
  exito: "success",
  exitoRelleno: "success",
};

const CLASE_DS: Record<VarianteBotonDs, string> = {
  primary: "btn-primary",
  outline: "ds-btn-outline",
  soft: "ds-btn-soft",
  ghost: "ds-btn-ghost",
  error: "btn-error",
  softError: "ds-btn-soft-error",
  success: "ds-btn-success",
  secondary: "btn-secondary",
};

/** Sobre una barra azul (cabecera del cajón heredado): `styles/ui/componentes-propios.css`. */
const CLASE_EN_BARRA: Partial<Record<VarianteBoton, string>> = {
  primario: "app-boton-barra-primario",
  primary: "app-boton-barra-primario",
  secundario: "app-boton-barra-secundario",
  outline: "app-boton-barra-secundario",
  enlace: "app-boton-barra-enlace",
  fantasma: "app-boton-barra-fantasma",
  ghost: "app-boton-barra-fantasma",
};

/**
 * Las clases de un botón, también para lo que no puede ser `<button>` (un `<a href>` externo, un
 * `<summary>`). Mismo mapa: el aspecto se escribe solo aquí.
 */
export function clasesBoton(
  variante: VarianteBoton = "outline",
  tamano: TamanoBoton = "md",
  enBarraOscura = false,
): string {
  return [
    "btn ds-btn whitespace-nowrap",
    CLASE_DS[VARIANTE_DS[variante]],
    variante === "enlace" ? "ds-btn-enlace" : "",
    tamano === "sm" ? "btn-sm" : "",
    enBarraOscura ? (CLASE_EN_BARRA[variante] ?? "") : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Las acciones del pie de un modal o cajón (sección 08, «Botones de modal»). */
export type AccionModal = "cancelar" | "guardar" | "firmar" | "eliminar" | "secundario";

/** Las clases de un botón de modal. */
export function clasesBotonModal(accion: AccionModal): string {
  return `btn ds-btn-modal ds-btn-modal-${accion} whitespace-nowrap`;
}

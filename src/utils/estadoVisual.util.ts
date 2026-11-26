/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Sistema de diseño
 * Archivo: estadoVisual.util.ts
 * Responsabilidad: Decir, en un solo diccionario, cómo se ve cada estado: familia, icono y texto.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN DICCIONARIO ÚNICO (sistema de diseño, 2026-11-14). Antes cada tabla elegía su color con
 * `colorEstado` (un mapa de textos a clases de daisyUI) y otras piezas tenían el suyo: el mismo
 * «Pendiente» salía naranja en una pantalla y ámbar suave en otra.
 *
 *   verde (éxito)    Aprobado, Aprobado y firmado, Vigente, Activo, Asignado, Ventana abierta
 *   naranja (aviso)  Pendiente, Devuelto
 *   azul (info)      En revisión, Listo para aprobar, En transporte
 *   neutro           Borrador, Cerrada, Desactivada, Inactivo, Propios medios, Otra institución,
 *                    Ventana cerrada, Ocupado (con un punto: ya no naranja)
 *
 * Todo estado lleva icono Y palabra (regla 6): el color nunca es la única señal. Un estado que no
 * está aquí sale neutro, con su texto tal cual.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { VarianteInsignia } from "../components/common/Insignia.tsx";

export interface EstadoVisual {
  variante: VarianteInsignia;
  /** Símbolo de una letra, delante del texto. Decorativo: el texto ya lo dice. */
  icono: string;
}

const EXITO: EstadoVisual = { variante: "exito", icono: "✓" };
const AVISO: EstadoVisual = { variante: "aviso", icono: "!" };
const INFO: EstadoVisual = { variante: "info", icono: "⟳" };
const NEUTRO: EstadoVisual = { variante: "neutro", icono: "·" };

/** Por texto en minúsculas y sin tildes. */
const DICCIONARIO: Record<string, EstadoVisual> = {
  aprobado: EXITO,
  "aprobado y firmado": EXITO,
  vigente: EXITO,
  activo: EXITO,
  activa: EXITO,
  asignado: EXITO,
  "ventana abierta": EXITO,
  pendiente: AVISO,
  devuelto: { variante: "aviso", icono: "↩" },
  "en revision": INFO,
  "listo para aprobar": INFO,
  "en transporte": INFO,
  borrador: { variante: "neutro", icono: "✎" },
  cerrada: NEUTRO,
  cerrado: NEUTRO,
  "cerrado (sin firma)": NEUTRO,
  desactivada: NEUTRO,
  desactivado: NEUTRO,
  inactivo: NEUTRO,
  inactiva: NEUTRO,
  "propios medios": NEUTRO,
  "otra institucion": NEUTRO,
  "ventana cerrada": NEUTRO,
  ocupado: { variante: "neutro", icono: "•" },
};

const clave = (texto: string | null | undefined): string =>
  (texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

/** Cómo se ve un estado. Lo desconocido, neutro. */
export const estadoVisual = (texto: string | null | undefined): EstadoVisual =>
  DICCIONARIO[clave(texto)] ?? NEUTRO;

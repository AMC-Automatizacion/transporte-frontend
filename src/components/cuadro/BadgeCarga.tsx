/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: BadgeCarga.tsx
 * Responsabilidad: El distintivo «Carga Baja / Media / Alta» de una persona: `Badge` del DS en verde,
 *   lavanda o naranja, con el nivel en palabras.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * El color acompaña al texto de `NIVEL_FATIGA`, nunca lo reemplaza (regla 6). Reemplaza al puente
 * `common/EtiquetaCarga` en el módulo. Desde el 2026-11-27 lo usa solo el reparto de la DAF (fatiga
 * de los conductores, `RepartoCarga` con `semaforo="fatiga"`): el personal se pinta con el anillo
 * `ui/CargaRing` y el semáforo de `utils/cargaPersonal.util.ts` (plan `PLAN-carga-circular.md`).
 *
 * Un solo diccionario de carga (2026-11-27, plan `PLAN-ajustes-design-system.md`): baja = success,
 * media = info y alta = warning, nunca error; las mismas variantes de `ui/estados.ts`.
 */

import type { FC } from "react";

import type { NivelFatiga } from "../../interfaces/Personal.ts";
import { NIVEL_FATIGA } from "../../utils/personal.util.ts";
import Badge from "../ui/Badge.tsx";
import type { VarianteBadge } from "../ui/estados.ts";

const VARIANTE: Record<NivelFatiga, VarianteBadge> = {
  VERDE: "success",
  AMBAR: "info",
  ROJO: "warning",
};

const BadgeCarga: FC<{ nivel: NivelFatiga }> = ({ nivel }) => (
  <Badge variante={VARIANTE[nivel]}>{NIVEL_FATIGA[nivel]}</Badge>
);

export default BadgeCarga;

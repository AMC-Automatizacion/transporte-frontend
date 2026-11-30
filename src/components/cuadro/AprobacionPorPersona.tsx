/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación por persona en los formularios compartidos
 * Archivo: AprobacionPorPersona.tsx
 * Responsabilidad: La etiqueta de departamento de cada persona y el estado del operativo compartido
 *   («Aprobación parcial · 1 de 2» con el detalle por departamento), en la Jornada y en la Matriz.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * ENTREGA UNIFICADA (2026-11-19): `CeldaAprobacion` es la columna «Aprobación» de la Jornada, la
 * Matriz y el registro por zonas —un solo distintivo desde `aprobacionOperativo`, el detalle por
 * departamento en los compartidos y «Validación: …» con el estado de transporte (decisión D1)—, y la
 * etiqueta «No requiere aprobación» va con borde punteado gris.
 *
 * Son piezas de presentación, como `NotasDeFila`: el estado y los textos llegan calculados del
 * servidor y de `utils/aprobacion.util.ts`. Cada estado lleva símbolo y palabra (regla 6).
 */

import type { FC } from "react";

import Badge from "../ui/Badge.tsx";
import type { VarianteBadge } from "../ui/estados.ts";
import StatusBadge from "../ui/StatusBadge.tsx";
import Tooltip from "../ui/Tooltip.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type {
  AprobacionCompartida,
  AprobacionOperativo,
} from "../../interfaces/Aprobacion.ts";
import type { EstadoTransporte, EstadoTransporteVisible } from "../../interfaces/Operativo.ts";
import {
  DISTINTIVO_COMPARTIDO,
  DISTINTIVO_OPERATIVO,
  etiquetaDepartamentoPersona,
  lineaDetalleOperativo,
  textoDetalleCompartido,
  textoValidacion,
  type VarianteEtiquetaPersona,
} from "../../utils/aprobacion.util.ts";
import { nombreEstadoDeFila } from "../../utils/listadoOperativos.util.ts";

/*
  EL CHIP DE ATRIBUCIÓN (2026-11-19, prototipo «Chips de atribución»). Antes era una `Insignia` de
  altura fija con el texto largo («Usted aprueba · DMIP · Unidad de Operativos»): en la columna
  Personal partía en dos o tres líneas, se salía del borde y tapaba el cargo. Ahora el texto es corto
  y en UNA línea (con puntos suspensivos si aun así no cabe), el nombre completo va en el `Tooltip`
  y el chip es un bloque propio debajo del cargo: persona → cargo → chip, y la fila crece con su
  contenido. Desde el 2026-11-26 es el `Badge` del DS: «Usted aprueba» en info, el departamento ajeno
  en ghost y «No requiere aprobación» en outline (el texto dice la diferencia, regla 6).
*/
const VARIANTE_CHIP: Record<VarianteEtiquetaPersona, VarianteBadge> = {
  propia: "info",
  ajena: "ghost",
  neutra: "ghost",
  noRequiere: "outline",
};

/** El chip bajo el cargo: «Usted aprueba», «Lo aprueba DMIT», «No requiere aprobación» o «DMIT». */
export const EtiquetaDepartamento: FC<{
  texto: string;
  /** El nombre completo del departamento: el tooltip, que también es la descripción accesible. */
  tooltip: string;
  variante: VarianteEtiquetaPersona;
}> = ({ texto, tooltip, variante }) => (
  <span className="mt-1 block max-w-full" data-departamento-persona={variante}>
    <Tooltip texto={tooltip}>
      <span tabIndex={0} data-chip-atribucion="" className="inline-flex max-w-full rounded-badge">
        <Badge variante={VARIANTE_CHIP[variante]} className="max-w-full">
          {texto}
        </Badge>
      </span>
    </Tooltip>
  </span>
);

/** «◐ Aprobación parcial · 1 de 2» con una línea por departamento (aprobó 9:21 AM / falta). */
export const EstadoCompartido: FC<{ aprobacion: AprobacionCompartida }> = ({ aprobacion }) => {
  const distintivo = DISTINTIVO_COMPARTIDO[aprobacion.estado];
  return (
    <div className="mt-1 flex flex-col gap-1 text-left" data-aprobacion-compartida={aprobacion.estado}>
      <span>
        <Badge variante={distintivo.variante}>
          {distintivo.simbolo} {aprobacion.texto}
        </Badge>
      </span>
      <ul className="flex flex-col gap-1 text-xs" aria-label="Aprobación por departamento">
        {aprobacion.detalle.map((detalle) => (
          <li key={detalle.departamento}>
            <span aria-hidden="true">{detalle.aprobadoEn ? "✓" : "◷"}</span>{" "}
            {textoDetalleCompartido(detalle)}
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Lo que la celda «Aprobación» lee de una fila de la Jornada o de la Matriz. */
export interface FilaConAprobacion {
  aprobacionOperativo?: AprobacionOperativo;
  aprobacionCompartida?: AprobacionCompartida | null;
  estadoTransporte: EstadoTransporte;
  estadoVisible?: EstadoTransporteVisible;
  tipoTransporte?: string | null;
}

/**
 * LA COLUMNA «APROBACIÓN» (2026-11-19). Un solo distintivo —el estado único del operativo que
 * calcula el servidor—; en los compartidos, una línea por departamento («✓ DMIT · Instrucción ·
 * aprobó 9:21 AM», «◷ … · falta», «— … · no requiere aprobación»); y debajo, en texto secundario,
 * «Validación: pendiente», que es el estado de transporte (decisión D1). Sin `aprobacionOperativo`
 * (servidor anterior) se pinta como antes: el estado de transporte y el del compartido.
 */
export const CeldaAprobacion: FC<{ fila: FilaConAprobacion }> = ({ fila }) => {
  const operativo = fila.aprobacionOperativo;
  if (!operativo) {
    return (
      <>
        <StatusBadge estado={nombreEstadoDeFila(fila)} />
        {fila.aprobacionCompartida && <EstadoCompartido aprobacion={fila.aprobacionCompartida} />}
      </>
    );
  }
  const distintivo = DISTINTIVO_OPERATIVO[operativo.estado];
  return (
    <div className="flex flex-col items-start gap-1 text-left" data-aprobacion-operativo={operativo.estado}>
      <Badge variante={distintivo.variante}>
        {distintivo.simbolo} {operativo.texto}
      </Badge>
      {operativo.compartido && operativo.detalle.length > 0 && (
        <ul className="flex flex-col gap-0.5 text-xs" aria-label="Aprobación por departamento">
          {operativo.detalle.map((detalle) => {
            const linea = lineaDetalleOperativo(detalle);
            return (
              <li
                key={detalle.departamento}
                className={detalle.estado === "APROBO" ? "text-app-strong" : "text-app-muted"}
              >
                <span aria-hidden="true">{linea.simbolo}</span> {linea.texto}
              </li>
            );
          })}
        </ul>
      )}
      <span className="text-xs text-app-muted">{textoValidacion(fila)}</span>
    </div>
  );
};

/**
 * La etiqueta de la persona en la Matriz (la Dirección): solo el departamento corto en un operativo
 * compartido, o «No requiere aprobación» con borde punteado si su departamento no tiene Aprobador.
 */
export const EtiquetaPersonaMatriz: FC<{
  fila: Pick<FilaConAprobacion, "aprobacionOperativo" | "aprobacionCompartida">;
  persona?: {
    departamento?: RolDepartamental;
    departamentoNombre?: string;
    aprobacion?: { estado: string };
  };
}> = ({ fila, persona }) => {
  const compartido = fila.aprobacionOperativo?.compartido ?? Boolean(fila.aprobacionCompartida);
  if (!compartido || !persona) return null;
  const etiqueta = etiquetaDepartamentoPersona(persona, null, false);
  return etiqueta ? <EtiquetaDepartamento {...etiqueta} /> : null;
};

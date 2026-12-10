/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Trámite por identificador (formulario 8)
 * Archivo: useTramitePorIdentificador.ts
 * Responsabilidad: Lo que necesitan las filas de trámite de las zonas: los trámites de la persona
 *   del registro en la jornada (una consulta), el id de cada fila, los trámites ya usados y el
 *   cambio de cantidad, que pide confirmar si se pierden filas con datos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-10
 *
 * Lo usan el registro (`TarjetasZonas`) y la edición (`BloqueZonas`). Sin la marca del formulario
 * no consulta nada y `activo` es falso: las zonas se ven como siempre.
 */

import { useMemo } from "react";

import type { TramiteInspeccion } from "../interfaces/TramiteInspeccion.ts";
import { mensaje } from "../utils/mensaje.ts";
import {
  filasDeZona,
  filasQueSePierden,
  idCorto,
  idsDeFilas,
  tramitesUsados,
  type FilaTramite,
} from "../utils/tramitePorIdentificador.util.ts";
import { useTramitesInspeccion } from "./useTramitesInspeccion.ts";

/** Lo que el padre sabe del registro: la marca, la persona, la fecha y la vista previa del id. */
export type ContextoTramitePorId = {
  activo: boolean;
  funcionarioId: number | null;
  fecha: string | null;
  vista: { prefijo: string; siguiente: number } | null;
  /** Para el kicker de la ventana: «FORMULARIO 8 · ZONA 1». */
  numeroFormulario?: number | null;
};

type ZonaConFilas = { cantidad: number; tramites?: FilaTramite[] };

export type FilasTramite = {
  activo: boolean;
  tramites: TramiteInspeccion[];
  cargando: boolean;
  disponible: boolean;
  motivo: string | null;
  ids: string[][];
  usados: ReturnType<typeof tramitesUsados>;
  /**
   * La zona con su nueva cantidad y sus filas al largo; `null` si al bajarla se perdían filas con
   * datos y se canceló.
   */
  conCantidad: <Z extends ZonaConFilas>(zona: Z, cantidad: number, ids: readonly string[]) => Promise<Z | null>;
};

export const useTramitePorIdentificador = (
  contexto: ContextoTramitePorId | undefined,
  zonas: readonly ZonaConFilas[],
): FilasTramite => {
  const activo = Boolean(contexto?.activo);
  const funcionarioId = contexto?.funcionarioId ?? null;
  const personas = useMemo(
    () => (activo && funcionarioId ? [funcionarioId] : []),
    [activo, funcionarioId],
  );
  const estado = useTramitesInspeccion(activo ? contexto?.fecha : null, personas);
  const ids = useMemo(
    () => (activo ? idsDeFilas(zonas, contexto?.vista ?? null, contexto?.fecha ?? null) : []),
    [activo, zonas, contexto?.vista, contexto?.fecha],
  );
  const usados = useMemo(() => tramitesUsados(zonas, ids), [zonas, ids]);
  const suyos = funcionarioId ? estado.porPersona.get(funcionarioId) : undefined;

  const conCantidad = async <Z extends ZonaConFilas>(
    zona: Z,
    cantidad: number,
    idsDeZona: readonly string[],
  ): Promise<Z | null> => {
    if (!activo) return { ...zona, cantidad };
    const perdidas = filasQueSePierden(zona, cantidad);
    if (perdidas.length > 0) {
      const nombres = idsDeZona.slice(cantidad).map(idCorto).join(", ");
      const confirmado = await mensaje.confirmar({
        variante: "advertencia",
        titulo: "¿Quitar operativos con datos?",
        mensaje: `Al bajar la cantidad se quitan ${nombres} con su trámite o memorando y motivo.`,
        textoPrincipal: "Quitar",
      });
      if (!confirmado) return null;
    }
    return { ...zona, cantidad, tramites: filasDeZona({ ...zona, cantidad }) };
  };

  return {
    activo,
    tramites: suyos?.tramites ?? [],
    cargando: estado.cargando,
    disponible: estado.disponible,
    motivo: estado.motivo,
    ids,
    usados,
    conCantidad,
  };
};

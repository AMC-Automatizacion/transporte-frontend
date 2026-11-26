/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: useIdQueSeAsignara.ts
 * Responsabilidad: Pedir la vista previa del Id que se asignará (`GET /operativos/proximo-identificador`)
 *   para el encabezado de la fila 1, en todos los formularios que no son de tipo elegible.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan F8 y B7. No reserva nada: el número definitivo lo asigna el servidor al registrar. El área
 * es opcional (la de la persona o el tipo de personal, cuando el formulario numera por área). Si la
 * consulta falla, el encabezado dice «Se asignará al registrar».
 */

import { useEffect, useState } from "react";

import type { ProximoIdentificador } from "../interfaces/Operativo.ts";
import { OperativoService } from "../services/operativo.service.ts";

export type EstadoIdQueSeAsignara =
  | { estado: "inactivo" }
  | { estado: "cargando" }
  | { estado: "listo"; vista: ProximoIdentificador }
  | { estado: "error" };

export const useIdQueSeAsignara = (opciones: {
  activo: boolean;
  fecha: string | null;
  formularioCodigo: string;
  area: string | null;
  /** Tipo de operativo (OC/IC) de un formulario de tipo elegible: pide la vista por tipo. */
  tipo?: string | null;
  /** Cambia tras cada registro: se vuelve a pedir con el contador nuevo. */
  refresco: number;
}): EstadoIdQueSeAsignara => {
  const { activo, fecha, formularioCodigo, area, refresco, tipo = null } = opciones;
  /* Cada pedido tiene su clave: la respuesta tardía de un pedido viejo no se muestra. */
  const clave =
    activo && fecha && formularioCodigo
      ? [fecha, formularioCodigo, area ?? "", tipo ?? "", String(refresco)].join("|")
      : null;
  const [resultado, setResultado] = useState<{
    clave: string;
    estado: EstadoIdQueSeAsignara;
  } | null>(null);

  useEffect(() => {
    if (clave === null || !fecha) return;
    let vigente = true;
    (tipo
      ? OperativoService.proximoIdentificadorPorTipo(fecha, formularioCodigo, tipo)
      : OperativoService.proximoIdentificador(fecha, formularioCodigo, area)
    )
      .then((vista) => {
        if (!vigente) return;
        setResultado({
          clave,
          estado: vista.identificador ? { estado: "listo", vista } : { estado: "error" },
        });
      })
      .catch(() => {
        if (vigente) setResultado({ clave, estado: { estado: "error" } });
      });
    return () => {
      vigente = false;
    };
  }, [clave, fecha, formularioCodigo, area, tipo]);

  if (clave === null) return { estado: "inactivo" };
  return resultado?.clave === clave ? resultado.estado : { estado: "cargando" };
};

/** El texto del encabezado: el Id, «Calculando…» o «Se asignará al registrar». */
export const textoIdQueSeAsignara = (estado: EstadoIdQueSeAsignara): string =>
  estado.estado === "listo"
    ? (estado.vista.identificador ?? "Se asignará al registrar")
    : estado.estado === "cargando"
      ? "Calculando…"
      : "Se asignará al registrar";

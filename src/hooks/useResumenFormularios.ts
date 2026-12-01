/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: useResumenFormularios.ts
 * Responsabilidad: El resumen de cada formulario de la lista de Catálogos: «10 zonales · 8 tipos ·
 *   3 instituciones», con lo vigente de cada catálogo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-catalogos-dos-niveles.md` D1 = A: con los endpoints de siempre
 * (`GET …/:codigo` y `GET …/:codigo/zonales`), en paralelo y sin tocar el servidor. Se vuelve a pedir
 * al cambiar `version` (la página la sube tras cada alta, baja o reactivación). Si uno falla, ese
 * formulario se queda sin resumen: es una ayuda, no condición para configurar.
 */

import { useEffect, useState } from "react";

import { CatalogoCuadroService } from "../services/catalogoCuadro.service.ts";
import { estaActivo, resumenDeFormulario } from "../utils/catalogos.util.ts";

/** El resumen de cada formulario por su código; sin entrada mientras carga o si falló. */
export const useResumenFormularios = (
  codigos: readonly string[],
  version: number,
): Readonly<Record<string, string>> => {
  const [resumenes, setResumenes] = useState<Record<string, string>>({});
  const clave = codigos.join(",");

  useEffect(() => {
    let vigente = true;
    const lista = clave ? clave.split(",") : [];
    void Promise.all(
      lista.map(async (codigo) => {
        try {
          const [catalogos, zonales] = await Promise.all([
            CatalogoCuadroService.obtenerCatalogosAdmin(codigo),
            CatalogoCuadroService.listarZonalesAdmin(codigo),
          ]);
          return [
            codigo,
            resumenDeFormulario({
              zonales: zonales.filter((zonal) => zonal.activo).length,
              tipos: catalogos.tiposControl.filter(estaActivo).length,
              instituciones: catalogos.instituciones.filter(estaActivo).length,
            }),
          ] as const;
        } catch {
          return null;
        }
      }),
    ).then((filas) => {
      if (!vigente) return;
      setResumenes(
        Object.fromEntries(filas.filter((fila): fila is readonly [string, string] => fila !== null)),
      );
    });
    return () => {
      vigente = false;
    };
  }, [clave, version]);

  return resumenes;
};

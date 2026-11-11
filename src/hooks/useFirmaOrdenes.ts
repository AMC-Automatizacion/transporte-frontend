/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · firma electrónica del Director
 * Archivo: useFirmaOrdenes.ts
 * Responsabilidad: Saber si el Director puede firmar y firmar un lote de órdenes de cualquier tamaño,
 *                  con UNA sola clave, avisando el resultado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * Lo usan el cajón de un operativo («Firmar órdenes (N)») y la página («Firmar todas (N)»), para que
 * las dos firmen y avisen igual. El servidor acepta hasta `MAXIMO_POR_PEDIDO` órdenes por pedido: un
 * lote mayor se parte en pedidos seguidos con la misma clave. Si el PRIMER pedido falla (clave
 * incorrecta, firma caducada), el error sube y el modal lo muestra; si falla uno posterior, lo ya
 * firmado queda y el resto se informa como no firmado.
 *
 * La clave no se guarda: llega como argumento de `firmar` y se va con él.
 */

import { useCallback, useEffect, useState } from "react";

import type { EstadoFirma, ResultadoFirma } from "../interfaces/Documento.ts";
import { DocumentoService } from "../services/documento.service.ts";
import { avisoDeFallo } from "../utils/errorApi.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";

/** El tope del servidor (`MAXIMO_ORDENES_POR_FIRMA`). */
export const MAXIMO_POR_PEDIDO = 60;

/** Parte una lista en trozos de `tamano`. */
export const enLotes = <T>(lista: readonly T[], tamano: number): T[][] => {
  const lotes: T[][] = [];
  for (let i = 0; i < lista.length; i += tamano) lotes.push(lista.slice(i, i + tamano));
  return lotes;
};

export function useFirmaOrdenes() {
  /** `null` mientras se pregunta. */
  const [estado, setEstado] = useState<EstadoFirma | null>(null);

  useEffect(() => {
    let vigente = true;
    DocumentoService.estadoFirma()
      .then((leido) => {
        if (vigente) setEstado(leido);
      })
      .catch((fallo: unknown) => {
        if (vigente) setEstado({ habilitada: false, motivo: avisoDeFallo(fallo).texto });
      });
    return () => {
      vigente = false;
    };
  }, []);

  /** Firma todas las órdenes dadas y avisa. Devuelve el resultado acumulado. */
  const firmar = useCallback(
    async (codigos: readonly string[], contrasena: string): Promise<ResultadoFirma> => {
      const total: ResultadoFirma = { firmadas: [], fallidas: [] };
      const lotes = enLotes(codigos, MAXIMO_POR_PEDIDO);
      for (const [indice, lote] of lotes.entries()) {
        try {
          const parcial = await DocumentoService.firmarOrdenes(lote, contrasena);
          total.firmadas.push(...parcial.firmadas);
          total.fallidas.push(...parcial.fallidas);
        } catch (fallo) {
          // El primero falla: es la clave o la firma, vale para todas. Que lo muestre el modal.
          if (indice === 0) throw fallo;
          const motivo = avisoDeFallo(fallo).texto;
          for (const codigo of lotes.slice(indice).flat()) total.fallidas.push({ codigo, motivo });
          break;
        }
      }

      const firmadas = total.firmadas.length;
      if (firmadas > 0) {
        toast.exito(firmadas === 1 ? "1 orden firmada" : `${firmadas} órdenes firmadas`, {
          texto: `Con la firma de ${total.firmadas[0].certificado}.`,
        });
      }
      if (total.fallidas.length > 0) {
        void mensaje.error({
          titulo: firmadas > 0 ? "Algunas órdenes no se firmaron" : "No se firmó ninguna orden",
          mensaje: total.fallidas.map((f) => `${f.codigo}: ${f.motivo}`).join("\n"),
        });
      }
      return total;
    },
    [],
  );

  return { estado, firmar };
}

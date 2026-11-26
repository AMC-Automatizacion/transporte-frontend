/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · firma electrónica del Director
 * Archivo: useFirmaOrdenes.ts
 * Responsabilidad: Saber si el Director puede firmar (firma activa en Auth central).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * Lo usan la página («Firmar pendientes») y el cajón del operativo («Firmar órdenes») para apagar
 * el botón con el motivo cuando no hay firma activa.
 *
 * MODAL ÚNICO (2026-11-23, plan `transporte-backend/docs/PLAN-firmar-ordenes-modal.md` F1): la firma
 * ya no pasa por aquí. Una o varias órdenes se firman en `FirmarOrdenesModal`, por el lote del
 * servidor; se retiraron `firmar`, `enLotes` y `MAXIMO_POR_PEDIDO`, y con ellos
 * `POST /ordenes-servicio/firmar` dejó de usarse desde la pantalla.
 */

import { useEffect, useState } from "react";

import type { EstadoFirma } from "../interfaces/Documento.ts";
import { DocumentoService } from "../services/documento.service.ts";
import { avisoDeFallo } from "../utils/errorApi.util.ts";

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

  return { estado };
}

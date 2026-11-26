/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: ChipVentanaJornada.tsx
 * Responsabilidad: La ventana de asignación de la DAF como chip bajo la fecha: «⏱ Abre 5:45 PM ·
 *                  quedan 29 min» o, abierta, «✓ Asignación abierta desde 5:45 PM».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-25
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A `AvisoVentanaJornada` (plan `transporte-backend/docs/PLAN-planificar-dia-pasos-1-2.md`,
 * G1): el banner de ancho completo con «faltan 00:29» en monoespaciado pasa a ser el MISMO chip que
 * Registro (`textoDeApertura`, 12 horas, hora de Quito). Lee `resumen.ventana`: no decide nada, ni
 * cuenta para «listo». La cuenta se rehace cada minuto.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useState, type FC } from "react";

import type { ResumenJornadaDaf } from "../../../interfaces/JornadaDaf.ts";
import {
  minutosParaAbrir,
  textoAbierta,
  textoDeApertura,
} from "../../../utils/planificarDia.util.ts";

type ChipVentanaJornadaProps = {
  ventana: ResumenJornadaDaf["ventana"];
};

const ChipVentanaJornada: FC<ChipVentanaJornadaProps> = ({ ventana }) => {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(new Date()), 60_000);
    return () => window.clearInterval(reloj);
  }, []);

  if (ventana.abierta) {
    return (
      <span
        role="status"
        data-chip-ventana="abierta"
        className="mt-1.5 inline-flex h-[30px] items-center gap-1.5 self-start rounded-badge border border-exito-borde bg-exito-fondo px-3 text-xs font-semibold text-exito-texto"
      >
        {textoAbierta(ventana.horaApertura)}
      </span>
    );
  }
  const minutos = minutosParaAbrir(ventana.horaApertura, ventana.zonaHoraria, ahora);
  if (!ventana.horaApertura || minutos === null) return null;
  return (
    <span
      role="status"
      data-chip-ventana="por-abrir"
      className="mt-1.5 inline-flex h-[30px] items-center gap-1.5 self-start rounded-badge border border-info-borde bg-info-fondo px-3 text-xs font-semibold text-info-texto"
    >
      {textoDeApertura(ventana.horaApertura, minutos)}
    </span>
  );
};

export default ChipVentanaJornada;

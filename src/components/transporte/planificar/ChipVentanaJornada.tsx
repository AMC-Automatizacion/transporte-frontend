/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: ChipVentanaJornada.tsx
 * Responsabilidad: La ventana de asignación de la DAF como chip junto a la fecha: «⏱ Abre 5:45 PM ·
 *                  quedan 29 min» o, abierta, «✓ Asignación abierta desde 5:45 PM».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-25 · sobre `ui/ChipPlazo` desde el 2026-11-26 (abierta en verde, por abrir en el
 *        tono del plazo; el símbolo ya viene en el texto)
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A `AvisoVentanaJornada` (plan `transporte-backend/docs/PLAN-planificar-dia-pasos-1-2.md`,
 * G1): el banner de ancho completo con «faltan 00:29» en monoespaciado pasa a ser el MISMO chip que
 * Registro (`textoDeApertura`, 12 horas, hora de Quito). Lee `resumen.ventana`: no decide nada, ni
 * cuenta para «listo». La cuenta se rehace cada minuto.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useState, type FC } from "react";

import ChipPlazo from "../../ui/ChipPlazo.tsx";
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
      <ChipPlazo
        estado="abierto"
        sinIcono
        role="status"
        data-chip-ventana="abierta"
      >
        {textoAbierta(ventana.horaApertura)}
      </ChipPlazo>
    );
  }
  const minutos = minutosParaAbrir(ventana.horaApertura, ventana.zonaHoraria, ahora);
  if (!ventana.horaApertura || minutos === null) return null;
  return (
    <ChipPlazo
      estado="porCerrar"
      sinIcono
      role="status"
      data-chip-ventana="por-abrir"
    >
      {textoDeApertura(ventana.horaApertura, minutos)}
    </ChipPlazo>
  );
};

export default ChipVentanaJornada;

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Trámite por identificador (formulario 8)
 * Archivo: ResumenTramiteZona.tsx
 * Responsabilidad: Bajo la CANTIDAD de una zona, UNA línea: «Trámite por operativo · N de M
 *   completos», la barra de avance, «Completar» / «Editar» (abre `ModalTramiteZona`) y un chip por
 *   id, verde completo y rojo con datos pendientes. El alto no depende de la cantidad.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-10
 *
 * Plan `transporte-backend/docs/PLAN-f8-tramite-ventana.md` (D2 = A: el rojo se ve siempre). Reemplaza
 * a la tarjeta por id del mismo día. Cada chip dice en su texto oculto y en el `title` si está
 * completo: la señal no depende solo del color (regla 6).
 */

import { useState, type FC } from "react";

import type { TramiteInspeccion } from "../../interfaces/TramiteInspeccion.ts";
import {
  filaCompleta,
  idCorto,
  resumenDeFilas,
  type FilaTramite,
} from "../../utils/tramitePorIdentificador.util.ts";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import ModalTramiteZona from "./ModalTramiteZona.tsx";

type ResumenTramiteZonaProps = {
  numeroFormulario: number | null;
  numeroZona: number;
  /** Las filas de la zona, ya del largo de la cantidad (`filasDeZona`). */
  filas: FilaTramite[];
  ids: string[];
  onCambiar: (filas: FilaTramite[]) => void;
  tramites: TramiteInspeccion[];
  inspeccionDisponible: boolean;
  usados: ReadonlyMap<string, { zona: number; fila: number; id: string }>;
  intentado: boolean;
  deshabilitado: boolean;
};

const ResumenTramiteZona: FC<ResumenTramiteZonaProps> = ({
  numeroFormulario,
  numeroZona,
  filas,
  ids,
  onCambiar,
  tramites,
  inspeccionDisponible,
  usados,
  intentado,
  deshabilitado,
}) => {
  const [abierta, setAbierta] = useState(false);
  const { completos, total } = resumenDeFilas(filas);
  const todos = completos === total;
  const marcar = intentado && !todos;

  return (
    <div
      className={`mt-2.5 rounded-field border p-2 ${marcar ? "border-error" : "border-base-200"}`}
      data-resumen-tramite={numeroZona}
      data-incompleta={marcar ? "si" : undefined}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-app-label">Trámite por operativo</span>
        <Badge variante={todos ? "success" : "error"} data-conteo-tramite>
          {completos} de {total} completos
        </Badge>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <progress
          className={`progress h-2 flex-1 ${todos ? "progress-success" : "progress-error"}`}
          value={completos}
          max={Math.max(total, 1)}
          aria-label={`Trámite por operativo de la zona ${numeroZona}: ${completos} de ${total}`}
        />
        <Button
          variante="soft"
          tamano="sm"
          deshabilitado={deshabilitado}
          onClick={() => setAbierta(true)}
        >
          {completos === 0 ? "Completar" : "Editar"}
        </Button>
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-1" aria-label={`Operativos de la zona ${numeroZona}`}>
        {filas.map((fila, indice) => {
          const id = ids[indice] ?? "";
          const completo = filaCompleta(fila);
          const estado = completo ? "completo" : "falta memorando y motivo";
          return (
            <li
              key={indice}
              title={`${id} · ${estado}`}
              data-chip-id={idCorto(id)}
              data-completo={completo ? "si" : "no"}
              className={`rounded-badge border px-1.5 font-mono text-xs ${
                completo
                  ? "border-exito-borde bg-exito-fondo text-exito-texto"
                  : "border-error-borde bg-error-fondo text-error-texto"
              }`}
            >
              {idCorto(id)}
              <span className="sr-only"> · {estado}</span>
            </li>
          );
        })}
      </ul>
      <ModalTramiteZona
        abierto={abierta}
        onCerrar={() => setAbierta(false)}
        numeroFormulario={numeroFormulario}
        numeroZona={numeroZona}
        filas={filas}
        ids={ids}
        onCambiar={onCambiar}
        tramites={tramites}
        inspeccionDisponible={inspeccionDisponible}
        usados={usados}
        deshabilitado={deshabilitado}
      />
    </div>
  );
};

export default ResumenTramiteZona;

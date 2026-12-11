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
 * DESDE EL DS v4 (2026-12-11) lo pinta `ui/ProgressSummary`: aquí solo se adapta el formulario 8.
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
import ProgressSummary from "../ui/ProgressSummary.tsx";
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
  const marcar = intentado && completos !== total;

  return (
    <>
      <ProgressSummary
        titulo="Trámite por operativo"
        completos={completos}
        total={total}
        marcar={marcar}
        accion={{
          texto: completos === 0 ? "Completar" : "Editar",
          onClick: () => setAbierta(true),
          deshabilitado,
        }}
        elementos={filas.map((fila, indice) => {
          const id = ids[indice] ?? "";
          return {
            clave: String(indice),
            texto: idCorto(id),
            titulo: id,
            completo: filaCompleta(fila),
            estado: filaCompleta(fila) ? "completo" : "falta memorando y motivo",
            atributos: { "data-chip-id": idCorto(id) },
          };
        })}
        etiquetaBarra={`Trámite por operativo de la zona ${numeroZona}: ${completos} de ${total}`}
        etiquetaLista={`Operativos de la zona ${numeroZona}`}
        atributos={{ "data-resumen-tramite": String(numeroZona) }}
        atributosConteo={{ "data-conteo-tramite": "" }}
      />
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
    </>
  );
};

export default ResumenTramiteZona;

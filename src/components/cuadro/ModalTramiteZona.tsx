/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Trámite por identificador (formulario 8)
 * Archivo: ModalTramiteZona.tsx
 * Responsabilidad: La ventana «Memorando u oficio y motivo por operativo» de una zona: una tabla
 *   con el id, el trámite y, sin trámite, memorando y motivo; «Copiar la primera fila a las vacías»
 *   y el pegado de varias filas desde Excel.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-10
 *
 * Plan `transporte-backend/docs/PLAN-f8-tramite-ventana.md` (D1–D3 = A). Cada cambio va directo a
 * las filas de la zona (`onCambiar`): la línea de resumen y la barra inferior cambian al instante y
 * no hay nada que descartar al cerrar. La tabla tiene su propio scroll (`ds-tabla-ventana`).
 */

import type { ClipboardEvent, FC } from "react";

import type { TramiteInspeccion } from "../../interfaces/TramiteInspeccion.ts";
import { rotuloTramite } from "../../utils/tramiteInspeccion.util.ts";
import {
  copiarPrimeraAVacias,
  esPegadoDeVariasFilas,
  filaSinTramite,
  idCorto,
  MAX_MEMORANDO_OFICIO,
  MAX_MOTIVO_SIN_TRAMITE,
  pegarDesdeExcel,
  resumenDeFilas,
  type FilaTramite,
} from "../../utils/tramitePorIdentificador.util.ts";
import Button from "../ui/Button.tsx";
import Input from "../ui/Input.tsx";
import Modal, { BotonCapa } from "../ui/Modal.tsx";
import Select from "../ui/Select.tsx";

type ModalTramiteZonaProps = {
  abierto: boolean;
  onCerrar: () => void;
  numeroFormulario: number | null;
  numeroZona: number;
  filas: FilaTramite[];
  ids: string[];
  onCambiar: (filas: FilaTramite[]) => void;
  tramites: TramiteInspeccion[];
  inspeccionDisponible: boolean;
  /** Trámite elegido → el id donde está (D3). */
  usados: ReadonlyMap<string, { zona: number; fila: number; id: string }>;
  deshabilitado: boolean;
};

const ModalTramiteZona: FC<ModalTramiteZonaProps> = ({
  abierto,
  onCerrar,
  numeroFormulario,
  numeroZona,
  filas,
  ids,
  onCambiar,
  tramites,
  inspeccionDisponible,
  usados,
  deshabilitado,
}) => {
  const { completos, total } = resumenDeFilas(filas);
  const cambiarFila = (indice: number, fila: FilaTramite): void =>
    onCambiar(filas.map((actual, i) => (i === indice ? fila : actual)));

  // D3 = A: varias filas de Excel solo en Memorando; una sola línea se pega como siempre.
  const alPegar = (indice: number) => (evento: ClipboardEvent<HTMLInputElement>) => {
    const texto = evento.clipboardData.getData("text");
    if (!esPegadoDeVariasFilas(texto)) return;
    evento.preventDefault();
    onCambiar(pegarDesdeExcel(filas, indice, texto));
  };

  return (
    <Modal
      abierto={abierto}
      ancho="amplio"
      kicker={numeroFormulario ? `FORMULARIO ${numeroFormulario} · ZONA ${numeroZona}` : `ZONA ${numeroZona}`}
      titulo="Memorando u oficio y motivo por operativo"
      onCerrar={onCerrar}
      atributos={{ "data-modal-tramite": String(numeroZona) }}
      notaPie={
        <span data-estado-ventana>
          <b className={completos === total ? "text-exito-texto" : "text-error-texto"}>
            {completos} de {total} completos
          </b>
          {completos < total && " · puede cerrar y completar después"}
        </span>
      }
      pie={
        <BotonCapa accion="guardar" onClick={onCerrar}>
          Listo
        </BotonCapa>
      }
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variante="soft"
          tamano="sm"
          deshabilitado={deshabilitado}
          onClick={() => onCambiar(copiarPrimeraAVacias(filas))}
        >
          Copiar la primera fila a las vacías
        </Button>
        <span className="text-xs text-app-muted">
          Puede pegar varias filas desde Excel (Memorando ⇥ Motivo) en una celda de Memorando.
        </span>
      </div>
      <div className="ds-tabla-ventana mt-2.5 rounded-field border border-base-200">
        <table className="table table-sm">
          <thead>
            <tr>
              <th scope="col">Id</th>
              <th scope="col">Trámite</th>
              <th scope="col">
                Memorando u oficio <span className="text-error">*</span>
              </th>
              <th scope="col">
                Motivo <span className="text-error">*</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.map((fila, indice) => {
              const id = ids[indice] ?? "";
              const opciones =
                fila.codigoTramite && !tramites.some((t) => t.codigoTramite === fila.codigoTramite)
                  ? [
                      {
                        codigoTramite: fila.codigoTramite,
                        nroSitra: null,
                        predio: null,
                        zonal: null,
                        materia: null,
                        tipoTramite: null,
                      },
                      ...tramites,
                    ]
                  : tramites;
              return (
                <tr key={indice} data-fila-ventana={id}>
                  <td className="app-id ds-sin-salto align-middle text-xs">{id}</td>
                  <td className="min-w-40 align-middle">
                    <Select
                      compacto
                      aria-label={`Trámite de ${id}`}
                      value={fila.codigoTramite ?? ""}
                      disabled={deshabilitado || !inspeccionDisponible}
                      onChange={(evento) => {
                        const codigo = evento.target.value || null;
                        // Con trámite, memorando y motivo no viajan: se limpian.
                        cambiarFila(
                          indice,
                          codigo
                            ? { ...fila, codigoTramite: codigo, memorandoOficio: "", motivoSinTramite: "" }
                            : { ...filaSinTramite(), operativoId: fila.operativoId, identificador: fila.identificador },
                        );
                      }}
                    >
                      <option value="">Sin trámite</option>
                      {opciones.map((tramite) => {
                        const otro = usados.get(tramite.codigoTramite);
                        const enOtraFila = otro && tramite.codigoTramite !== fila.codigoTramite;
                        return (
                          <option
                            key={tramite.codigoTramite}
                            value={tramite.codigoTramite}
                            disabled={Boolean(enOtraFila)}
                          >
                            {rotuloTramite(tramite)}
                            {enOtraFila ? ` · Ya está en ${idCorto(otro.id)}` : ""}
                          </option>
                        );
                      })}
                    </Select>
                  </td>
                  {fila.codigoTramite ? (
                    <td colSpan={2} className="align-middle text-xs text-app-muted" data-con-tramite>
                      Con trámite: no requiere datos manuales
                    </td>
                  ) : (
                    <>
                      <td className="w-1/3 align-middle">
                        <Input
                          compacto
                          aria-label={`Memorando u oficio de ${id}`}
                          value={fila.memorandoOficio}
                          maxLength={MAX_MEMORANDO_OFICIO}
                          placeholder="GADDMQ-AMC-DMIP-2026-…"
                          disabled={deshabilitado}
                          className={fila.memorandoOficio.trim() ? "" : "border-error-borde"}
                          onPaste={alPegar(indice)}
                          onChange={(evento) =>
                            cambiarFila(indice, { ...fila, memorandoOficio: evento.target.value })
                          }
                        />
                      </td>
                      <td className="align-middle">
                        <Input
                          compacto
                          aria-label={`Motivo de ${id}`}
                          value={fila.motivoSinTramite}
                          maxLength={MAX_MOTIVO_SIN_TRAMITE}
                          placeholder="Motivo"
                          disabled={deshabilitado}
                          className={fila.motivoSinTramite.trim() ? "" : "border-error-borde"}
                          onChange={(evento) =>
                            cambiarFila(indice, { ...fila, motivoSinTramite: evento.target.value })
                          }
                        />
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Modal>
  );
};

export default ModalTramiteZona;

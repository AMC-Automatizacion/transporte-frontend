/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System v4
 * Archivo: BulkEditModal.tsx
 * Responsabilidad: La ventana de edición por filas (DS v4, sección 28): tabla con scroll propio,
 *   «Copiar la primera fila a las vacías», la ayuda del pegado desde Excel y «N de M completos».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * CADA CAMBIO VA DIRECTO A LAS FILAS de quien la abre: no hay borrador ni descarte, así que el pie
 * dice «puede cerrar y completar después» y el único botón es «Listo». Las columnas las nombra quien
 * la usa y cada fila pinta sus celdas (`celdas`); la regla de «copiar» y la del pegado viven en la
 * utilidad de esa captura. Nació con el trámite por identificador del formulario 8
 * (`cuadro/ModalTramiteZona`, ahora su adaptador).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { ReactNode } from "react";

import Button from "./Button.tsx";
import Modal, { BotonCapa } from "./Modal.tsx";

type AtributosDatos = { [clave: `data-${string}`]: string | undefined };

export type ColumnaEdicion = { clave: string; titulo: string; obligatorio?: boolean };

export type BulkEditModalProps<T> = {
  abierto: boolean;
  onCerrar: () => void;
  kicker: string;
  titulo: string;
  columnas: readonly ColumnaEdicion[];
  filas: readonly T[];
  claveFila: (fila: T, indice: number) => string;
  /** Las `<td>` de una fila. */
  celdas: (fila: T, indice: number) => ReactNode;
  atributosFila?: (fila: T, indice: number) => AtributosDatos;
  completos: number;
  total: number;
  /** «Copiar la primera fila a las vacías»; sin él no se ofrece. */
  onCopiarPrimera?: () => void;
  /** La línea que explica el pegado desde Excel. */
  ayudaPegado?: string;
  deshabilitado?: boolean;
  atributos?: AtributosDatos;
};

export default function BulkEditModal<T>({
  abierto,
  onCerrar,
  kicker,
  titulo,
  columnas,
  filas,
  claveFila,
  celdas,
  atributosFila,
  completos,
  total,
  onCopiarPrimera,
  ayudaPegado,
  deshabilitado = false,
  atributos,
}: BulkEditModalProps<T>) {
  return (
    <Modal
      abierto={abierto}
      ancho="amplio"
      kicker={kicker}
      titulo={titulo}
      onCerrar={onCerrar}
      atributos={atributos}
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
      {(onCopiarPrimera || ayudaPegado) && (
        <div className="flex flex-wrap items-center gap-2.5">
          {onCopiarPrimera && (
            <Button variante="soft" tamano="sm" deshabilitado={deshabilitado} onClick={onCopiarPrimera}>
              Copiar la primera fila a las vacías
            </Button>
          )}
          {ayudaPegado && <span className="text-xs text-app-muted">{ayudaPegado}</span>}
        </div>
      )}
      <div className="ds-tabla-ventana mt-2.5 rounded-field border border-base-200">
        <table className="table table-sm">
          <thead>
            <tr>
              {columnas.map((columna) => (
                <th key={columna.clave} scope="col">
                  {columna.titulo}
                  {columna.obligatorio && <span className="text-error"> *</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila, indice) => (
              <tr key={claveFila(fila, indice)} {...atributosFila?.(fila, indice)}>
                {celdas(fila, indice)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

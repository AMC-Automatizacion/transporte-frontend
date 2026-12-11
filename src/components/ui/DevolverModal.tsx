/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System v4
 * Archivo: DevolverModal.tsx
 * Responsabilidad: El cuerpo de «Devolver con observaciones» (DS v4, sección 27): las observaciones
 *   detectadas con casilla, la observación adicional y la vista previa del motivo numerado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SOLO EL CUERPO. El marco lo pone quien lo abre (`jornada/ModalFlujoAprobacion`, con su pie, su
 * botón «Devolver» y lo que el Aprobador devuelve de su parte), así el mismo contenido sirve donde
 * se devuelva una jornada. Es controlado: las casillas, la adicional y las líneas del motivo llegan
 * hechas; la regla de qué se ofrece vive en `observacionesParaDevolver` (nunca la DAF ni lo
 * informativo, DS 27) y la del motivo en `motivoNumerado`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import Badge from "./Badge.tsx";
import Card from "./Card.tsx";
import Checkbox from "./Checkbox.tsx";
import Field from "./Field.tsx";
import Textarea from "./Textarea.tsx";
import TextoConIdentificadores from "./TextoConIdentificadores.tsx";

/** Un renglón de «Observaciones detectadas», ya presentado. */
export type ObservacionDevolver = {
  id: string;
  /** El tipo de la alerta (`data-observacion`). */
  tipo: string;
  /** «Operativos sin personal (3)». */
  titulo: string;
  /** El distintivo de su clase, con su nombre (regla 6). */
  clase: { valor: string; texto: string; variante: "error" | "warning" };
  subtitulo?: string;
  /** Los identificadores cortos, como chips. */
  operativos: readonly string[];
};

export type DevolverModalProps = {
  observaciones: readonly ObservacionDevolver[];
  marcadas: ReadonlySet<string>;
  onMarcar: (id: string, marcada: boolean) => void;
  adicional: string;
  onAdicional: (texto: string) => void;
  /** Las líneas del motivo que se guardará, en orden. */
  lineasMotivo: readonly string[];
  /** Lo que se dice en la vista previa sin ninguna línea. */
  textoSinMotivo: string;
};

export default function DevolverModal({
  observaciones,
  marcadas,
  onMarcar,
  adicional,
  onAdicional,
  lineasMotivo,
  textoSinMotivo,
}: DevolverModalProps) {
  const elegidas = observaciones.filter((observacion) => marcadas.has(observacion.id)).length;
  return (
    <>
      <Card titulo="Observaciones detectadas">
        <div className="flex flex-col gap-2 text-sm" data-observaciones-detectadas="">
          {observaciones.length === 0 ? (
            <p className="text-app-muted">
              El panel no tiene observaciones que devolver. Escriba la observación adicional.
            </p>
          ) : (
            <>
              <p className="text-xs text-app-muted" data-contador-observaciones="">
                {elegidas} de {observaciones.length} seleccionadas
              </p>
              <ul className="flex flex-col gap-2">
                {observaciones.map((observacion) => {
                  const marcada = marcadas.has(observacion.id);
                  return (
                    <li
                      key={observacion.id}
                      data-observacion={observacion.tipo}
                      data-clase={observacion.clase.valor}
                      data-marcada={marcada ? "" : undefined}
                    >
                      <Checkbox
                        className="!items-start"
                        checked={marcada}
                        onChange={(evento) => onMarcar(observacion.id, evento.target.checked)}
                        etiqueta={
                          <span className="flex flex-col gap-0.5">
                            <span className="flex flex-wrap items-center gap-2">
                              <strong className="text-secondary">{observacion.titulo}</strong>
                              <Badge variante={observacion.clase.variante}>{observacion.clase.texto}</Badge>
                            </span>
                            {observacion.subtitulo && (
                              <span className="text-xs text-app-muted">{observacion.subtitulo}</span>
                            )}
                            {observacion.operativos.length > 0 && (
                              <span className="flex flex-wrap gap-1" data-operativos-observacion="">
                                {observacion.operativos.map((id) => (
                                  <span key={id} className="ds-celda-id rounded-field bg-base-200 px-1.5">
                                    {id}
                                  </span>
                                ))}
                              </span>
                            )}
                          </span>
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </Card>
      <Field etiqueta="Observación adicional (opcional)">
        <Textarea
          aria-label="Observación adicional"
          placeholder="Ej.: Revisar el lugar del operativo OCL-001 antes de reenviar."
          value={adicional}
          maxLength={1000}
          onChange={(evento) => onAdicional(evento.target.value)}
        />
      </Field>
      <Card titulo="Motivo de la devolución · vista previa">
        <div className="flex flex-col gap-1 text-sm" data-vista-previa-motivo="" aria-live="polite">
          {lineasMotivo.length > 0 ? (
            <ol className="list-decimal pl-5">
              {lineasMotivo.map((linea, indice) => (
                <li key={indice}>
                  <TextoConIdentificadores texto={linea} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="font-semibold text-error">{textoSinMotivo}</p>
          )}
          <p className="text-xs text-app-muted">Es lo que verá el departamento en «Devuelta · corrija y reenvíe».</p>
        </div>
      </Card>
    </>
  );
}

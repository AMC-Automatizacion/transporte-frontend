/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Id Operativo con tipo elegible
 * Archivo: SelectorTipoOperativo.tsx
 * Responsabilidad: Elegir el tipo de operativo (OC/IC) y mostrar el Id que se asignará.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-18
 *
 * Solo en los formularios de TIPO ELEGIBLE (hoy el 7). Lo decide la configuración del formulario
 * (`catalogos.idOperativo`), no su número.
 *
 *   · ALTA: el tipo se PROPONE con la regla del formulario según las instituciones (solo AMC → IC;
 *     cualquier otra combinación → OC) y se recalcula al cambiarlas, mientras no se elija a mano.
 *     Elegido a mano se respeta, con «Elegido manualmente» y «Volver a automático». Debajo, la
 *     vista previa del Id que se asignará (informativa: el definitivo lo asigna el servidor).
 *   · EDICIÓN: el tipo se muestra bloqueado («El identificador no cambia al editar») y nunca viaja.
 *
 * El tipo vive en Formik (`tipoCodigo`, `tipoCodigoManual`), como el transporte sugerido: así viaja
 * en el borrador de la captura y «Limpiar» lo devuelve a automático.
 */

import { useFormikContext } from "formik";
import { useEffect, useState, type FC } from "react";

import type { ConfiguracionIdOperativo } from "../../interfaces/Formulario.ts";
import { OperativoService } from "../../services/operativo.service.ts";
import {
  textoDeLaRegla,
  tipoPorDefecto,
  tiposActivos,
} from "../../utils/tipoOperativo.util.ts";
import type { ValoresOperativo } from "../../utils/valoresOperativo.util.ts";
import Boton from "../common/Boton.tsx";
import Insignia from "../common/Insignia.tsx";
import SelectorSegmentado from "../forms/SelectorSegmentado.tsx";

/** El tooltip del tipo bloqueado al editar. */
export const MOTIVO_TIPO_FIJO = "El identificador no cambia al editar";

type SelectorTipoOperativoProps = {
  configuracion: ConfiguracionIdOperativo;
  /** El catálogo de instituciones del formulario, para decir la regla con sus siglas. */
  instituciones: readonly { id: number; sigla: string }[];
  modo: "alta" | "edicion";
  formularioCodigo: string;
  /** La fecha del cuadro (`AAAA-MM-DD`): el Id lleva la fecha del operativo, no la del registro. */
  fechaJornada: string | null;
  /** Cambia tras cada registro: la vista previa se vuelve a pedir con el contador nuevo. */
  refresco?: number;
  deshabilitado?: boolean;
};

type EstadoVista =
  | { estado: "cargando" }
  | { estado: "listo"; identificador: string }
  | { estado: "error" };

const SelectorTipoOperativo: FC<SelectorTipoOperativoProps> = ({
  configuracion,
  instituciones,
  modo,
  formularioCodigo,
  fechaJornada,
  refresco = 0,
  deshabilitado = false,
}) => {
  const { values, setFieldValue } = useFormikContext<ValoresOperativo>();
  const enEdicion = modo === "edicion";
  const activos = tiposActivos(configuracion);
  const manual = Boolean(values.tipoCodigoManual);
  const tipo = values.tipoCodigo ?? "";
  const propuesto = tipoPorDefecto(configuracion, values.institucionesIds);
  const claveInstituciones = values.institucionesIds.join(",");

  /*
    EL VALOR POR DEFECTO SE RECALCULA AL CAMBIAR LAS INSTITUCIONES, mientras no se haya elegido a
    mano. Un tipo elegido a mano que se desactivó vuelve a automático. Nunca al editar: ahí el tipo
    es el del registro y tocarlo marcaría «Cambios sin guardar».
  */
  useEffect(() => {
    if (enEdicion) return;
    const sigueActivo = activos.some((opcion) => opcion.codigo === tipo);
    if (manual && sigueActivo) return;
    if (manual) void setFieldValue("tipoCodigoManual", false);
    if (propuesto !== null && propuesto !== tipo) void setFieldValue("tipoCodigo", propuesto);
    // `activos` y `propuesto` se derivan de la configuración y de las instituciones.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enEdicion, manual, tipo, propuesto, claveInstituciones, configuracion]);

  /* VISTA PREVIA DEL ID (solo en el alta). No reserva nada; si falla, se dice sin bloquear. */
  const [vista, setVista] = useState<EstadoVista | null>(null);
  useEffect(() => {
    if (enEdicion || !tipo || !fechaJornada || !formularioCodigo) {
      setVista(null);
      return;
    }
    let vigente = true;
    setVista({ estado: "cargando" });
    OperativoService.proximoIdentificadorPorTipo(fechaJornada, formularioCodigo, tipo)
      .then((respuesta) => {
        if (!vigente) return;
        setVista(
          respuesta.identificador
            ? { estado: "listo", identificador: respuesta.identificador }
            : { estado: "error" },
        );
      })
      .catch(() => {
        if (vigente) setVista({ estado: "error" });
      });
    return () => {
      vigente = false;
    };
  }, [enEdicion, tipo, fechaJornada, formularioCodigo, refresco]);

  // Al editar se muestran todos los tipos (también uno ya inactivo, si es el del operativo).
  const opciones = (enEdicion
    ? configuracion.tipos.filter((opcion) => opcion.activo || opcion.codigo === tipo)
    : activos
  ).map((opcion) => ({
    valor: opcion.codigo,
    nombre: `${opcion.codigo} · ${opcion.nombre}`,
    motivoDeshabilitado: enEdicion ? MOTIVO_TIPO_FIJO : deshabilitado ? "" : null,
  }));
  const nombreDelTipo = configuracion.tipos.find((opcion) => opcion.codigo === tipo)?.nombre;

  return (
    <div className="flex w-full min-w-0 flex-col gap-2" data-celda="tipo-operativo">
      <SelectorSegmentado
        id="tipo-operativo"
        etiqueta="Tipo de operativo"
        obligatorio={!enEdicion}
        opciones={opciones}
        valor={tipo}
        onCambiar={(valor) => {
          if (enEdicion || deshabilitado) return;
          void setFieldValue("tipoCodigo", valor);
          void setFieldValue("tipoCodigoManual", valor !== propuesto);
        }}
      />

      {enEdicion ? (
        <p className="text-xs text-app-muted">
          🔒 {MOTIVO_TIPO_FIJO}. El tipo y el Id quedan fijos desde el registro; para corregirlos,
          elimine el operativo y regístrelo de nuevo.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {manual ? (
              <>
                <Insignia variante="aviso">Elegido manualmente</Insignia>
                <Boton
                  tamano="sm"
                  deshabilitado={deshabilitado}
                  onClick={() => void setFieldValue("tipoCodigoManual", false)}
                >
                  Volver a automático
                </Boton>
              </>
            ) : (
              <Insignia variante="exito">Automático por instituciones</Insignia>
            )}
          </div>
          <p className="text-xs text-app-muted">
            {textoDeLaRegla(configuracion.regla, instituciones)} Puede cambiarlo.
          </p>
          <div
            className="flex flex-col gap-0.5 rounded-field border border-dashed border-info/60 bg-info/5 px-3 py-2"
            aria-live="polite"
          >
            <span className="text-xs text-app-muted">Id Operativo que se asignará</span>
            <span className="font-mono text-lg font-bold" data-testid="vista-previa-id">
              {vista?.estado === "listo"
                ? vista.identificador
                : vista?.estado === "cargando"
                  ? "Calculando…"
                  : vista?.estado === "error"
                    ? "Se asignará al registrar"
                    : "Elija la fecha del cuadro"}
            </span>
            {nombreDelTipo && (
              <span className="text-xs text-app-muted">
                {nombreDelTipo} · correlativo propio del tipo, por fecha del cuadro
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default SelectorTipoOperativo;

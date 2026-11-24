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
  /**
   * «encabezado» (2026-11-24, registro horizontal): una línea para la cabecera de la fila 1 con el
   * tipo, «automático» o «manual», el Id que se asignará y «Cambiar a IC». Por omisión, el bloque.
   */
  variante?: "bloque" | "encabezado";
  /**
   * El Id ya calculado por quien monta (el registro horizontal, que lo comparte con la barra de
   * acciones, 2026-11-24): con él este componente no lo pide.
   */
  textoId?: string;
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
  variante = "bloque",
  textoId,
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
    if (enEdicion || !tipo || !fechaJornada || !formularioCodigo || textoId !== undefined) {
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
  }, [enEdicion, tipo, fechaJornada, formularioCodigo, refresco, textoId]);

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
  const textoVista =
    textoId ??
    (vista?.estado === "listo"
      ? vista.identificador
      : vista?.estado === "cargando"
        ? "Calculando…"
        : vista?.estado === "error"
          ? "Se asignará al registrar"
          : "Elija la fecha del cuadro");

  if (variante === "encabezado" && !enEdicion) {
    // El siguiente tipo activo: con OC e IC, «Cambiar a IC» desde OC y al revés.
    const posicion = activos.findIndex((opcion) => opcion.codigo === tipo);
    const otro = activos.length > 1 ? activos[(posicion + 1) % activos.length] : null;
    return (
      <span
        className="inline-flex flex-wrap items-center gap-2 rounded-card border border-dashed border-info-borde bg-info-fondo px-2.5 py-1 text-xs"
        data-celda="tipo-operativo"
        aria-live="polite"
      >
        {tipo && (
          <Insignia variante="info">
            {tipo}
            {nombreDelTipo ? ` · ${nombreDelTipo}` : ""}
          </Insignia>
        )}
        <span className="text-ayuda" data-modo-tipo>
          {manual ? "manual" : "automático"}
        </span>
        <span>
          Id que se asignará:{" "}
          <span className="font-mono font-bold" data-testid="vista-previa-id">
            {textoVista}
          </span>
        </span>
        {otro && (
          <Boton
            variante="enlace"
            tamano="sm"
            className="font-semibold text-primary no-underline hover:no-underline"
            deshabilitado={deshabilitado}
            onClick={() => {
              void setFieldValue("tipoCodigo", otro.codigo);
              void setFieldValue("tipoCodigoManual", otro.codigo !== propuesto);
            }}
          >
            Cambiar a {otro.codigo}
          </Boton>
        )}
      </span>
    );
  }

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
              {textoVista}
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

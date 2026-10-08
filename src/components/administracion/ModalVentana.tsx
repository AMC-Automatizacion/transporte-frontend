/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas y parámetros
 * Archivo: ModalVentana.tsx
 * Responsabilidad: Editar la ventana de carga de un rol, en un modal centrado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06 · rediseño 2026-10-07
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LO QUE SE EDITA AQUÍ DECIDE A QUÉ HORA DEJA DE TRABAJAR UN DEPARTAMENTO ENTERO.
 *
 * Por eso el modal muestra, junto a los campos, **lo que el funcionario leerá** cuando su
 * ventana esté cerrada («Así lo verá el funcionario»), con los marcadores `{cierre}` y
 * `{apertura}` ya resueltos. Y avisa si el mensaje dice una hora fija que no es la de la
 * ventana: el defecto de siempre era mover la hora y dejar el texto atrás.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * REDISEÑO DEL 2026-10-07. Es el `MarcoModal` de todos los modales (mismo velo, misma animación),
 * con una cabecera propia fija —reloj, título, rol legible y aspa— y el pie de acción fijo:
 *
 *   · Tipo de ventana: Diario · Solo días laborables · Sin restricción. El servidor deriva
 *     `activo` del tipo. Con «Sin restricción», las horas y el mensaje quedan deshabilitados.
 *   · La casilla «Ventana vigente» VOLVIÓ el 2026-10-07 (ajuste del usuario), pero NO es un dato
 *     aparte: es otra forma de decir el tipo. Desmarcarla pone «Sin restricción»; marcarla
 *     devuelve el tipo que había (o «Diario»). El contrato con el servidor no cambia.
 *   · Con cambios, cerrar (✕, Cancelar, Esc o clic en el fondo) PREGUNTA dentro del modal.
 *     Esc sobre esa pregunta vuelve a la edición.
 *   · El error del servidor se muestra tal cual (regla 7), arriba del pie, sin cerrar.
 *
 * LA HORA VACÍA SE ENVÍA COMO `null`, NO SE OMITE. En este contrato son cosas distintas: lo que
 * no viene no se toca, y lo que viene nulo se limpia.
 */

import { Formik } from "formik";
import { useCallback, useEffect, useRef, useState, type FC } from "react";

import AvisoVentanaCerrada from "../common/AvisoVentanaCerrada.tsx";
import Iconos from "../common/Iconos.tsx";
import MarcoModal from "../common/MarcoModal.tsx";

import type {
  ActualizarVentana,
  TipoVentana,
  VentanaCarga,
} from "../../interfaces/Administracion.ts";
import { esquemaVentana } from "../../config/validationSchemas.ts";
import { useCatalogoRoles } from "../../hooks/useCatalogoRoles.ts";
import {
  comoHoraInstitucional,
  detectarHoraInconsistente,
  resolverMensajeVentana,
  usarMarcadorCierre,
} from "../../utils/mensajeVentana.util.ts";
import {
  AYUDA_TIPO_VENTANA,
  NOMBRE_TIPO_VENTANA,
  TIPOS_VENTANA_ELEGIBLES,
} from "../../utils/parametro.util.ts";

/** El id del formulario: el pie (fuera del `<form>`) lo envía con `form=`. */
const ID_FORMULARIO = "form-ventana-carga";
/** El id del título: nombra el diálogo (`aria-labelledby`). */
const ID_TITULO = "titulo-ventana-carga";

/** Etiqueta de campo: 14 px, semibold y del color del texto principal (ajuste del 2026-10-07). */
const CLASE_ETIQUETA = "label-text text-sm font-semibold text-base-content";
/** Ayuda de campo: 12 px, gris, interlineado normal, en un solo bloque. */
const CLASE_AYUDA = "text-xs leading-normal text-base-content/70";

/** La zona en que se evalúan todas las ventanas. La UI no convierte a UTC. */
const ZONA = "America/Guayaquil";

type ValoresVentana = {
  tipo: TipoVentana;
  horaApertura: string;
  horaCierre: string;
  mensajeCierre: string;
};

/**
 * Quien lo monta le pasa `key={ventana.rol}`: cambiar de ventana lo vuelve a montar y el
 * formulario parte de la nueva.
 */
type ModalVentanaProps = {
  ventana: VentanaCarga | null;
  /**
   * Último cierre del registro de operativos (HH:MM), para la ayuda de la ventana de la DAF:
   * RN-56 exige que la de transporte empiece entonces o después (2026-10-06).
   */
  cierreRegistro?: string | null;
  guardando: boolean;
  /** Rechazo del servidor. Se muestra tal cual. */
  aviso: string | null;
  onGuardar: (cambios: ActualizarVentana) => void;
  onCancelar: () => void;
};

/** El tipo con que abre el selector: una ventana inactiva (o heredada) es «Sin restricción». */
const tipoInicial = (ventana: VentanaCarga): TipoVentana => {
  if (!ventana.activo) return "SIN_RESTRICCION";
  return TIPOS_VENTANA_ELEGIBLES.includes(ventana.tipo) ? ventana.tipo : "DIARIO";
};

/** La línea de ayuda bajo las horas, con las horas reales. */
const ayudaDeHoras = (apertura: string, cierre: string): string => {
  if (!apertura) return "Apertura vacía = puede cargar desde las 00H00 hasta el cierre.";
  if (!cierre) return `Se puede cargar desde las ${comoHoraInstitucional(apertura)}.`;
  return `Se puede cargar de ${comoHoraInstitucional(apertura)} a ${comoHoraInstitucional(cierre)}.`;
};

/** Lo que viaja al servidor. «Sin restricción» solo cambia el tipo: las horas no se tocan. */
const comoCambios = (valores: ValoresVentana): ActualizarVentana => {
  if (valores.tipo === "SIN_RESTRICCION") return { tipo: valores.tipo };
  const mensaje = valores.mensajeCierre.trim();
  return {
    tipo: valores.tipo,
    horaApertura: valores.horaApertura || null,
    horaCierre: valores.horaCierre || null,
    mensajeCierre: mensaje.length > 0 ? mensaje : undefined,
  };
};

const ModalVentana: FC<ModalVentanaProps> = ({
  ventana,
  cierreRegistro = null,
  guardando,
  aviso,
  onGuardar,
  onCancelar,
}) => {
  const { nombreDe } = useCatalogoRoles();
  /** La pregunta «¿Descartar los cambios?», dentro del modal. */
  const [confirmando, setConfirmando] = useState(false);
  /** El tipo que había antes de desmarcar «Ventana vigente», para devolverlo al marcarla. */
  const tipoAntesDeSuspender = useRef<TipoVentana>("DIARIO");

  /*
    EL CIERRE ES UNA FUNCIÓN ESTABLE, Y NO ES UN DETALLE. `usePanelAccesible` se vuelve a montar
    cada vez que cambia `onCerrar`, y al desmontarse devuelve el foco: una función nueva en cada
    pulsación haría saltar el foco fuera del campo mientras se escribe. Lee lo vigente por ref.
  */
  const vigente = useRef({ dirty: false, confirmando, onCancelar });
  useEffect(() => {
    vigente.current.confirmando = confirmando;
    vigente.current.onCancelar = onCancelar;
  }, [confirmando, onCancelar]);

  /** ✕, Cancelar, Esc y el clic en el fondo. Sobre la pregunta, vuelve a la edición. */
  const intentarCerrar = useCallback(() => {
    if (vigente.current.confirmando) {
      setConfirmando(false);
      return;
    }
    if (vigente.current.dirty) {
      setConfirmando(true);
      return;
    }
    vigente.current.onCancelar();
  }, []);

  if (!ventana) return null;

  const iniciales: ValoresVentana = {
    tipo: tipoInicial(ventana),
    horaApertura: ventana.horaApertura ?? "",
    horaCierre: ventana.horaCierre ?? "",
    mensajeCierre: ventana.mensajeCierre ?? "",
  };

  return (
    <Formik<ValoresVentana>
      initialValues={iniciales}
      validationSchema={esquemaVentana}
      validateOnMount
      onSubmit={(valores) => onGuardar(comoCambios(valores))}
    >
      {({
        values,
        errors,
        dirty,
        isValid,
        handleSubmit,
        handleChange,
        handleBlur,
        setFieldValue,
      }) => {
        const sinRestriccion = values.tipo === "SIN_RESTRICCION";
        vigente.current.dirty = dirty;

        // Un error de hora se muestra en cuanto el campo cambió: reemplaza a la línea de ayuda.
        const errorDeHora =
          !sinRestriccion &&
          ((values.horaApertura !== iniciales.horaApertura && errors.horaApertura) ||
            ((values.horaCierre !== iniciales.horaCierre ||
              values.horaApertura !== iniciales.horaApertura) &&
              errors.horaCierre));
        const errorDeMensaje =
          !sinRestriccion &&
          values.mensajeCierre !== iniciales.mensajeCierre &&
          errors.mensajeCierre;

        const inconsistente = sinRestriccion
          ? null
          : detectarHoraInconsistente(
              values.mensajeCierre,
              values.horaApertura || null,
              values.horaCierre || null,
            );

        const vistaPrevia = resolverMensajeVentana(
          values.mensajeCierre.trim(),
          values.horaApertura || null,
          values.horaCierre || null,
        );

        const cabecera = (
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Iconos nombre="ventanas" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h3 id={ID_TITULO} className="text-lg font-semibold">
                Editar ventana de carga
              </h3>
              <p
                className="truncate text-sm text-base-content/70"
                title={`${nombreDe(ventana.rol)} · Hora local ${ZONA}`}
              >
                {nombreDe(ventana.rol)} · Hora local {ZONA}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              aria-label="Cerrar"
              title="Cerrar (Esc)"
              onClick={intentarCerrar}
              disabled={guardando}
            >
              ✕
            </button>
          </div>
        );

        const pie = confirmando ? (
          <div
            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            role="alertdialog"
            aria-label="¿Descartar los cambios?"
          >
            <p className="font-semibold">¿Descartar los cambios?</p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmando(false)}
                autoFocus
              >
                Seguir editando
              </button>
              <button
                type="button"
                className="btn btn-ghost text-error"
                onClick={onCancelar}
              >
                Descartar
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-base-content/70" role="status">
              {dirty ? "Cambios sin guardar" : "Sin cambios"}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-outline"
                onClick={intentarCerrar}
                disabled={guardando}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form={ID_FORMULARIO}
                className="btn btn-primary"
                disabled={guardando || !dirty || !isValid}
              >
                {guardando ? (
                  <>
                    <span
                      className="loading loading-spinner loading-sm"
                      aria-hidden="true"
                    />
                    Guardando…
                  </>
                ) : (
                  "Guardar"
                )}
              </button>
            </div>
          </div>
        );

        return (
          <MarcoModal
            abierto
            etiqueta="Editar ventana de carga"
            etiquetadoPor={ID_TITULO}
            ancho="ventana"
            cuerpoAcotado
            cabecera={cabecera}
            pie={pie}
            cerrarConFondo
            onCerrar={guardando ? undefined : intentarCerrar}
          >
            <form
              id={ID_FORMULARIO}
              className="flex flex-col gap-4"
              noValidate
              onSubmit={(evento) => {
                evento.preventDefault();
                handleSubmit();
              }}
            >
              {/* a) TIPO DE VENTANA · etiqueta arriba, ayuda debajo según el tipo. */}
              <div className="form-control w-full">
                <label className="label" htmlFor="ventana-tipo">
                  <span className={CLASE_ETIQUETA}>Tipo de ventana</span>
                </label>
                <select
                  id="ventana-tipo"
                  name="tipo"
                  className="select select-bordered select-sm w-full"
                  value={values.tipo}
                  onChange={handleChange}
                  disabled={guardando}
                  aria-describedby="ventana-tipo-ayuda"
                  autoFocus
                >
                  {TIPOS_VENTANA_ELEGIBLES.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {NOMBRE_TIPO_VENTANA[tipo]}
                    </option>
                  ))}
                </select>
                <span id="ventana-tipo-ayuda" className={`mt-1 ${CLASE_AYUDA}`}>
                  {AYUDA_TIPO_VENTANA[values.tipo]}
                </span>
              </div>

              {/* b) HORAS · dos columnas, una sola línea de ayuda (o el error) bajo ambas. */}
              <div className="flex flex-col gap-1">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="form-control w-full">
                    <label className="label" htmlFor="ventana-apertura">
                      <span className={CLASE_ETIQUETA}>Hora de apertura</span>
                    </label>
                    <input
                      id="ventana-apertura"
                      name="horaApertura"
                      type="time"
                      className={`input input-bordered input-sm w-full ${
                        errorDeHora && errors.horaApertura ? "input-error" : ""
                      }`}
                      value={values.horaApertura}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      disabled={guardando || sinRestriccion}
                      aria-describedby="ventana-horas-ayuda"
                      aria-invalid={Boolean(errorDeHora && errors.horaApertura)}
                    />
                  </div>
                  <div className="form-control w-full">
                    <label className="label" htmlFor="ventana-cierre">
                      <span className={CLASE_ETIQUETA}>Hora de cierre</span>
                    </label>
                    <input
                      id="ventana-cierre"
                      name="horaCierre"
                      type="time"
                      className={`input input-bordered input-sm w-full ${
                        errorDeHora && errors.horaCierre ? "input-error" : ""
                      }`}
                      value={values.horaCierre}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      disabled={guardando || sinRestriccion}
                      aria-describedby="ventana-horas-ayuda"
                      aria-invalid={Boolean(errorDeHora && errors.horaCierre)}
                    />
                  </div>
                </div>
                {errorDeHora ? (
                  <span
                    id="ventana-horas-ayuda"
                    className="text-xs text-error"
                    role="alert"
                  >
                    {errorDeHora}
                  </span>
                ) : (
                  <span id="ventana-horas-ayuda" className={CLASE_AYUDA}>
                    {sinRestriccion
                      ? "Sin restricción: no se usan horas."
                      : ayudaDeHoras(values.horaApertura, values.horaCierre)}
                    {/* RN-56 · la DAF empieza cuando cierra el registro de operativos, o después. */}
                    {ventana.rol === "DAF" && cierreRegistro && !sinRestriccion && (
                      <>
                        {" "}Debe empezar cuando cierra el registro de operativos (
                        {comoHoraInstitucional(cierreRegistro)}) o después.
                      </>
                    )}
                  </span>
                )}
              </div>

              {/* c) MENSAJE · a todo el ancho, ayuda debajo. */}
              <div className="form-control w-full">
                <label className="label" htmlFor="ventana-mensaje">
                  <span className={CLASE_ETIQUETA}>
                    Mensaje que verá el funcionario
                  </span>
                </label>
                <textarea
                  id="ventana-mensaje"
                  name="mensajeCierre"
                  className={`textarea textarea-bordered w-full ${
                    errorDeMensaje ? "textarea-error" : ""
                  }`}
                  rows={3}
                  value={values.mensajeCierre}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  disabled={guardando || sinRestriccion}
                  aria-describedby="ventana-mensaje-ayuda"
                  aria-invalid={Boolean(errorDeMensaje)}
                />
                {errorDeMensaje ? (
                  <span
                    id="ventana-mensaje-ayuda"
                    className="mt-1 text-xs text-error"
                    role="alert"
                  >
                    {errorDeMensaje}
                  </span>
                ) : (
                  <span id="ventana-mensaje-ayuda" className={`mt-1 ${CLASE_AYUDA}`}>
                    Aparece cuando intenta cargar fuera de horario. Use {"{cierre}"} o{" "}
                    {"{apertura}"} para que la hora se actualice sola.
                  </span>
                )}

                {/* d) HORA FIJA QUE NO ES LA DE LA VENTANA. */}
                {inconsistente && values.horaCierre && (
                  <div
                    className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-warning bg-warning/15 p-3 text-sm text-base-content"
                    role="alert"
                  >
                    <span className="min-w-0 leading-normal">
                      {/*
                        CONTRASTE (2026-10-07). En el tema claro `warning-content` es BLANCO: sobre el
                        fondo ámbar claro no se leía. El texto va en `base-content` (oscuro en el tema
                        claro, claro en el oscuro: ≥ 4.5:1 en los dos) y el ámbar queda en el icono.
                      */}
                      <span className="text-warning" aria-hidden="true">
                        ⚠{" "}
                      </span>
                      El mensaje dice <strong>{inconsistente.texto}</strong> pero la hora de cierre
                      es <strong>{comoHoraInstitucional(values.horaCierre)}</strong>.
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm whitespace-nowrap border-warning bg-base-100 text-base-content"
                      onClick={() =>
                        void setFieldValue(
                          "mensajeCierre",
                          usarMarcadorCierre(values.mensajeCierre, inconsistente.texto),
                        )
                      }
                    >
                      Usar {"{cierre}"}
                    </button>
                  </div>
                )}
              </div>

              {/* e) ASÍ LO VERÁ EL FUNCIONARIO · el mismo aviso que ve en P-01. */}
              <div className="flex flex-col gap-1">
                <p className="text-xs font-semibold uppercase text-base-content/70">
                  Así lo verá el funcionario
                </p>
                <div
                  className="rounded-md border border-dashed border-base-300 bg-base-200 p-3"
                  aria-live="polite"
                >
                  {sinRestriccion ? (
                    <p className="text-sm text-base-content/70">
                      Sin restricción: no se muestra mensaje.
                    </p>
                  ) : (
                    <AvisoVentanaCerrada>
                      {vistaPrevia || "Escriba el mensaje para verlo aquí."}
                    </AvisoVentanaCerrada>
                  )}
                </div>
              </div>

              {/* f) VENTANA VIGENTE · otra forma de decir el tipo (ver la cabecera del archivo). */}
              <label className="flex cursor-pointer items-start gap-3" htmlFor="ventana-vigente">
                <input
                  id="ventana-vigente"
                  type="checkbox"
                  className="checkbox checkbox-sm mt-0.5"
                  checked={!sinRestriccion}
                  disabled={guardando}
                  aria-describedby="ventana-vigente-ayuda"
                  onChange={(evento) => {
                    if (evento.target.checked) {
                      void setFieldValue("tipo", tipoAntesDeSuspender.current);
                      return;
                    }
                    tipoAntesDeSuspender.current = values.tipo;
                    void setFieldValue("tipo", "SIN_RESTRICCION");
                  }}
                />
                <span className="flex min-w-0 flex-col whitespace-normal">
                  <span className="text-sm font-semibold">Ventana vigente</span>
                  <span id="ventana-vigente-ayuda" className={CLASE_AYUDA}>
                    Si la desactiva, el rol queda sin restricción horaria y puede cargar a
                    cualquier hora.
                  </span>
                </span>
              </label>

              {/* El rechazo del servidor, tal cual (regla 7), arriba del pie. */}
              {aviso && (
                <div className="alert alert-error text-sm" role="alert">
                  <span>{aviso}</span>
                </div>
              )}
            </form>
          </MarcoModal>
        );
      }}
    </Formik>
  );
};

export default ModalVentana;

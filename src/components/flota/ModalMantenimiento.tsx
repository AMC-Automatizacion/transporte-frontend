/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Mantenimiento de vehículos
 * Archivo: ModalMantenimiento.tsx
 * Responsabilidad: Capturar una parada de taller. RN-DAF-05.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-31
 *
 * TRES DE LOS CINCO CAMPOS SON OPCIONALES, y es una decisión de uso, no un descuido.
 *
 * El taller llama y dice «me traen la 7056 el jueves». En ese momento se sabe la placa y
 * las fechas; el taller concreto, la hora de la cita y el motivo llegan después. Exigirlos
 * retrasaría el registro justo cuando más urge que la placa deje de ofrecerse a la DAF.
 *
 * LAS FECHAS SON `input type="date"` DIRECTOS, NO `DateInput` de Formik: aquél convierte a
 * `Date` y en Quito —UTC−5— eso desplaza la fecha un día. Regla 12 de CLAUDE.md.
 */

import { Field, Form, Formik } from "formik";
import type { FC } from "react";

import MarcoModal from "../common/MarcoModal.tsx";
import { DateTextInput, TextInput } from "../forms/FormikField.tsx";
import EnfocarPrimerError from "../forms/EnfocarPrimerError.tsx";
import { esquemaMantenimiento } from "../../config/validationSchemas.ts";
import type { VehiculoDeLaFlota } from "../../interfaces/Transporte.ts";

export type ValoresMantenimiento = {
  desde: string;
  hasta: string;
  taller: string;
  hora: string;
  motivo: string;
  /**
   * Zonal del taller (Fase 5, 2026-10-06). Con hora, la cita genera la TAREA «Llevar a taller»
   * hacia esta zonal, asignable en la línea de tiempo como un bloque más.
   */
  zonalTallerId: string;
  /**
   * El vehículo, cuando el modal se abre desde «Programar mantenimiento» sin uno elegido
   * (2026-10-06). Con `vehiculo` dado, va vacío y no se pide.
   */
  vehiculoId?: string;
};

/** Aviso de la tarea que generará la cita: el texto exacto que se ve en el modal. */
export const AVISO_TAREA_TALLER =
  "Se creará la tarea “Llevar a taller” en la planificación de ese día.";

type ModalMantenimientoProps = {
  abierto: boolean;
  vehiculo: VehiculoDeLaFlota | null;
  guardando: boolean;
  /** Rechazo del servidor. Se muestra tal cual (regla 7). */
  aviso: string | null;
  /** Zonales para ubicar el taller (destino de la tarea). */
  zonales?: { id: number; nombre: string }[];
  /** Flota para elegir el vehículo cuando `vehiculo` es nulo («Programar mantenimiento»). */
  vehiculos?: VehiculoDeLaFlota[];
  /** Fecha con la que nace «Desde» (la fecha de trabajo de la DAF). */
  desdeInicial?: string;
  /**
   * Vehículo con el que nace el selector (2026-10-06): «Programar» desde la fila de la flota llega
   * con la placa ya elegida, y se puede cambiar.
   */
  vehiculoInicialId?: number;
  onGuardar: (valores: ValoresMantenimiento) => void;
  onCancelar: () => void;
};

const ModalMantenimiento: FC<ModalMantenimientoProps> = ({
  abierto,
  vehiculo,
  guardando,
  aviso,
  zonales = [],
  vehiculos,
  desdeInicial = "",
  vehiculoInicialId,
  onGuardar,
  onCancelar,
}) => {
  const elegirVehiculo = !vehiculo && (vehiculos?.length ?? 0) > 0;
  if (!abierto || (!vehiculo && !elegirVehiculo)) return null;

  const iniciales: ValoresMantenimiento = {
    desde: desdeInicial,
    hasta: desdeInicial,
    vehiculoId: vehiculoInicialId === undefined ? "" : String(vehiculoInicialId),
    taller: "",
    hora: "",
    motivo: "",
    zonalTallerId: "",
  };

  return (
    <MarcoModal
      abierto={abierto}
      etiqueta={
        vehiculo ? `Registrar mantenimiento de ${vehiculo.placa}` : "Programar mantenimiento"
      }
      ancho="lg"
      onCerrar={guardando ? undefined : onCancelar}
    >
      <h3 className="mb-1 text-lg font-semibold">
        {vehiculo ? `Mantenimiento de ${vehiculo.placa}` : "Programar mantenimiento"}
      </h3>
      <p className="mb-4 text-xs text-base-content/70">
        Mientras dure la parada, {vehiculo ? "esta placa" : "la placa"} se ofrecerá inhabilitada en la
        asignación de transporte y no se podrá asignar.
      </p>

      {aviso && (
        <div
          className="alert alert-error mb-4"
          role="alert"
        >
          <span>{aviso}</span>
        </div>
      )}

      <Formik<ValoresMantenimiento>
        initialValues={iniciales}
        enableReinitialize
        validationSchema={esquemaMantenimiento}
        validate={(valores) =>
          elegirVehiculo && !valores.vehiculoId
            ? { vehiculoId: "Elija el vehículo que va al taller." }
            : {}
        }
        onSubmit={onGuardar}
      >
        {({ values, errors, submitCount }) => (
        <Form className="flex flex-col gap-3">
          <EnfocarPrimerError />
          {elegirVehiculo && (
            <label className="flex flex-col gap-1 text-sm">
              Vehículo
              <Field
                as="select"
                name="vehiculoId"
                className="select select-bordered select-sm"
                aria-label="Vehículo"
              >
                <option value="">Elija la placa…</option>
                {vehiculos?.map((opcion) => (
                  <option key={opcion.id} value={opcion.id}>
                    {opcion.placa}
                    {opcion.descripcion ? ` · ${opcion.descripcion}` : ""}
                  </option>
                ))}
              </Field>
              {submitCount > 0 && errors.vehiculoId && (
                <span className="text-xs text-error" role="alert">
                  {errors.vehiculoId}
                </span>
              )}
            </label>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field
              name="desde"
              component={DateTextInput}
              label="Desde"
              required
            />
            <Field
              name="hasta"
              component={DateTextInput}
              label="Hasta"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field
              name="taller"
              component={TextInput}
              label="Taller"
              placeholder="AMBACAR"
            />
            <Field
              name="hora"
              component={TextInput}
              label="Hora de la cita"
              placeholder="08:00"
            />
          </div>

          <Field
            name="motivo"
            component={TextInput}
            label="Motivo"
            placeholder="Cambio de frenos"
          />

          <label className="flex flex-col gap-1 text-sm">
            Zonal del taller
            <Field
              as="select"
              name="zonalTallerId"
              className="select select-bordered select-sm"
              aria-label="Zonal del taller"
            >
              <option value="">Sin zonal</option>
              {zonales.map((zonal) => (
                <option key={zonal.id} value={zonal.id}>
                  {zonal.nombre}
                </option>
              ))}
            </Field>
            <span className="text-xs text-base-content/60">
              Con hora de la cita, se crea la tarea «Llevar a taller» para asignarla a un
              conductor.
            </span>
          </label>

          {/* Con hora, se avisa EN EL MOMENTO de lo que va a pasar (2026-10-06). */}
          {values.hora.trim() !== "" && (
            <div className="alert alert-info" role="status">
              <span>{AVISO_TAREA_TALLER}</span>
            </div>
          )}

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onCancelar}
              disabled={guardando}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={guardando}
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
                "Registrar parada"
              )}
            </button>
          </div>
        </Form>
        )}
      </Formik>
    </MarcoModal>
  );
};

export default ModalMantenimiento;

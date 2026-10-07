/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de flota
 * Archivo: ModalVehiculo.tsx
 * Responsabilidad: Dar de alta o corregir un vehículo del maestro.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-20
 *
 * LA PLACA SÍ SE PUEDE CORREGIR, a diferencia de la cédula de un conductor o del correo de
 * una cuenta. El servidor lo admite y tiene sentido: una placa mal digitada es un error de
 * captura y el vehículo sigue siendo el mismo. La cédula, en cambio, identifica a otra
 * persona, y cambiarla no sería corregir el registro sino crear otro.
 *
 * NO SE VALIDA CONTRA UN PATRÓN DE PLACA, y es deliberado: `vehi_placa` es `VarChar(10)` y
 * **ninguna fuente define el formato**. La flota de la AMC incluye motocicletas y vehículos
 * con placa institucional, y ninguna transcripción dice cómo se escriben. Inventar aquí un
 * `AAA-0000` rechazaría placas legítimas el primer día.
 *
 * LA FICHA DEL VEHÍCULO (2026-10-06): tipo, asientos, kilometraje y vencimientos de matrícula y
 * SOAT. Los ASIENTOS deciden si cabe el personal de un operativo (bloqueo duro de la asignación);
 * los vencimientos se avisan en palabras (regla 6). Desde la versión consolidada (2026-10-06) el
 * aviso es el que CALCULA EL SERVIDOR (`alertasVencimiento`, con `DAF_DIAS_AVISO_VENCIMIENTO`):
 * aquí ya no se cuentan días contra un 30 fijo (regla 2).
 */

import { Field, Form, Formik } from "formik";
import type { FC } from "react";

import MarcoModal from "../common/MarcoModal.tsx";

import {
  DateTextInput,
  NumberInput,
  TextInput,
} from "../forms/FormikField.tsx";
import EnfocarPrimerError from "../forms/EnfocarPrimerError.tsx";
import { esquemaVehiculo } from "../../config/validationSchemas.ts";
import type {
  AlertaVencimiento,
  Vehiculo,
} from "../../interfaces/Transporte.ts";
import { textoAlertaVencimiento } from "../../utils/flota.util.ts";

/**
 * Lo que el formulario maneja. Los números viajan como TEXTO (un input vacío es «no consta», no
 * cero); la página los convierte antes de enviarlos.
 */
export type ValoresVehiculo = {
  placa: string;
  descripcion: string;
  tipo: string;
  asientos: string;
  kilometraje: string;
  matriculaVencimiento: string;
  soatVencimiento: string;
};

type ModalVehiculoProps = {
  abierto: boolean;
  /** Con vehículo se edita; sin él se da de alta. */
  vehiculo: Vehiculo | null;
  guardando: boolean;
  /** Rechazo del servidor. Se muestra tal cual (regla 7). */
  aviso: string | null;
  onGuardar: (valores: ValoresVehiculo) => void;
  onCancelar: () => void;
};

/** El aviso del servidor bajo su campo: «SOAT: vencido desde…» / «Matrícula: vence en N días». */
const AvisoVencimiento: FC<{ alerta: AlertaVencimiento | undefined }> = ({
  alerta,
}) => {
  if (!alerta) return null;
  return (
    <span
      className={`text-xs ${alerta.estado === "VENCIDO" ? "text-error" : "text-warning"}`}
      role="status"
    >
      {textoAlertaVencimiento(alerta)}
    </span>
  );
};

const ModalVehiculo: FC<ModalVehiculoProps> = ({
  abierto,
  vehiculo,
  guardando,
  aviso,
  onGuardar,
  onCancelar,
}) => {
  if (!abierto) return null;

  const iniciales: ValoresVehiculo = {
    placa: vehiculo?.placa ?? "",
    descripcion: vehiculo?.descripcion ?? "",
    tipo: vehiculo?.tipo ?? "",
    asientos:
      vehiculo?.asientos !== null && vehiculo?.asientos !== undefined
        ? String(vehiculo.asientos)
        : "",
    kilometraje:
      vehiculo?.kilometraje !== null && vehiculo?.kilometraje !== undefined
        ? String(vehiculo.kilometraje)
        : "",
    matriculaVencimiento: vehiculo?.matriculaVencimiento ?? "",
    soatVencimiento: vehiculo?.soatVencimiento ?? "",
  };

  return (
    <MarcoModal
      abierto={abierto}
      etiqueta={vehiculo ? "Editar vehículo" : "Nuevo vehículo"}
      ancho="2xl"
      onCerrar={guardando ? undefined : onCancelar}
    >
        <h3 className="mb-1 text-lg font-semibold">
          {vehiculo ? `Editar ${vehiculo.placa}` : "Nuevo vehículo"}
        </h3>
        <p className="mb-4 text-xs text-base-content/70">
          La descripción es lo que distingue dos placas parecidas cuando la DAF
          asigna con prisa. Conviene escribirla.
        </p>

        {aviso && (
          <div
            className="alert alert-error mb-4"
            role="alert"
          >
            <span>{aviso}</span>
          </div>
        )}

        <Formik<ValoresVehiculo>
          initialValues={iniciales}
          enableReinitialize
          validationSchema={esquemaVehiculo}
          onSubmit={onGuardar}
        >
          {() => (
          <Form className="flex flex-col gap-3">
            <EnfocarPrimerError />
            <Field
              name="placa"
              component={TextInput}
              label="Placa"
              required
              placeholder="PBA-1234"
            />
            <Field
              name="descripcion"
              component={TextInput}
              label="Descripción"
              placeholder="Camioneta doble cabina blanca"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field
                name="tipo"
                component={TextInput}
                label="Tipo"
                placeholder="Camioneta"
              />
              <Field
                name="asientos"
                component={NumberInput}
                label="Asientos (pasajeros)"
                placeholder="4"
              />
              <Field
                name="kilometraje"
                component={NumberInput}
                label="Kilometraje"
                placeholder="85000"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col">
                <Field
                  name="matriculaVencimiento"
                  component={DateTextInput}
                  label="Matrícula vence"
                />
                <AvisoVencimiento
                  alerta={vehiculo?.alertasVencimiento?.find(
                    (alerta) => alerta.documento === "MATRICULA",
                  )}
                />
              </div>
              <div className="flex flex-col">
                <Field
                  name="soatVencimiento"
                  component={DateTextInput}
                  label="SOAT vence"
                />
                <AvisoVencimiento
                  alerta={vehiculo?.alertasVencimiento?.find(
                    (alerta) => alerta.documento === "SOAT",
                  )}
                />
              </div>
            </div>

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
                  "Guardar"
                )}
              </button>
            </div>
          </Form>
          )}
        </Formik>
    </MarcoModal>
  );
};

export default ModalVehiculo;

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: FormularioOperativo.tsx
 * Responsabilidad: Capturar el operativo en disposición horizontal.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * DISPOSICIÓN HORIZONTAL, EN CUATRO COLUMNAS. FASE5 §4.1.
 *
 * La meta declarada por el Product Owner es **registrar un operativo en dos o tres
 * minutos**. Un formulario en una sola columna obliga a desplazarse para ver lo que ya se
 * escribió, y a 1440 px desperdicia dos tercios de la pantalla.
 *
 * La rejilla es `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`: a 375 px los
 * campos se apilan sin desbordamiento, y a 1440 px caben las cuatro columnas sin
 * desplazamiento horizontal.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * FORMIK ES LA ÚNICA FUENTE DE VERDAD del formulario, incluidos los selectores en
 * cascada. Con la mitad de los valores en Formik y la otra mitad en estado propio de la
 * página, limpiar el formulario tras registrar habría que hacerlo dos veces, y la segunda
 * se olvida.
 */

import { Field, Form, Formik, type FormikHelpers } from "formik";
import type { FC } from "react";

import { esquemaOperativo } from "../../config/validationSchemas.ts";
import type { CatalogosFormulario } from "../../interfaces/Formulario.ts";
import type { PersonaElegible } from "../../interfaces/Personal.ts";
import { TextAreaInput } from "../forms/FormikField.tsx";
import SelectorTokens from "../forms/SelectorTokens.tsx";
import {
  duracionEnHoras,
  horasSeleccionables,
} from "../../utils/horario.util.ts";
import {
  OPCION_ADICIONALES,
  VALORES_INICIALES,
  type ValoresOperativo,
} from "../../utils/valoresOperativo.util.ts";
import SelectorPersonal, {
  type PersonaAgregada,
} from "./SelectorPersonal.tsx";
import SelectorZonalPunto from "./SelectorZonalPunto.tsx";

type Institucion = CatalogosFormulario["instituciones"][number];

/**
 * ETIQUETAS DEL SELECTOR DE INSTITUCIONES, FUERA DEL COMPONENTE A PROPÓSITO.
 *
 * `SelectorTokens` las lleva en las dependencias de su filtro memoizado. Declaradas en
 * línea serían funciones nuevas en cada pintado y el filtro se recalcularía siempre, que
 * es tanto como no haberlo memoizado.
 */
const siglaDeInstitucion = (institucion: Institucion): string =>
  institucion.sigla;

/**
 * En la semilla actual varias instituciones traen `sigla` y `nombre` iguales —«AMC · AMC»,
 * «Secretaría de Seguridad · Secretaría de Seguridad»—. Repetirlo no informa de nada y
 * duplica el ancho de la fila, así que cuando coinciden se escribe una sola vez.
 */
const nombreDeInstitucion = (institucion: Institucion): string =>
  institucion.sigla === institucion.nombre
    ? institucion.nombre
    : `${institucion.sigla} · ${institucion.nombre}`;

type FormularioOperativoProps = {
  /**
   * Solo el código, no el formulario entero: es lo único que este componente necesita
   * —viaja en el cuerpo de la petición— y pedir el objeto completo obligaría a P-02 a
   * fabricar uno para editar, cuando lo que tiene es el operativo.
   */
  formularioCodigo: string;
  catalogos: CatalogosFormulario | null;
  puntos: CatalogosFormulario["puntos"];
  cargandoPuntos: boolean;
  onZonalElegida: (zonalId: number | null) => void;
  /**
   * Avisa del horario en cuanto se elige, para que la lista de personal se pida con él.
   *
   * SIN ESTO EL SERVIDOR NO PUEDE FILTRAR. `GET /personal/elegible` aplica las seis
   * reglas de descanso **solo si recibe el horario**; sin él únicamente puede descartar
   * por área y por ausencia. La pantalla lo pedía sin horario, así que ofrecía a gente
   * ya ocupada y el cruce solo aparecía al asignar, con el operativo ya creado.
   */
  onHorarioElegido: (horaInicio: string, horaFin: string) => void;

  candidatos: PersonaElegible[];
  cargandoPersonal: boolean;
  personalAgregado: PersonaAgregada[];
  onAgregarPersona: (persona: PersonaElegible) => void;
  onRetirarPersona: (funcionarioId: number) => void;
  avisoPersonal: string | null;

  /**
   * Valores de partida. Sin ellos el formulario nace vacío, que es el registro (P-01);
   * con ellos, edita un operativo existente (P-02) con las mismas validaciones.
   */
  valoresIniciales?: ValoresOperativo;
  /** Texto del botón principal. «Registrar operativo» al crear; otro al editar. */
  textoAccion?: string;
  /** Acción secundaria, para cancelar la edición. Sin ella no se dibuja el botón. */
  onCancelar?: () => void;

  /** RN-56 y RN-58: la ventana cerrada o el cuadro cerrado bloquean la captura. */
  bloqueado: boolean;
  guardando: boolean;
  onGuardar: (
    valores: ValoresOperativo,
    ayudas: FormikHelpers<ValoresOperativo>,
  ) => void | Promise<void>;
};

const FormularioOperativo: FC<FormularioOperativoProps> = ({
  formularioCodigo,
  catalogos,
  puntos,
  cargandoPuntos,
  onZonalElegida,
  onHorarioElegido,
  candidatos,
  cargandoPersonal,
  personalAgregado,
  onAgregarPersona,
  onRetirarPersona,
  avisoPersonal,
  valoresIniciales,
  textoAccion = "Registrar operativo",
  onCancelar,
  bloqueado,
  guardando,
  onGuardar,
}) => (
  <Formik<ValoresOperativo>
    initialValues={
      valoresIniciales ?? { ...VALORES_INICIALES, formularioCodigo }
    }
    enableReinitialize
    validationSchema={esquemaOperativo}
    onSubmit={onGuardar}
  >
    {({ values, setFieldValue, errors, touched }) => {
      const duracion = duracionEnHoras(values.horaInicio, values.horaFin);

      return (
        <Form className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <div className="form-control w-full">
              <label
                className="label"
                htmlFor="horaInicio"
              >
                <span className="label-text font-medium">
                  Hora de inicio<span className="text-error ml-1">*</span>
                </span>
              </label>
              <select
                id="horaInicio"
                className={`select select-bordered w-full ${
                  touched.horaInicio && errors.horaInicio ? "select-error" : ""
                }`}
                value={values.horaInicio}
                disabled={bloqueado}
                onChange={(e) => {
                  void setFieldValue("horaInicio", e.target.value);
                  onHorarioElegido(e.target.value, values.horaFin);
                }}
              >
                <option value="">Seleccionar…</option>
                {horasSeleccionables().map((hora) => (
                  <option
                    key={hora}
                    value={hora}
                  >
                    {hora}
                  </option>
                ))}
              </select>
              {touched.horaInicio && errors.horaInicio && (
                <label className="label">
                  <span className="label-text-alt text-error">
                    {errors.horaInicio}
                  </span>
                </label>
              )}
            </div>

            <div className="form-control w-full">
              <label
                className="label"
                htmlFor="horaFin"
              >
                <span className="label-text font-medium">
                  Hora de fin<span className="text-error ml-1">*</span>
                </span>
              </label>
              <select
                id="horaFin"
                className={`select select-bordered w-full ${
                  touched.horaFin && errors.horaFin ? "select-error" : ""
                }`}
                value={values.horaFin}
                disabled={bloqueado}
                onChange={(e) => {
                  void setFieldValue("horaFin", e.target.value);
                  onHorarioElegido(values.horaInicio, e.target.value);
                }}
              >
                <option value="">Seleccionar…</option>
                {horasSeleccionables().map((hora) => (
                  <option
                    key={hora}
                    value={hora}
                  >
                    {hora}
                  </option>
                ))}
              </select>
              {touched.horaFin && errors.horaFin && (
                <label className="label">
                  <span className="label-text-alt text-error">
                    {errors.horaFin}
                  </span>
                </label>
              )}
              {duracion > 0 && (
                <span className="mt-1 text-xs text-base-content/70">
                  Duración: {duracion} h
                </span>
              )}
            </div>

            <SelectorZonalPunto
              zonales={catalogos?.zonales ?? []}
              zonalSeleccionada={values.zonalId === "" ? null : values.zonalId}
              onZonalChange={(zonalId) => {
                void setFieldValue("zonalId", zonalId ?? "");
                // Cambiar de zonal invalida el punto elegido: pertenecía a la anterior
                // y el servidor lo rechazaría por INV-07.
                void setFieldValue("punto", "");
                void setFieldValue("puntoLibre", "");
                onZonalElegida(zonalId);
              }}
              puntos={puntos}
              cargandoPuntos={cargandoPuntos}
              puntoSeleccionado={values.punto}
              onPuntoChange={(valor) => {
                void setFieldValue("punto", valor);
                if (valor !== OPCION_ADICIONALES) {
                  void setFieldValue("puntoLibre", "");
                }
              }}
              puntoLibre={values.puntoLibre}
              onPuntoLibreChange={(texto) =>
                void setFieldValue("puntoLibre", texto)
              }
              tiposControl={catalogos?.tiposControl ?? []}
              tipoSeleccionado={values.tipoControl}
              onTipoChange={(valor) => {
                void setFieldValue("tipoControl", valor);
                if (valor !== OPCION_ADICIONALES) {
                  void setFieldValue("tipoLibre", "");
                }
              }}
              tipoLibre={values.tipoLibre}
              onTipoLibreChange={(texto) =>
                void setFieldValue("tipoLibre", texto)
              }
              capturaLibrePunto={catalogos?.capturaLibrePunto ?? false}
              capturaLibreTipo={catalogos?.capturaLibreTipo ?? false}
              deshabilitado={bloqueado}
              /*
               * Un error se muestra cuando el campo se tocó, y al enviar Formik marca
               * como tocados todos: es el momento en que hacen falta. Mismo criterio
               * que `horaInicio` y `horaFin`, unas líneas más arriba.
               */
              errores={{
                zonal: touched.zonalId ? errors.zonalId : undefined,
                punto: touched.punto ? errors.punto : undefined,
                puntoLibre: touched.puntoLibre ? errors.puntoLibre : undefined,
                tipoControl: touched.tipoControl
                  ? errors.tipoControl
                  : undefined,
                tipoLibre: touched.tipoLibre ? errors.tipoLibre : undefined,
              }}
            />

            {/*
              VAL-09. Era un `<select multiple>` de 6 rem hasta el 2026-08-07: los nombres
              largos se partían dentro de la caja y añadir la quinta institución exigía
              Ctrl+clic. La validación y el valor que sube a Formik no cambiaron: sigue
              siendo `institucionesIds: number[]`.

              OCUPA UNA COLUMNA, como el resto de los campos. Estuvo a dos el 2026-08-11,
              cuando la lista pasó a verse siempre: con la lista más baja ya no hace falta
              el ancho doble, y a dos columnas descuadraba la rejilla.
            */}
            <SelectorTokens
              id="instituciones"
              etiqueta="Instituciones"
              obligatorio
              opciones={catalogos?.instituciones ?? []}
              seleccionadas={values.institucionesIds}
              onCambio={(ids) => void setFieldValue("institucionesIds", ids)}
              etiquetaCorta={siglaDeInstitucion}
              etiquetaLarga={nombreDeInstitucion}
              marcador="Escriba para buscar una institución…"
              deshabilitado={bloqueado}
              error={
                touched.institucionesIds && errors.institucionesIds
                  ? String(errors.institucionesIds)
                  : null
              }
            />

            <div className="sm:col-span-2">
              <SelectorPersonal
                candidatos={candidatos}
                cargando={cargandoPersonal}
                agregadas={personalAgregado}
                onAgregar={onAgregarPersona}
                onRetirar={onRetirarPersona}
                deshabilitado={bloqueado}
                avisoRechazo={avisoPersonal}
              />
            </div>

            <div className="sm:col-span-2">
              <Field
                name="observaciones"
                component={TextAreaInput}
                label="Observaciones"
                placeholder="Coordinaciones, novedades o detalles del operativo"
                disabled={bloqueado}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            {onCancelar && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={onCancelar}
                disabled={guardando}
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={bloqueado || guardando}
            >
              {guardando ? "Guardando…" : textoAccion}
            </button>
          </div>
        </Form>
      );
    }}
  </Formik>
);

export default FormularioOperativo;

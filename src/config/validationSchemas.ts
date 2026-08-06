/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Esquemas de validación de formularios
 * Archivo: validationSchemas.ts
 * Responsabilidad: Centralizar los esquemas de validación con Yup del módulo.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-04
 */

import * as Yup from "yup";

/**
 * RN-07 · Los horarios se registran únicamente en horas completas y medias horas.
 * Fuente: docs/FASE2-documentacion-funcional.md §8.1
 */
export const PATRON_HORA_MEDIA = /^([01]\d|2[0-3]):(00|30)$/;

/**
 * VAL-02 y VAL-03 · Hora de inicio y de fin obligatorias, en intervalos de treinta
 * minutos. La comprobación de que el fin es posterior al inicio contempla el cruce
 * de medianoche y se resuelve con utils/horario.util.ts.
 * Fuente: docs/FASE2-documentacion-funcional.md §19.1
 */
export const esquemaHorario = Yup.object().shape({
  horaInicio: Yup.string()
    .required("Indique la hora de inicio del operativo.")
    .matches(PATRON_HORA_MEDIA, "La hora debe ser en punto o media hora."),
  horaFin: Yup.string()
    .required("Indique la hora de fin del operativo.")
    .matches(PATRON_HORA_MEDIA, "La hora debe ser en punto o media hora."),
});

/**
 * Los esquemas de cada pantalla se agregan en la etapa E10 de
 * docs/IMPLEMENTATION_GUIDE.md §12. Las validaciones del navegador existen para dar
 * respuesta inmediata, nunca como control efectivo: toda regla se verifica también
 * en el servidor. Ver docs/FASE5-diseno-interfaz.md §7.1.
 */
export type HorarioFormValues = Yup.InferType<typeof esquemaHorario>;

/**
 * VAL-01 a VAL-11 · Registro de operativo (P-01, módulo M-22).
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LAS REGLAS DE DESCANSO **NO ESTÁN AQUÍ**, y su ausencia es deliberada.
 *
 * VAL-12 a VAL-18 —disponibilidad, patrulla consecutiva, tope de salidas, solapamiento,
 * jornada máxima, cupo compartido— dependen de datos que el navegador no posee: el
 * historial de la persona, sus otras asignaciones del día y los umbrales configurados.
 * Replicarlas aquí exigiría traerse esos datos al cliente, que es justo lo que la
 * frontera de `talento-operativo` impide.
 *
 * Se muestran al recibir el `409`, **sin perder lo capturado**.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
export const esquemaOperativo = Yup.object().shape({
  // VAL-01. El formulario se elige con el selector, no se escribe.
  formularioCodigo: Yup.string().required("Elija el formulario."),

  // VAL-02 y VAL-03.
  horaInicio: Yup.string()
    .required("Indique la hora de inicio del operativo.")
    .matches(PATRON_HORA_MEDIA, "La hora debe ser en punto o media hora."),
  horaFin: Yup.string()
    .required("Indique la hora de fin del operativo.")
    .matches(PATRON_HORA_MEDIA, "La hora debe ser en punto o media hora.")
    .notOneOf(
      [Yup.ref("horaInicio")],
      "El horario no tiene duración: indique una hora de fin distinta.",
    ),

  // VAL-04. Al menos una zonal. La pantalla ofrece una, pero el contrato admite varias.
  zonalId: Yup.number()
    .typeError("Elija al menos una zonal.")
    .required("Elija al menos una zonal."),

  // VAL-05 y VAL-06. El punto es del catálogo o capturado como adicional.
  punto: Yup.string().required("Elija el punto de encuentro."),
  puntoLibre: Yup.string()
    .max(220, "El punto adicional no puede superar los 220 caracteres.")
    .when("punto", {
      is: "ADICIONALES",
      then: (esquema) =>
        esquema.required("Escriba el punto de encuentro adicional."),
    }),

  // VAL-07 y VAL-08. Ídem para el tipo de control.
  tipoControl: Yup.string().required("Elija el tipo de control."),
  tipoLibre: Yup.string()
    .max(220, "El tipo adicional no puede superar los 220 caracteres.")
    .when("tipoControl", {
      is: "ADICIONALES",
      then: (esquema) =>
        esquema.required("Escriba el tipo de control adicional."),
    }),

  // VAL-09. Al menos una institución participante.
  institucionesIds: Yup.array()
    .of(Yup.number().required())
    .min(1, "Elija al menos una institución participante."),

  // VAL-11. Las observaciones son opcionales.
  observaciones: Yup.string().max(
    2000,
    "Las observaciones no pueden superar los 2000 caracteres.",
  ),
});

export type OperativoFormValues = Yup.InferType<typeof esquemaOperativo>;

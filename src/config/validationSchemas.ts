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

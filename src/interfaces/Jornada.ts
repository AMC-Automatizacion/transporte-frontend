/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del día (P-13)
 * Archivo: Jornada.ts
 * Responsabilidad: Declarar la jornada que consulta un rol departamental.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * NO ES `Matriz`, AUNQUE SE LE PAREZCA. Y NO SE UNIFICAN.
 *
 * `Matriz` es lo que P-04 le sirve a la Dirección: los nueve formularios, con el
 * indicador de flota y con `admiteAdicionales` para que P-05 ofrezca «Adicional». Esto es
 * lo que P-13 le sirve a **DMIT Instrucción**: los mismos nueve en pantalla, sin ninguna
 * de esas dos cosas, y con un campo que la matriz no necesita —`acceso`— que dice en qué
 * secciones se puede tocar el personal.
 *
 * Compartir el tipo obligaría a que los campos fueran opcionales en los dos sitios, y un
 * campo opcional es una invitación a no comprobarlo. Son dos contratos porque son dos
 * pantallas con dos permisos.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { Alerta } from "./Alerta";
import type { EstadoCuadro } from "./CuadroDiario";
import type { EstadoTransporte } from "./Operativo";

/**
 * Qué puede hacer en esta sección quien la consulta.
 *
 * `ESCRITURA` y `APORTA` se pintan igual —las dos ofrecen el personal— pero se conservan
 * distintas porque **el cupo solo existe en `APORTA`**, y cuando el servidor rechaza una
 * asignación por cupo, el motivo se lee mejor sabiendo cuál de las dos era.
 */
export type AccesoSeccion = "ESCRITURA" | "APORTA" | "LECTURA";

/** Fila de la jornada: un operativo con sus columnas. */
export interface FilaJornada {
  id: number;
  identificador: string;
  esAdicional: boolean;
  /** Identificador del operativo del que nace. Nulo en uno ordinario. */
  origen: string | null;
  horario: string;
  /**
   * Lo justo para nombrarlo en la tabla. **Sin `area` ni `telefono`**, que sí trae
   * `PersonaAsignada`: para editar el personal se pide `GET /operativos/:id`, igual que
   * hace P-05 al abrir una fila.
   */
  personal: { funcionarioId: number; nombre: string; esResponsable: boolean }[];
  zonales: string[];
  puntoEncuentro: string;
  tipoControl: string;
  instituciones: string[];
  conductor: string | null;
  placa: string | null;
  observaciones: string | null;
  estadoTransporte: EstadoTransporte;
  esNocturno: boolean;
  /** POL-06. Por celda: la pantalla sabe cuál marcar en Amarillo de Alerta. */
  alertas: Alerta[];
}

export interface SeccionJornada {
  numero: number;
  codigo: string;
  nombre: string;
  /** Los colores los entrega el servidor. El frontend no los define ni los interpreta. */
  colorFondo: string;
  colorAcento: string;
  colorNombre: string;
  responsable: string;
  /**
   * VA POR SECCIÓN, NO POR FILA. Todas las filas de una sección son del mismo
   * formulario, y el permiso de personal es del formulario. Repetirlo en cada fila daría
   * dos sitios donde consultarlo y dos que podrían discrepar.
   */
  acceso: AccesoSeccion;
  totalOperativos: number;
  filas: FilaJornada[];
  /** RN-53. Presente solo si el formulario quedó vacío y su ventana venció. */
  evidencia: {
    leyenda: string;
    responsable: string;
    horaCierre: string | null;
  } | null;
}

export interface Jornada {
  cabecera: {
    ordenTrabajo: string;
    fecha: string;
    fechaNatural: string;
    nroSemana: number;
    anioSemana: number;
    estado: EstadoCuadro;
    totalOperativos: number;
    totalAlertas: number;
    formulariosSinCarga: number;
  };
  secciones: SeccionJornada[];
}

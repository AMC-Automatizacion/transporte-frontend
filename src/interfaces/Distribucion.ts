/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Planificar el día · Reporte de distribución
 * Archivo: Distribucion.ts
 * Responsabilidad: El modelo del reporte «Distribución personal - vehicular» que entrega el servidor
 *                  (`GET /transporte/distribucion/:fecha`) y sus notas y citas de taller.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 *
 * Espejo de `transporte-backend/.../politicas/reporte-distribucion.ts`. El Excel y el PDF los arma el
 * servidor con el mismo modelo.
 */

/** Un conductor en su columna: la actividad trae la zonal y debajo sus horarios. */
export interface BloqueConductor {
  conductor: string;
  domicilio: string;
  placa: string;
  actividad: string[];
}

export interface FilaDistribucion {
  dia: BloqueConductor | null;
  coordinacion: { texto: string; custodio: boolean } | null;
  cambioCustodio: string | null;
  noche: BloqueConductor | null;
}

export interface ModeloDistribucion {
  fecha: string;
  titulo: string;
  hoja: string;
  filas: FilaDistribucion[];
  supervisor: { nombre: string; placa: string };
  horarios: { dia: string; noche: string };
  sinAsignar: { placa: string; ubicacion: string; taller: boolean }[];
  totalVehiculos: number;
  citas: { conductor: string; detalle: string }[];
  notas: string[];
  sinCubrir: string[];
}

export type TipoNotaDistribucion = "NOTA" | "CITA";

export interface NotaDistribucion {
  id: number;
  tipo: TipoNotaDistribucion;
  conductor: string | null;
  placa: string | null;
  detalle: string;
}

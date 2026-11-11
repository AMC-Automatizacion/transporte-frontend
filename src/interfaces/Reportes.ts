/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: Reportes.ts
 * Responsabilidad: Tipar el generador de reportes y el centro de descargas (contrato: CONTRATO-reportes.md §11).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * GENERADOR (2026-11-10). La pantalla de gráficos se reemplazó por un generador (filtros, columnas,
 * plantillas, formato y modo) con su centro de descargas: los tipos de las respuestas con gráficos
 * (`GET /reportes/:tipo`) salieron con ella.
 */

/** Los cuatro reportes. Cada uno con su permiso `reportes:<tipo>`. */
export type TipoReporte = "operativos" | "personal" | "transporte" | "zonas";

/** Los tres departamentos que registran operativos. */
export type Departamento = "DMIP_OPERATIVOS" | "DMIP_INSPECCIONES" | "DMIT_INSTRUCTOR";

/** Los filtros comunes; viajan en la URL para poder compartir el enlace. */
export interface FiltrosReporte {
  desde: string;
  hasta: string;
  departamento?: Departamento;
  formularioId?: number;
  zonaId?: number;
}

/** Un formulario del alcance (lo que el filtro «Formulario» puede ofrecer). */
export interface FormularioDelAlcance {
  id: number;
  numero: number;
  codigo: string;
  nombre: string;
  departamento: Departamento | null;
}

/** Lo que decide el servidor: qué puede ver quien consulta. */
export interface AlcanceReporte {
  todaLaAmc: boolean;
  /** «toda la AMC» o «formularios 5, 6 y 8». */
  texto: string;
  formularios: FormularioDelAlcance[];
}

/** El formato del archivo. */
export type FormatoExportacion = "pdf" | "xlsx" | "csv";

/** Una columna del catálogo cerrado de un reporte. */
export interface ColumnaCatalogo {
  clave: string;
  titulo: string;
  numerica?: boolean;
  peso?: number;
  porDefecto: boolean;
}

/** `GET /reportes/configuracion`: topes y, de cada reporte que puede ver, alcance y catálogo. */
export interface ConfiguracionReportes {
  rangoMaxDias: number;
  descargaDirectaMaxDias: number;
  caducidadDias: number;
  enCursoMax: number;
  tipos: {
    tipo: TipoReporte;
    alcance: AlcanceReporte;
    columnas: ColumnaCatalogo[];
  }[];
}

/** `GET /reportes/estimacion`. */
export interface EstimacionReporte {
  filas: number;
  bytes: number;
  dias: number;
}

export type EstadoEjecucion = "EN_COLA" | "GENERANDO" | "LISTO" | "FALLIDO" | "CADUCADO";

/** Una fila del centro de descargas. */
export interface EjecucionReporte {
  id: string;
  /** El nombre en el centro (2026-11-10): el de la plantilla, o el reporte y su filtro principal. */
  titulo: string;
  plantillaId: number | null;
  tipo: TipoReporte;
  formato: FormatoExportacion;
  columnas: string[];
  periodo: { desde: string; hasta: string };
  filtros: {
    departamento: Departamento | null;
    formularioId: number | null;
    zonaId: number | null;
  };
  alcance: string;
  estado: EstadoEjecucion;
  progreso: number;
  motivoFallo: string | null;
  filas: number | null;
  tamanoBytes: number | null;
  solicitadoEn: string;
  terminadoEn: string | null;
  caducaEn: string | null;
  visto: boolean;
  nombreArchivo: string;
}

/** La ejecución lista con la misma configuración: `detalles.ejecucion` del 409 `REPORTE_YA_LISTO`. */
export interface EjecucionRepetida {
  id: string;
  titulo: string;
  formato: FormatoExportacion;
  solicitadoEn: string;
  caducaEn: string | null;
}

/** Lo que acompaña a un pedido: de qué plantilla sale y si se repite a sabiendas. */
export interface OpcionesGeneracion {
  plantillaId?: number;
  repetir?: boolean;
}

/** `GET /reportes/ejecuciones`. */
export interface CentroDescargas {
  ejecuciones: EjecucionReporte[];
  conteo: Record<EstadoEjecucion, number>;
  /** Listos que todavía no vio: el número de la campana. */
  noVistos: number;
}

/** El periodo relativo de una plantilla: los mismos atajos de la pantalla. */
export type PeriodoPlantilla = "hoy" | "semana" | "mes" | "ultimos90";

/** Una plantilla: guarda la consulta, nunca fechas exactas ni datos. */
export interface PlantillaReporte {
  id: number;
  nombre: string;
  tipo: TipoReporte;
  periodo: PeriodoPlantilla;
  columnas: string[];
  formato: FormatoExportacion;
  filtros: {
    departamento: Departamento | null;
    formularioId: number | null;
    zonaId: number | null;
  };
}

/** Lo que se envía para guardar una plantilla. */
export type NuevaPlantilla = Omit<PlantillaReporte, "id" | "filtros"> & {
  filtros: {
    departamento?: Departamento;
    formularioId?: number;
    zonaId?: number;
  };
};

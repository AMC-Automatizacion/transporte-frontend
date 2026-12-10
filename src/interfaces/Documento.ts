/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Documentos
 * Archivo: Documento.ts
 * Responsabilidad: Declarar la matriz consolidada y las órdenes de servicio.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * `DatoAislado` TIENE CUATRO CAMPOS. INV-24 y RN-50.
 *
 * La orden de servicio expone exclusivamente horario, funcionario, conductor y placa. El
 * motivo lo declara RN-51: la filtración del cuadro permitía a los intervenidos
 * anticiparse al operativo.
 *
 * Aquí se declara igual de cerrado que en el servidor. Ampliar esta interfaz —«para
 * mostrar también el punto de encuentro»— sería deshacer el aislamiento desde el lado
 * que menos se vigila.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { Alerta } from "./Alerta";
import type { EstadoCuadro } from "./CuadroDiario";
import type {
  AprobacionCompartida,
  AprobacionOperativo,
  AprobacionPersona,
  EstadoDepartamento,
} from "./Aprobacion";
import type { RolDepartamental } from "../config/env.ts";
import type {
  EstadoTransporte,
  EstadoTransporteVisible,
  NotaOperativo,
  TipoTransporte,
} from "./Operativo";

/** Fila de la matriz: las nueve columnas más observaciones. */
export interface FilaMatriz {
  id: number;
  identificador: string;
  /** Id único del registro (2026-10-27): siempre presente; lo comparten los operativos que nacen de él. */
  grupoRegistro: string;
  /**
   * ¿Se agrupa con su registro (patrulla 5/6 u 8)? Lo decide el servidor (`esLoteDeRegistro`).
   * Que tenga id NO lo dice: desde el 2026-10-27 todos lo tienen.
   */
  esLote: boolean;
  /** Registro por zonas del 8 (2026-10-28): de la zona principal. `null` en los demás. */
  esZonaPrincipal?: boolean | null;
  /**
   * EL BLOQUE AL QUE PERTENECE (2026-11-12). Las filas con el mismo `grupo` se pintan como UN
   * operativo: la patrulla, el registro por zonas y las copias del 8. Lo decide el servidor
   * (`agrupacion-matriz.ts`), con la misma función que combina las celdas del Excel y cuenta los
   * operativos de la cabecera; la pantalla ya no calcula claves.
   */
  grupo: string;
  /** Los identificadores del bloque, compactados («IGECU-001 a IGECU-003»). */
  operativoGrupo: string;
  /**
   * Si nació como ADICIONAL, y de qué operativo. 2026-08-20.
   *
   * Desde que la Dirección puede sumar un adicional a un cuadro ya cerrado, **existen dos
   * versiones del mismo documento firmado**. Quien compare la matriz de las 16H00 con la
   * de las 18H00 tiene que ver qué se añadió y de dónde salió, no deducirlo de que un
   * identificador empiece por `OCAPMO`.
   */
  esAdicional: boolean;
  /** Identificador del operativo del que nace. Nulo en un operativo ordinario. */
  origen: string | null;
  horario: string;
  /**
   * CON TELÉFONO DESDE EL 2026-08-27. Es la columna 3 del cuadro según `FASE2 §16.1`
   * —**PERSONAL ASIGNADO / TELÉFONO**— y lo pide RF-015 con prioridad alta.
   *
   * `null` es un caso real: hay fichas del maestro sin teléfono, y la tabla lo dice con
   * palabras en vez de dejar el hueco (regla 6).
   */
  personal: {
    funcionarioId: number;
    nombre: string;
    telefono: string | null;
    /** El cargo del Maestro (2026-10-30), como en Mis operativos. Opcional: lo trae el servidor nuevo. */
    cargo?: string | null;
    esResponsable: boolean;
    /**
     * Ventana EFECTIVA de la persona (2026-09-08): su turno propio si lo tiene, o el del
     * operativo si no. El servidor la resuelve (`fila.horaInicio ?? operativo.horaInicio`).
     * Cuando difieren entre personas, la tabla pinta el horario por persona en vez del
     * único del operativo.
     */
    horaInicio: string;
    horaFin: string;
    /** Aprobación por persona (2026-11-19). Opcionales: un servidor anterior no los manda. */
    asignacionId?: number;
    departamento?: RolDepartamental;
    departamentoNombre?: string;
    aprobacion?: AprobacionPersona;
  }[];
  /** Operativo con personal de varios departamentos (2026-11-19); `null` si es de uno. */
  aprobacionCompartida?: AprobacionCompartida | null;
  /** El estado único de la aprobación (entrega unificada, 2026-11-19): la columna «Aprobación». */
  aprobacionOperativo?: AprobacionOperativo;
  zonales: string[];
  puntoEncuentro: string;
  tipoControl: string;
  instituciones: string[];
  conductor: string | null;
  placa: string | null;
  /** Notas del operativo (bitácora, 2026-09-09): los textos, en orden. La matriz las pinta separadas. */
  observaciones: string[];
  /**
   * Las notas como tarjetas (2026-10-19, plan «notas-jornada-matriz»): las escritas (`NOTA`) y la
   * de compartir unidad (`COMPARTIDA`), de la más reciente a la más antigua. En la Jornada, una
   * COMPARTIDA hacia un formulario que el rol no ve llega sin identificador ni
   * `operativoRelacionadoId` (RN-48). Un servidor anterior no la manda.
   */
  notas?: NotaOperativo[];
  estadoTransporte: EstadoTransporte;
  /**
   * Lo que se lee en la columna Estado (2026-11-18): «Propios medios» u «Otra institución» cuando la
   * DAF no tiene nada que asignar. Opcional: un servidor anterior no lo manda.
   */
  estadoVisible?: EstadoTransporteVisible;
  /**
   * Transporte pedido (2026-10-23). Con OTRA_INSTITUCION el distintivo no dice «Pendiente». Opcional:
   * un servidor anterior no lo manda.
   */
  tipoTransporte?: TipoTransporte;
  esNocturno: boolean;
  alertas: Alerta[];
  /**
   * Pide vehículo DAF y la jornada aún no está aprobada por todas las áreas (2026-12-09): el servidor
   * ya ocultó sus alertas de la DAF. Un servidor anterior no la manda.
   */
  esperaDaf?: boolean;
  /**
   * TRÁMITE POR IDENTIFICADOR (2026-12-10): memorando y motivo del id sin trámite, que se escriben
   * bajo el identificador. Un servidor anterior no lo manda.
   */
  sinTramite?: { memorando: string; motivo: string } | null;
}

/** Una sección de la matriz: un formulario con sus filas o su evidencia. */
export interface SeccionMatriz {
  numero: number;
  codigo: string;
  nombre: string;
  /** Viene del servidor. El frontend lo pinta, no lo define. */
  colorFondo: string;
  colorAcento: string;
  colorNombre: string;
  responsable: string;
  esPatrulla: boolean;
  /**
   * RN-61. Si este formulario admite adicionales. Desde el 2026-08-24.
   *
   * Lo dice el dato: el formulario los admite si tiene un prefijo marcado para ellos, y
   * hoy solo el 2 · PMO con `OCAPMO`. P-05 arma sus filas desde esta matriz, así que es
   * por aquí por donde le llega.
   */
  admiteAdicionales: boolean;
  totalOperativos: number;
  filas: FilaMatriz[];
  /** RN-53 y RN-54. Presente solo si el formulario quedó vacío y su ventana venció. */
  evidencia: {
    leyenda: string;
    responsable: string;
    horaCierre: string | null;
  } | null;
  /**
   * La aprobación del departamento dueño del formulario (2026-11-12): «Aprobado por Pablo Osorio
   * · 09:40». `null` si ese departamento no tiene Aprobador.
   */
  aprobacion?: EstadoDepartamento | null;
  /**
   * La aprobación de CADA departamento que llena el formulario (2026-11-19): en el 4 y el 6 son
   * dos. Opcional: un servidor anterior no la manda.
   */
  aprobaciones?: EstadoDepartamento[];
}

/** Respuesta de `GET /matriz/:fecha`. */
export interface Matriz {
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
    /** Todas las áreas aprobaron su parte (2026-12-09); se lee con `isJornadaAprobada`. */
    jornadaAprobada?: boolean;
    flota: {
      declarados: number;
      requeridos: number;
      hayAdvertencia: boolean;
    } | null;
    /** La aprobación de cada departamento sujeto al flujo: «Cerrar cuadro» avisa las que faltan. */
    aprobaciones?: EstadoDepartamento[];
  };
  secciones: SeccionMatriz[];
}

/** INV-24. Cuatro campos, y ninguno más. */
export interface DatoAislado {
  horario: string;
  funcionario: string;
  conductor: { nombre: string; telefono: string | null } | null;
  placa: string | null;
}

/** Estado único de la orden (A). «Pendiente» es a nivel de operativo (sin órdenes). */
export type EstadoOrden = "VIGENTE" | "BORRADOR" | "REEMPLAZADA";

/**
 * Origen de un dato faltante (D), para agrupar el aviso de borrador por quién lo completa
 * (plantilla por Director, 2026-10-05):
 *  · `persona`: de la ficha del destinatario (hoy, el cargo) — «Datos del funcionario».
 *  · `plantilla`: datos generales de la plantilla del Director que generó la orden (dirección
 *     responsable, número y fecha del memorando, funcionario designado).
 *  · `firmante`: nombre, cargo y dependencia del firmante, también en la plantilla del Director.
 *  · `configuracion`: parámetros institucionales (solo el respaldo de órdenes antiguas).
 * La tabla de control —«elaborado por» y siglas— es de la plantilla desde el 2026-10-08; el origen
 * `cuadro` (datos del DÍA: NUT y «elaborado por») se retiró ese día.
 */
export type OrigenFaltante = "persona" | "plantilla" | "firmante" | "configuracion";

/** Un dato obligatorio sin completar (D15/D16): su token, su etiqueta legible y su origen. */
export interface Faltante {
  token: string;
  etiqueta: string;
  origen: OrigenFaltante;
}

/** Copia del firmante (Director) congelada al emitir (F). */
export interface FirmanteOrden {
  nombre: string;
  cargo: string;
  dependencia: string;
  usuarioId: number;
  fecha: string;
}

/**
 * Los tres FORMATOS de la orden, uno por departamento (2026-10-27). La orden de cada persona sale con
 * el del departamento de SU ÁREA, no del formulario.
 */
export type DepartamentoFormato =
  | "DMIT_INSTRUCTOR"
  | "DMIP_OPERATIVOS"
  | "DMIP_INSPECCIONES";

/** El formato con que se generó una orden: su departamento y su nombre («DMIT · Instrucción»). */
export interface FormatoOrden {
  departamento: DepartamentoFormato;
  nombre: string;
}

/** Una persona que no recibió orden porque el departamento de su área no tiene formato. */
export interface SinFormatoOrden {
  funcionarioId: number;
  funcionario: string;
  area: string;
  /** «No hay formato de orden para <departamento>. Configúrelo en Editar plantilla.» */
  mensaje: string;
}

/** Respuesta de `POST /operativos/:id/ordenes-servicio` (2026-10-27). */
export interface ResultadoEmision {
  ordenes: OrdenServicio[];
  sinFormato: SinFormatoOrden[];
}

/** Una orden, en `GET /operativos/:id/ordenes-servicio`, `/ordenes-servicio/mias` y la emisión. */
/** `GET /ordenes-servicio/firma/estado`: si el Director en sesión puede firmar (2026-11-10). */
export interface EstadoFirma {
  habilitada: boolean;
  /** Por qué no, en palabras; `null` si puede. */
  motivo: string | null;
}

/**
 * Firma en lote (2026-11-11) · `GET /ordenes-servicio/firma/pendientes?fecha=`: una orden de la
 * jornada que el Director en sesión puede firmar ahora.
 */
export interface OrdenPendienteDeFirma {
  ordenId: number;
  codigo: string;
  numeroOrden: string | null;
  funcionario: string;
  operativoId: number;
  operativo: string;
  /** «DMIT · Instrucción»… el formato con que se emitió. */
  formato: string;
  /** Con conductor y vehículo (o sin pedirlos a la DAF). Sin ellos sale «Por asignar». */
  conTransporte: boolean;
  /** «OCPMO-001» (2026-11-23, modal «Firmar órdenes»). */
  operativoCorto: string;
  /** «08H00 a 16H30»: el turno de la persona. */
  horario: string;
  conductor: string | null;
  placa: string | null;
}

export type EstadoItemLote = "EN_COLA" | "FIRMANDO" | "FIRMADA" | "FALLIDA" | "YA_FIRMADA";

export interface ItemLoteFirma {
  ordenId: number;
  codigo: string;
  numeroOrden: string | null;
  funcionario: string;
  operativoId: number;
  operativo: string;
  estado: EstadoItemLote;
  motivo: string | null;
}

/** `GET /ordenes-servicio/firmar-lote/:loteId`: el avance de un lote. */
export interface AvanceLoteFirma {
  loteId: string;
  total: number;
  /** Las que ya terminaron, de cualquier forma: «7 de 12». */
  procesadas: number;
  firmadas: number;
  fallidas: number;
  omitidas: number;
  terminado: boolean;
  items: ItemLoteFirma[];
}

/** ENVÍO POR CORREO (2026-11-12). ¿Se puede enviar desde este servidor? */
export interface EstadoCorreo {
  habilitado: boolean;
  motivo: string | null;
  /** Modo simulado: no sale ningún correo real. */
  simulado: boolean;
}

export type TipoCorreo = "INSTITUCIONAL" | "PERSONAL";

export interface CorreoDelFuncionario {
  direccion: string;
  tipo: TipoCorreo;
}

export type EstadoEnvioCorreo = "ENVIADO" | "PARCIAL" | "RECHAZADO" | "FALLIDO";

export interface UltimoEnvioCorreo {
  estado: EstadoEnvioCorreo;
  destinatarios: string[];
  aceptados: string[];
  rechazados: string[];
  motivo: string | null;
  simulado: boolean;
  enviadoEn: string;
}

/** Una orden firmada de la jornada, con los correos de la ficha de su funcionario. */
export interface OrdenFirmadaParaCorreo {
  ordenId: number;
  codigo: string;
  numeroOrden: string | null;
  funcionario: string;
  operativoId: number;
  operativo: string;
  correos: CorreoDelFuncionario[];
  ultimoEnvio: UltimoEnvioCorreo | null;
}

export interface EnvioDeOrden {
  ordenId: number;
  correos: string[];
}

export type EstadoResultadoEnvio = EstadoEnvioCorreo | "NO_ENVIADA";

export interface ResultadoEnvioOrden {
  ordenId: number;
  codigo: string | null;
  funcionario: string | null;
  estado: EstadoResultadoEnvio;
  aceptados: string[];
  rechazados: string[];
  motivo: string | null;
}

export interface ResultadoEnvioCorreo {
  enviadas: number;
  fallidas: number;
  simulado: boolean;
  resultados: ResultadoEnvioOrden[];
}

export interface OrdenServicio {
  codigo: string;
  emitidaEn: string;
  vigente: boolean;
  /** Estado único derivado (A): la MISMA fuente para tabla, panel, tarjeta y visor. */
  estado: EstadoOrden;
  /** Versión v1, v2… (nº de emisión). */
  version: number;
  /** Número oficial AMC-OS-<8>-<año> una vez Vigente, o `null` mientras es Borrador (G). */
  numeroOrden: string | null;
  fechaJornada: string;
  datoAislado: DatoAislado;
  /**
   * Datos OBLIGATORIOS del memorando aún sin completar (D15/D16), cada uno con su ORIGEN
   * ('persona' | 'configuracion' | 'firmante' | 'plantilla') para agrupar el aviso de borrador. Si hay alguno, la
   * orden está en BORRADOR y el documento sale con huecos resaltados. Vacío = completa. `numeroOrden`
   * NO cuenta como faltante.
   */
  faltantes: Faltante[];
  /** Copia del firmante (Director) congelada al emitir, o `null` si aún no se guardó. */
  firmante: FirmanteOrden | null;
  /** Director que generó la orden (plantilla por Director, 2026-10-05). */
  directorId: number | null;
  /** Nombre del Director que la generó, para «Generada por …». */
  directorNombre: string | null;
  /** `true` si la generó el Director en sesión: solo entonces se puede editar o reemitir. */
  esPropia: boolean;
  /** Versión de la plantilla con la que se resuelve ESTA orden. */
  plantillaVersion: number | null;
  /** El formato con que se generó; `null` en una orden de antes de los formatos (2026-10-27). */
  formato: FormatoOrden | null;
  /**
   * La firma electrónica del Director (2026-11-10): el titular del certificado y cuándo se firmó.
   * `null` = sin firmar. Editar la orden borra la firma.
   */
  firma: { certificado: string; firmadaEn: string } | null;
}

/** Un operativo de la persona, como se lista en el apartado cuarto del memorando. */
export interface OperativoDeMemorando {
  identificador: string;
  horario: string;
  zonal: string;
}

/** Cómo se pinta el contenido de un apartado de la plantilla. */
export type TipoApartado = "texto" | "lista" | "campos" | "operativos";

/** Las columnas que puede imprimir el Apartado Cuarto, en su orden fijo (2026-11-11). */
export type ColumnaApartado4 =
  | "ids"
  | "fecha"
  | "zonal"
  | "control"
  | "punto"
  | "funcionario"
  | "telefono"
  | "conductor"
  | "placa"
  | "institucion";

/**
 * El ARMADO de la orden por versión de plantilla (2026-11-11): encabezado PARA/ASUNTO, tabla de
 * control, columnas del Apartado Cuarto e IDS de la tabla inferior.
 */
export interface ConfiguracionPlantilla {
  mostrarEncabezado: boolean;
  mostrarTablaControl: boolean;
  columnasApartado4: ColumnaApartado4[];
  idsTablaInferior: boolean;
}

/** Cómo se ve la vista previa del editor: marcadores grises o datos ficticios de ejemplo. */
export type ModoVistaPrevia = "marcadores" | "ejemplo";

/** Un apartado de la plantilla de la orden de servicio. */
export interface Apartado {
  id: string;
  titulo: string;
  /**
   * Etiqueta de la columna izquierda de la tabla de 2 columnas (2026-10-01). Separada del título
   * (que es el encabezado del apartado), que antes se mezclaba en un solo campo y salía truncado.
   * Opcional: una plantilla sin `etiqueta` deriva la etiqueta del título, como antes.
   */
  etiqueta?: string;
  tipo: TipoApartado;
  contenido: string;
}

/**
 * Datos generales de la plantilla de la Dirección (2026-10-02). Son del DIRECTOR y los comparten
 * TODAS las órdenes que se emitan con esa plantilla: la dirección/unidad responsable, el memorando
 * de designación (número y fecha), el funcionario designado y el FIRMANTE del documento —nombre con
 * título, su cargo y su dependencia—. Alimentan los tokens {{direccionResponsable}},
 * {{numeroMemorando}}, {{fechaMemorando}}, {{designado}} y {{firmante}} (origen 'plantilla'), y el
 * bloque «Atentamente». `fechaMemorando` viaja como texto `AAAA-MM-DD` (o `""`), nunca como `Date`
 * (regla 12).
 */
export interface DatosGeneralesPlantilla {
  direccionResponsable: string;
  numeroMemorando: string;
  fechaMemorando: string;
  designado: string;
  firmante: string;
  firmanteCargo: string;
  firmanteDependencia: string;
  /**
   * TABLA DE CONTROL del final de cada orden (2026-10-08): «<accion>: <elaboradoPor>» y las siglas de
   * la unidad (mayúsculas, máx. 20). La fecha la pone el servidor (la de emisión).
   */
  accion: string;
  elaboradoPor: string;
  siglasUnidad: string;
}

/**
 * Sugerencia del firmante a partir del Director EN SESIÓN (su ficha): nombre, cargo y la dependencia de
 * su dirección. Solo sirve para PRELLENAR los campos del firmante que vengan vacíos (2026-10-05).
 */
export interface SugerenciaFirmante {
  nombre: string;
  cargo: string;
  dependencia: string;
}

/**
 * Un FORMATO de la orden (2026-10-27), como viaja por `/plantillas-orden` y
 * `/plantilla-orden/:departamento`: apartados + datos generales de ESE departamento.
 */
export interface Plantilla {
  departamento: DepartamentoFormato;
  /** «DMIT · Instrucción»: el nombre del formato. */
  nombre: string;
  /** `false` = aún no se ha guardado: no se emite con él hasta guardarlo. */
  configurado: boolean;
  apartados: Apartado[];
  datosGenerales: DatosGeneralesPlantilla;
  /** Solo en el GET de un formato; `null` si la sesión no tiene ficha de personal asociada. */
  sugerenciaFirmante?: SugerenciaFirmante | null;
  /** Versión del formato: sube en cada «Guardar plantilla». 0 = sin configurar. */
  version: number;
  /** Armado del documento de la versión vigente (2026-11-11). */
  configuracion?: ConfiguracionPlantilla;
}

/** Los datos base del memorando que el editor precarga (`GET …/memorando/datos`). */
export interface DatosMemorando {
  numeroMemorando: string;
  ciudadFecha: string;
  para: { nombre: string; cargo: string; dependencia: string };
  numeroOrden: string;
  fechaEmision: string;
  direccionResponsable: string;
  operativos: OperativoDeMemorando[];
  firmante: { nombre: string; cargo: string; dependencia: string };
  /** Tabla de control (2026-10-08): de la plantilla del Director que generó la orden. */
  accion: string;
  elaboradoPor: string;
  siglasUnidad: string;
  apartados: Apartado[];
}

/** Lo que el editor por-orden envía (`POST …/memorando`). Solo huecos; los textos van en la plantilla. */
export interface EditablesMemorando {
  numeroMemorando?: string;
  numeroOrden?: string;
  paraDependencia?: string;
  direccionResponsable?: string;
  firmanteNombre?: string;
  firmanteCargo?: string;
  firmanteDependencia?: string;
}

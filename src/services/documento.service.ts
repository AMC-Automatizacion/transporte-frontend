/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Documentos
 * Archivo: documento.service.ts
 * Responsabilidad: Consumir la matriz consolidada y las órdenes de servicio.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * LOS PDF SE PIDEN COMO `blob`. `httpClient` responde JSON por defecto; sin
 * `responseType` el binario llegaría convertido a texto y el archivo quedaría corrupto.
 *
 * SIN AUTOSERVICIO DEL FUNCIONARIO desde el 2026-09-10: al retirarse el rol FUNCIONARIO se
 * eliminó P-06 «Mis órdenes» y con ella `consultarMias` y `descargarOrden`. Las órdenes se
 * siguen emitiendo desde la Dirección (P-05).
 *
 * LA VISTA DEL PDF VUELVE, PERO PARA LA DIRECCIÓN (2026-09-15). Desde P-05 se puede ver el
 * PDF de una orden en formato **memorando** (`verOrdenMemorando`): enumera los operativos
 * de esa persona en su jornada, sigue siendo solo de ELLA (RN-51). No es autoservicio del
 * funcionario: la genera y la revisa quien emite.
 */

import httpClient from "../api/httpClient";
import type {
  Apartado,
  AvanceLoteFirma,
  ConfiguracionPlantilla,
  DatosGeneralesPlantilla,
  DatosMemorando,
  DepartamentoFormato,
  EditablesMemorando,
  EnvioDeOrden,
  EstadoCorreo,
  EstadoFirma,
  Matriz,
  ModoVistaPrevia,
  OrdenFirmadaParaCorreo,
  OrdenPendienteDeFirma,
  ResultadoEnvioCorreo,
  OrdenServicio,
  Plantilla,
  ResultadoEmision,
  ResultadoFirma,
} from "../interfaces/Documento";

/** `GET /matriz/:fecha`. Solo la Dirección (RN-48). */
const consultarMatriz = async (fecha: string): Promise<Matriz> => {
  const { data } = await httpClient.get<Matriz>(`/matriz/${fecha}`);
  return data;
};

/**
 * `GET /matriz/:fecha/exportar`. En `pdf`, el documento formal para archivar y firmar; en `xlsx`
 * (2026-11-12), el libro Resumen · Matriz · Datos. `formulario` (código) limita el Excel al filtro
 * de la pantalla; vacío, van todos. El PDF no se filtra.
 */
const exportarMatriz = async (
  fecha: string,
  formato: "pdf" | "xlsx" = "pdf",
  formulario = "",
): Promise<Blob> => {
  const { data } = await httpClient.get<Blob>(`/matriz/${fecha}/exportar`, {
    params: formato === "xlsx" && formulario ? { formato, formulario } : { formato },
    responseType: "blob",
  });
  return data;
};

/**
 * `POST /operativos/:id/ordenes-servicio`. Una orden por funcionario asignado, con el formato de su
 * área; quien no tiene formato llega en `sinFormato` (2026-10-27).
 */
const emitirOrdenes = async (
  operativoId: number,
): Promise<ResultadoEmision> => {
  const { data } = await httpClient.post<ResultadoEmision>(
    `/operativos/${operativoId}/ordenes-servicio`,
  );
  return data;
};

/** `GET /operativos/:id/ordenes-servicio`. Lo ya emitido, para P-05. */
const consultarOrdenesDeOperativo = async (
  operativoId: number,
): Promise<OrdenServicio[]> => {
  const { data } = await httpClient.get<OrdenServicio[]>(
    `/operativos/${operativoId}/ordenes-servicio`,
  );
  return data;
};

/**
 * `GET /ordenes-servicio/:codigo/memorando`. El PDF de la orden en formato memorando, para
 * que la Dirección lo vea desde P-05. Solo DIRECTOR (lo hace cumplir el servidor).
 */
const verOrdenMemorando = async (codigo: string): Promise<Blob> => {
  const { data } = await httpClient.get<Blob>(
    `/ordenes-servicio/${codigo}/memorando`,
    { responseType: "blob" },
  );
  return data;
};

/** `GET …/memorando/datos`. Lo que el editor precarga (sistema + valores por omisión). */
const obtenerDatosMemorando = async (
  codigo: string,
): Promise<DatosMemorando> => {
  const { data } = await httpClient.get<DatosMemorando>(
    `/ordenes-servicio/${codigo}/memorando/datos`,
  );
  return data;
};

/** `POST …/memorando`. El PDF con lo que la Dirección completó en el editor. */
const generarMemorandoEditado = async (
  codigo: string,
  editables: EditablesMemorando,
): Promise<Blob> => {
  const { data } = await httpClient.post<Blob>(
    `/ordenes-servicio/${codigo}/memorando`,
    editables,
    { responseType: "blob" },
  );
  return data;
};

/** `GET /plantillas-orden`. Los tres formatos, en el orden en que se muestran. Solo Dirección. */
const listarPlantillas = async (): Promise<Plantilla[]> => {
  const { data } = await httpClient.get<Plantilla[]>("/plantillas-orden");
  return data;
};

/** `GET /plantilla-orden/:departamento`. Un formato, con la sugerencia del firmante. */
const obtenerPlantilla = async (
  departamento: DepartamentoFormato,
): Promise<Plantilla> => {
  const { data } = await httpClient.get<Plantilla>(
    `/plantilla-orden/${departamento}`,
  );
  return data;
};

/**
 * `PUT /plantilla-orden/:departamento`. Guarda ESE formato (apartados + datos generales); se aplica a
 * las órdenes de ese departamento que se emitan después y a sus borradores. Los otros no cambian.
 */
const guardarPlantilla = async (
  departamento: DepartamentoFormato,
  apartados: Apartado[],
  datosGenerales: DatosGeneralesPlantilla,
  /** El armado del documento (2026-11-11). Sin él, el servidor conserva el de la versión actual. */
  configuracion?: ConfiguracionPlantilla,
): Promise<Plantilla> => {
  const { data } = await httpClient.put<Plantilla>(
    `/plantilla-orden/${departamento}`,
    { apartados, datosGenerales, ...(configuracion ? { configuracion } : {}) },
  );
  return data;
};

/**
 * `POST /plantilla-orden/:departamento/previsualizar`. El PDF del formato EN EDICIÓN (aún sin
 * guardar), con los datos generales en edición y datos de muestra, para la vista previa real del
 * editor. Solo Dirección.
 */
const previsualizarPlantilla = async (
  departamento: DepartamentoFormato,
  apartados: Apartado[],
  datosGenerales: DatosGeneralesPlantilla,
  /** Cancela la petición si llega una más nueva (el editor aborta la anterior). */
  signal?: AbortSignal,
  /** El armado EN EDICIÓN y el modo de la vista previa (2026-11-11). */
  opciones: { configuracion?: ConfiguracionPlantilla; modo?: ModoVistaPrevia } = {},
): Promise<Blob> => {
  const { data } = await httpClient.post<Blob>(
    `/plantilla-orden/${departamento}/previsualizar`,
    // La plantilla EN BORRADOR (sin guardar). Marcadores: los datos de la orden como marcadores
    // grises; Ejemplo: valores ficticios. Nunca de una persona real.
    {
      apartados,
      datosGenerales,
      ...(opciones.configuracion ? { configuracion: opciones.configuracion } : {}),
      ...(opciones.modo ? { modo: opciones.modo } : {}),
    },
    { responseType: "blob", signal },
  );
  return data;
};

/** `GET /ordenes-servicio/firma/estado`. ¿El Director en sesión tiene firma activa en Auth? */
const estadoFirma = async (): Promise<EstadoFirma> => {
  const { data } = await httpClient.get<EstadoFirma>("/ordenes-servicio/firma/estado");
  return data;
};

/**
 * `POST /ordenes-servicio/firmar`. Firma un lote con la firma del Director. La clave viaja una vez
 * en el cuerpo (`contrasena`) y no se guarda en ningún lado de este cliente.
 */
const firmarOrdenes = async (
  codigos: readonly string[],
  contrasena: string,
): Promise<ResultadoFirma> => {
  const { data } = await httpClient.post<ResultadoFirma>(
    "/ordenes-servicio/firmar",
    { codigos, contrasena },
    // Firmar varias hojas en Auth tarda más que una consulta.
    { timeout: 120_000 },
  );
  return data;
};

/** `GET /ordenes-servicio/firma/pendientes`. Las órdenes de la jornada que puede firmar ahora. */
const pendientesDeFirma = async (fecha: string): Promise<OrdenPendienteDeFirma[]> => {
  const { data } = await httpClient.get<OrdenPendienteDeFirma[]>(
    "/ordenes-servicio/firma/pendientes",
    { params: { fecha } },
  );
  return data;
};

/**
 * `POST /ordenes-servicio/firmar-lote` (202). Firma en segundo plano; el avance se pide aparte. La
 * clave viaja una vez en el cuerpo (`contrasena`) y no se guarda en ningún lado de este cliente.
 */
const firmarLote = async (
  ordenes: readonly number[],
  contrasena: string,
): Promise<{ loteId: string; total: number }> => {
  const { data } = await httpClient.post<{ loteId: string; total: number }>(
    "/ordenes-servicio/firmar-lote",
    { ordenes, contrasena },
  );
  return data;
};

/** `GET /ordenes-servicio/firmar-lote/:loteId`. El avance del lote, orden por orden. */
const avanceLoteFirma = async (loteId: string): Promise<AvanceLoteFirma> => {
  const { data } = await httpClient.get<AvanceLoteFirma>(
    `/ordenes-servicio/firmar-lote/${encodeURIComponent(loteId)}`,
  );
  return data;
};

/** `GET /ordenes-servicio/correo/estado` (2026-11-12): ¿se pueden enviar órdenes por correo? */
const estadoCorreo = async (): Promise<EstadoCorreo> => {
  const { data } = await httpClient.get<EstadoCorreo>("/ordenes-servicio/correo/estado");
  return data;
};

/** `GET /ordenes-servicio/correo/firmadas?fecha=`: las firmadas de la jornada con sus correos. */
const firmadasParaCorreo = async (fecha: string): Promise<OrdenFirmadaParaCorreo[]> => {
  const { data } = await httpClient.get<OrdenFirmadaParaCorreo[]>(
    "/ordenes-servicio/correo/firmadas",
    { params: { fecha } },
  );
  return data;
};

/**
 * `POST /ordenes-servicio/correo/enviar`: hasta 20 órdenes por pedido, cada una con los correos
 * elegidos (solo de la ficha del funcionario: el servidor rechaza los demás).
 */
const enviarPorCorreo = async (envios: EnvioDeOrden[]): Promise<ResultadoEnvioCorreo> => {
  const { data } = await httpClient.post<ResultadoEnvioCorreo>(
    "/ordenes-servicio/correo/enviar",
    { envios },
  );
  return data;
};

export const DocumentoService = {
  estadoCorreo,
  firmadasParaCorreo,
  enviarPorCorreo,
  estadoFirma,
  firmarOrdenes,
  pendientesDeFirma,
  firmarLote,
  avanceLoteFirma,
  consultarMatriz,
  exportarMatriz,
  emitirOrdenes,
  consultarOrdenesDeOperativo,
  verOrdenMemorando,
  obtenerDatosMemorando,
  generarMemorandoEditado,
  listarPlantillas,
  obtenerPlantilla,
  guardarPlantilla,
  previsualizarPlantilla,
};

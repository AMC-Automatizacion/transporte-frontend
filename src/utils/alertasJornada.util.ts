/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: alertasJornada.util.ts
 * Responsabilidad: Las reglas puras de la Jornada del Día: la lista ÚNICA de alertas del panel
 *   «Estado de la jornada» (con su gravedad, sin duplicados) y los filtros de la tabla (alerta, sin
 *   conductor, con observaciones y el buscador).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * PANEL «ESTADO DE LA JORNADA» (2026-12-08, plan `transporte-backend/docs/PLAN-jornada-estado-alertas.md`).
 * Antes cada franja de la página calculaba lo suyo y la misma alerta salía dos veces («Operativos sin
 * personal» como ALV-01 y como `aprobacion.sinPersonal`). Ahora todo pasa por `listaDeAlertas`: una
 * línea por tipo, cada operativo una vez. NO SE INVENTAN ALERTAS: se juntan las que el servidor ya
 * manda (`fila.alertas`, `aprobacion.sinPersonal`, `aprobacion.aporteFaltante`) y lo que la página
 * ya sabía (formularios vacíos, aportes sin personal, personal pendiente, departamentos sin aprobador).
 *
 * LA DAF ESPERA LA JORNADA APROBADA (2026-12-09, plan `transporte-backend/docs/PLAN-daf-tras-aprobacion.md`).
 * La DAF asigna vehículo y conductor cuando todas las áreas aprobaron su parte. Antes, su falta no es
 * pendiente de nadie: sin `jornadaAprobada` no hay líneas de la DAF, la celda Transporte dice «Vehículo
 * DAF · Se asigna cuando se apruebe la jornada» y el filtro «Sin conductor» no la incluye. El servidor
 * ya oculta esas alertas; aquí se repite la regla por si responde uno anterior.
 */

import type { AporteFaltante, SinPersonal } from "../interfaces/Aprobacion.ts";
import { LINEA_VEHICULO_DAF, TEXTO_VEHICULO_DAF } from "./jornadaAprobada.util.ts";
import type { FilaJornada, SeccionJornada } from "../interfaces/Jornada.ts";
import type { AreaPersonal } from "../interfaces/Formulario.ts";
import { NOMBRE_AREA } from "./personal.util.ts";
import { normalizar } from "./texto.util.ts";

/**
 * Cuánto pesa una alerta.
 *  - `bloquea`: el servidor rechazaría aprobar (409). Hoy, operativos sin personal con personal mínimo.
 *  - `depende_de_otros`: la resuelve otro departamento (la DAF, el que aporta, el que no cargó).
 *  - `info`: se informa; nadie la reclama.
 */
export type GravedadAlerta = "bloquea" | "depende_de_otros" | "info";

/** El orden de los grupos del panel. */
export const GRAVEDADES: readonly GravedadAlerta[] = ["bloquea", "depende_de_otros", "info"];

/** Un renglón del panel «Estado de la jornada». */
export type AlertaJornada = {
  /** Único en la lista: es el tipo (la deduplicación es por tipo). */
  id: string;
  tipo: string;
  gravedad: GravedadAlerta;
  /** «Operativos sin personal». */
  mensaje: string;
  /** La línea gris de debajo: qué significa o qué hacer. */
  detalle: string;
  /** Lo que se ve en el recuadro: operativos, formularios o departamentos. */
  contador: number;
  /** Identificadores de los operativos afectados (sin repetir). «Ver» los filtra. */
  operativos: string[];
  /** «ver» filtra la tabla; «asignar» lleva a Cuentas del cuadro; `null`, ninguna. */
  accion: "ver" | "asignar" | null;
  /** La observación del Aprobador repite esta alerta: se marca y no sale aparte. */
  observada: boolean;
};

/** Una sección vista por su número y nombre: «2. Operativos de control limpiaparabrisas». */
type SeccionNombrada = Pick<SeccionJornada, "numero" | "nombre">;

/** Todo lo que la página sabe y la lista necesita. */
export type EntradaAlertas = {
  secciones: readonly SeccionJornada[];
  /** `aprobacion.sinPersonal` (sin él, ALV-01 no bloquea: D1). `null` con la jornada aprobada. */
  sinPersonal: SinPersonal | null;
  /** `aprobacion.aporteFaltante`. `null` con la jornada aprobada. */
  aporteFaltante: AporteFaltante | null;
  propiosVacios: readonly SeccionNombrada[];
  aportesVacios: readonly SeccionNombrada[];
  /** Formularios que se leen y no se cargaron (la Dirección, RN-53). */
  leidosSinCarga: readonly SeccionNombrada[];
  /** Nombres de los departamentos sin aprobador. */
  sinAprobador: readonly string[];
  /** Con `usuarios:administrar`, «sin aprobador» ofrece «Asignar». */
  puedeAsignar: boolean;
  /** El Aprobador con la jornada en revisión: los textos le dicen que devuelva. */
  aprobadorEnRevision: boolean;
  /** La observación general (o el motivo de reapertura) que se muestra como cita. */
  observacion: string | null;
  /**
   * Los tipos de alerta que el Aprobador incluyó al devolver (`general.alertas`, 2026-12-09). Con
   * alguno, mandan ellos: cada alerta incluida lleva «observado por el aprobador». Sin ninguno (una
   * devolución anterior), se adivina por el texto con `alertaObservada`.
   */
  tiposObservados?: readonly string[];
  /**
   * ¿Todas las áreas aprobaron su parte? (`isJornadaAprobada`, 2026-12-09). Sin ella, las alertas de
   * la DAF no son de nadie y no se listan. Sin dato, sí.
   */
  jornadaAprobada?: boolean;
};

/** «OCPMO-001-02-DIC-2026» → «OCPMO-001»: la fecha ya la dice la franja. */
export const identificadorCorto = (identificador: string): string =>
  identificador.replace(/-\d{2}-[A-Z]{3}-\d{4}$/, "");

/** «2. OPERATIVOS DE CONTROL…» de cada sección, separados por « · ». */
const nombresDeSecciones = (secciones: readonly SeccionNombrada[]): string =>
  secciones.map((seccion) => `${seccion.numero}. ${seccion.nombre}`).join(" · ");

/** Agrega sin repetir y conserva el orden de llegada. */
const unir = (...listas: readonly (readonly string[])[]): string[] => [...new Set(listas.flat())];

/** Los identificadores de las filas cuyas alertas tienen alguno de esos códigos. */
const filasConCodigo = (secciones: readonly SeccionJornada[], codigos: readonly string[]): string[] =>
  unir(
    secciones.flatMap((seccion) =>
      seccion.filas
        .filter((fila) => fila.alertas.some((alerta) => codigos.includes(alerta.codigo)))
        .map((fila) => fila.identificador),
    ),
  );

/** El primer mensaje del servidor para un código (se muestra tal cual, regla 7). */
const mensajeDe = (secciones: readonly SeccionJornada[], codigo: string): string | null => {
  for (const seccion of secciones) {
    for (const fila of seccion.filas) {
      const alerta = fila.alertas.find((una) => una.codigo === codigo);
      if (alerta) return alerta.mensaje;
    }
  }
  return null;
};

/** Los identificadores de la jornada que aparecen escritos en un texto del servidor. */
const identificadoresEnTexto = (secciones: readonly SeccionJornada[], texto: string): string[] =>
  unir(
    secciones.flatMap((seccion) =>
      seccion.filas.map((fila) => fila.identificador).filter((identificador) => texto.includes(identificador)),
    ),
  );

/** Los códigos ALV que ya tienen su propia línea; los demás caen en «otros», uno por código. */
const CODIGOS_CON_LINEA = ["ALV-01", "ALV-02", "ALV-03", "ALV-04", "ALV-06", "ALV-07"];

/**
 * LA LISTA ÚNICA. Una línea por tipo; cada operativo cuenta una vez dentro de su tipo. Sale en el
 * orden de los grupos (bloquea, dependen de otros, informativo) y, dentro, en el que se declara aquí.
 */
export const listaDeAlertas = (entrada: EntradaAlertas): AlertaJornada[] => {
  const { secciones } = entrada;
  const lista: Omit<AlertaJornada, "id" | "observada">[] = [];

  // OPERATIVOS SIN PERSONAL: ALV-01 y `sinPersonal` son lo mismo. Bloquea solo si el servidor lo
  // exige para aprobar (D1); si no, es un aviso.
  const sinPersonal = unir(filasConCodigo(secciones, ["ALV-01"]), entrada.sinPersonal?.operativos ?? []);
  const bloqueaSinPersonal = (entrada.sinPersonal?.operativos.length ?? 0) > 0;
  if (sinPersonal.length > 0) {
    lista.push({
      tipo: "sin-personal",
      gravedad: bloqueaSinPersonal ? "bloquea" : "info",
      mensaje: "Operativos sin personal",
      detalle: !bloqueaSinPersonal
        ? "Cada fila lo indica en la columna Personal."
        : entrada.aprobadorEnRevision
          ? "No se puede aprobar: devuelva la jornada con esta observación para que se asigne."
          : "Asígnelo antes de enviar: sin personal no se puede enviar la jornada.",
      contador: sinPersonal.length,
      operativos: sinPersonal,
      accion: "ver",
    });
  }

  // LA DAF SIN CONDUCTOR: ALV-02, ALV-03 (la placa va con el conductor) y ALV-04 (nocturno). Solo
  // con la jornada aprobada por todas las áreas: antes la DAF no tiene nada que asignar.
  const conDaf = entrada.jornadaAprobada !== false;
  const sinConductor = conDaf ? filasConCodigo(secciones, ["ALV-02", "ALV-03", "ALV-04"]) : [];
  if (sinConductor.length > 0) {
    const nocturnos = filasConCodigo(secciones, ["ALV-04"]).length;
    lista.push({
      tipo: "daf-sin-conductor",
      gravedad: "depende_de_otros",
      mensaje: "La DAF no ha asignado conductor",
      detalle:
        nocturnos > 0
          ? `La placa se completa junto con el conductor. ${nocturnos} con condicionante nocturno.`
          : "La placa del vehículo se completa junto con el conductor.",
      contador: sinConductor.length,
      operativos: sinConductor,
      accion: "ver",
    });
  }

  // ALV-07: el registro cambió el tipo con la asignación hecha; la DAF debe reasignar.
  const liberados = conDaf ? filasConCodigo(secciones, ["ALV-07"]) : [];
  if (liberados.length > 0) {
    lista.push({
      tipo: "transporte-liberado",
      gravedad: "depende_de_otros",
      mensaje: "Transporte liberado: la DAF debe reasignarlo",
      detalle: mensajeDe(secciones, "ALV-07") ?? "",
      contador: liberados.length,
      operativos: liberados,
      accion: "ver",
    });
  }

  // FALTA EL APORTE DE OTRO DEPARTAMENTO. El servidor no manda ids: se leen de su texto.
  if (entrada.aporteFaltante) {
    const operativos = identificadoresEnTexto(secciones, entrada.aporteFaltante.texto);
    lista.push({
      tipo: "aporte-faltante",
      gravedad: "depende_de_otros",
      mensaje: "Falta el aporte de otro departamento",
      detalle: entrada.aprobadorEnRevision
        ? `${entrada.aporteFaltante.texto} No se puede aprobar: devuelva la jornada con esta observación para que se complete.`
        : entrada.aporteFaltante.texto,
      contador: Math.max(entrada.aporteFaltante.operativos, operativos.length),
      operativos,
      accion: operativos.length > 0 ? "ver" : null,
    });
  }

  if (entrada.leidosSinCarga.length > 0) {
    const n = entrada.leidosSinCarga.length;
    lista.push({
      tipo: "no-ingresados",
      gravedad: "depende_de_otros",
      mensaje: n === 1 ? "Formulario no ingresado" : "Formularios no ingresados",
      detalle: `${nombresDeSecciones(entrada.leidosSinCarga)}. Cada uno deja constancia en su sección, con el departamento responsable y la hora de cierre de su ventana.`,
      contador: n,
      operativos: [],
      accion: null,
    });
  }

  // PERSONAL QUE A SU DEPARTAMENTO LE TOCA ASIGNAR. Lo ya contado como «sin personal» no se repite.
  const pendientes = secciones.flatMap((seccion) =>
    seccion.filas.filter((fila) => fila.areasPendientesDelRol.length > 0 && !sinPersonal.includes(fila.identificador)),
  );
  if (pendientes.length > 0) {
    const areas: AreaPersonal[] = [...new Set(pendientes.flatMap((fila) => fila.areasPendientesDelRol))];
    const operativos = unir(pendientes.map((fila) => fila.identificador));
    lista.push({
      tipo: "personal-pendiente",
      gravedad: "info",
      mensaje: "Operativos esperan personal de su departamento",
      detalle: `${areas.map((area) => NOMBRE_AREA[area]).join(", ")}. Cada fila lo indica en la columna Acciones.`,
      // Se cuenta por registro (la patrulla es un operativo), como el aviso de siempre.
      contador: new Set(pendientes.map((fila) => fila.grupoRegistro)).size,
      operativos,
      accion: "ver",
    });
  }

  if (entrada.propiosVacios.length > 0) {
    const n = entrada.propiosVacios.length;
    lista.push({
      tipo: "propios-vacios",
      gravedad: "info",
      mensaje: n === 1 ? "Formulario propio sin operativos" : "Formularios propios sin operativos",
      detalle: `${nombresDeSecciones(entrada.propiosVacios)}.`,
      contador: n,
      operativos: [],
      accion: null,
    });
  }

  if (entrada.aportesVacios.length > 0) {
    const n = entrada.aportesVacios.length;
    lista.push({
      tipo: "aportes-vacios",
      gravedad: "info",
      mensaje: n === 1 ? "Aporte sin personal (no obligatorio)" : "Aportes sin personal (no obligatorios)",
      detalle: `${nombresDeSecciones(entrada.aportesVacios)}: aportar personal a un formulario de otro departamento no se reclama.`,
      contador: n,
      operativos: [],
      accion: null,
    });
  }

  const libres = filasConCodigo(secciones, ["ALV-06"]);
  if (libres.length > 0) {
    lista.push({
      tipo: "fuera-de-catalogo",
      gravedad: "info",
      mensaje: "Punto o tipo de control fuera del catálogo",
      detalle: "Se capturó como adicional. Cada fila lo dice en su texto emergente.",
      contador: libres.length,
      operativos: libres,
      accion: "ver",
    });
  }

  // Un código que el servidor mande y esta pantalla no conozca: informativo, con su mensaje tal cual.
  const otros = new Set(
    secciones.flatMap((seccion) => seccion.filas.flatMap((fila) => fila.alertas.map((alerta) => alerta.codigo))),
  );
  for (const codigo of [...otros].filter((uno) => !CODIGOS_CON_LINEA.includes(uno)).sort()) {
    const operativos = filasConCodigo(secciones, [codigo]);
    lista.push({
      tipo: `codigo-${codigo}`,
      gravedad: "info",
      mensaje: mensajeDe(secciones, codigo) ?? codigo,
      detalle: codigo,
      contador: operativos.length,
      operativos,
      accion: "ver",
    });
  }

  if (entrada.sinAprobador.length > 0) {
    const n = entrada.sinAprobador.length;
    lista.push({
      tipo: "sin-aprobador",
      gravedad: "info",
      mensaje: n === 1 ? "1 departamento sin aprobador" : `${n} departamentos sin aprobador`,
      detalle: `${entrada.sinAprobador.join(", ")}: sus operativos no pasan por aprobación.`,
      contador: n,
      operativos: [],
      accion: entrada.puedeAsignar ? "asignar" : null,
    });
  }

  const incluidas = entrada.tiposObservados ?? [];
  const relacionada = incluidas.length > 0 ? null : alertaObservada(entrada);
  const observada = (tipo: string): boolean => (incluidas.length > 0 ? incluidas.includes(tipo) : tipo === relacionada);
  return GRAVEDADES.flatMap((gravedad) =>
    lista
      .filter((alerta) => alerta.gravedad === gravedad)
      .map((alerta) => ({
        ...alerta,
        id: alerta.tipo,
        observada: observada(alerta.tipo),
      })),
  );
};

/**
 * ¿A qué alerta se refiere la observación del Aprobador? Al devolver, el modal abre con el texto de
 * `aporteFaltante` o de `sinPersonal`: si la observación lo contiene (o él a ella), es esa. Si se
 * reescribió, cuenta que nombre todos los operativos del `sinPersonal`. `null`: ninguna.
 */
export const alertaObservada = (
  entrada: Pick<EntradaAlertas, "observacion" | "aporteFaltante" | "sinPersonal">,
): "aporte-faltante" | "sin-personal" | null => {
  const observacion = normalizar(entrada.observacion?.trim() ?? "");
  if (!observacion) return null;
  const coincide = (texto: string | undefined): boolean => {
    const fuente = normalizar(texto?.trim() ?? "");
    return fuente !== "" && (fuente.includes(observacion) || observacion.includes(fuente));
  };
  if (coincide(entrada.aporteFaltante?.texto)) return "aporte-faltante";
  if (coincide(entrada.sinPersonal?.texto)) return "sin-personal";
  const ids = entrada.sinPersonal?.operativos ?? [];
  if (ids.length > 0 && ids.every((id) => observacion.includes(normalizar(id)))) return "sin-personal";
  return null;
};

/** Las alertas de un grupo. */
export const alertasDe = (lista: readonly AlertaJornada[], gravedad: GravedadAlerta): AlertaJornada[] =>
  lista.filter((alerta) => alerta.gravedad === gravedad);

/** El número del chip del encabezado: las LÍNEAS que bloquean o dependen de otros (D3). */
export const pendientesDelChip = (lista: readonly AlertaJornada[]): number =>
  lista.filter((alerta) => alerta.gravedad !== "info").length;

/** El segmentado de la tabla. */
export type FiltroEstadoFila = "todos" | "sinConductor" | "conObservaciones";

/** Tipos de transporte que no piden vehículo a la DAF. */
const SIN_VEHICULO_DAF = ["PROPIOS_MEDIOS", "OTRA_INSTITUCION"];

/** Si la fila pide vehículo a la DAF (por su tipo y su estado). */
export const pideVehiculoDaf = (fila: Pick<FilaJornada, "tipoTransporte" | "estadoTransporte" | "estadoVisible">): boolean =>
  !SIN_VEHICULO_DAF.includes(fila.tipoTransporte ?? "") &&
  fila.estadoTransporte !== "PROPIOS_MEDIOS" &&
  fila.estadoVisible !== "PROPIOS_MEDIOS" &&
  fila.estadoVisible !== "OTRA_INSTITUCION";

/**
 * La celda «Transporte» de la Jornada (2026-12-01): distintivo y una línea en gris. Con vehículo DAF y
 * sin conductor, mientras la jornada no esté aprobada (2026-12-09), neutra: «Vehículo DAF» y «Se asigna
 * cuando se apruebe la jornada». Aprobada, «Sin conductor» y «La DAF asigna el conductor».
 */
export const transporteDeFila = (
  fila: Pick<FilaJornada, "tipoTransporte" | "estadoTransporte" | "estadoVisible" | "conductor" | "placa">,
  jornadaAprobada = true,
): { clave: "otraInstitucion" | "propios" | "asignado" | "sinConductor" | "vehiculoDaf"; variante: "ghost" | "success" | "warning"; texto: string; linea: string } => {
  if (fila.tipoTransporte === "OTRA_INSTITUCION" || fila.estadoVisible === "OTRA_INSTITUCION") {
    return { clave: "otraInstitucion", variante: "ghost", texto: "Otra institución", linea: "No pide vehículo a la DAF" };
  }
  if (!pideVehiculoDaf(fila)) {
    return { clave: "propios", variante: "ghost", texto: "Propios medios", linea: "No pide vehículo a la DAF" };
  }
  if (fila.conductor) {
    return { clave: "asignado", variante: "success", texto: fila.conductor, linea: `Conductor asignado - ${fila.placa ?? "sin placa"}` };
  }
  if (!jornadaAprobada) {
    return { clave: "vehiculoDaf", variante: "ghost", texto: TEXTO_VEHICULO_DAF, linea: LINEA_VEHICULO_DAF };
  }
  return { clave: "sinConductor", variante: "warning", texto: "Sin conductor", linea: "La DAF asigna el conductor" };
};

/** Pide vehículo y aún no tiene conductor, con la jornada aprobada (antes la DAF no asigna). */
export const sinConductor = (fila: FilaJornada, jornadaAprobada = true): boolean =>
  jornadaAprobada && pideVehiculoDaf(fila) && !fila.conductor;

/** Tiene alguna nota (las de la bitácora o, sin ellas, las observaciones en texto). */
export const conObservaciones = (fila: FilaJornada): boolean =>
  (fila.notas?.length ?? 0) > 0 || fila.observaciones.some((texto) => texto.trim() !== "");

/** El filtro que pone «Ver»: la alerta y los operativos que afecta. */
export type FiltroAlerta = {
  id: string;
  titulo: string;
  operativos: readonly string[];
};

export type FiltrosDeFilas = {
  busqueda: string;
  estado: FiltroEstadoFila;
  /** La alerta elegida con «Ver»; `null` sin filtro. */
  alerta: FiltroAlerta | null;
  /** Sin la jornada aprobada, «Sin conductor» no incluye nada (2026-12-09). Sin dato, aprobada. */
  jornadaAprobada?: boolean;
};

/** Si hay algún filtro de filas puesto (el de formulario va aparte). */
export const hayFiltroDeFilas = (filtros: FiltrosDeFilas): boolean =>
  filtros.busqueda.trim() !== "" || filtros.estado !== "todos" || filtros.alerta !== null;

/** El buscador: identificador, personas y zonal, sin tildes ni mayúsculas. */
const coincide = (fila: FilaJornada, texto: string): boolean =>
  normalizar([fila.identificador, ...fila.personal.map((persona) => persona.nombre), ...fila.zonales].join(" ")).includes(
    texto,
  );

/**
 * Las secciones con las filas que pasan los filtros. Con un filtro de filas puesto, las secciones
 * que se quedan sin filas no se pintan (su evidencia de «sin carga» no responde al filtro).
 */
export const filtrarSecciones = (
  secciones: readonly SeccionJornada[],
  filtros: FiltrosDeFilas,
): SeccionJornada[] => {
  if (!hayFiltroDeFilas(filtros)) return [...secciones];
  const texto = normalizar(filtros.busqueda.trim());
  const afectados = filtros.alerta ? new Set(filtros.alerta.operativos) : null;
  return secciones
    .map((seccion) => ({
      ...seccion,
      filas: seccion.filas.filter(
        (fila) =>
          (!texto || coincide(fila, texto)) &&
          (filtros.estado !== "sinConductor" || sinConductor(fila, filtros.jornadaAprobada ?? true)) &&
          (filtros.estado !== "conObservaciones" || conObservaciones(fila)) &&
          (afectados === null || afectados.has(fila.identificador)),
      ),
    }))
    .filter((seccion) => seccion.filas.length > 0);
};

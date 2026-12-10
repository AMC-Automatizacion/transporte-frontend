/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Asignación de transporte
 * Archivo: flota.util.ts
 * Responsabilidad: Reglas puras de «Flota y garajes»: filtros, estado de documentos, placa,
 *                  patrón, textos de las celdas y el día de hoy en Quito.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * PV-33 SE CERRÓ EL 2026-08-31, Y AQUÍ QUEDA LA CICATRIZ.
 *
 * Hasta esa fecha la DAF no podía listar la flota: este perfil solo llegaba a conocer el
 * **vehículo habitual de cada conductor**, y una función de este archivo componía la lista con
 * eso. Un vehículo que no fuera habitual de nadie no se podía asignar, y además no se veía. Hoy
 * la lista la da `GET /transporte/vehiculos?fecha=`; aquella función **se retiró** para que nadie
 * reabriera el defecto. Lo que sigue vigente es la regla: en «Flota y garajes» un vehículo sin
 * conductor habitual se señala, porque no se propone automáticamente al planificar el día.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * «FLOTA Y GARAJES» (2026-10-14). El servidor es la autoridad de los indicadores, de
 * `documentos` y de `faltantes`; `estadoDocumentos` es su ESPEJO y solo sirve al aviso en vivo
 * del cajón, sobre fechas que todavía no se guardaron. La placa sigue la misma regla que el
 * servidor: AAA-999 o AAA-9999, y el guion se agrega solo.
 *
 * MANTENIMIENTO EN LA PESTAÑA VEHÍCULOS (2026-10-20): la disponibilidad de la fecha elegida, el
 * filtro «Solo en taller ese día», los motivos de una parada, su cruce con otra (espejo del 409
 * `VEHICULO_OCUPADO`, para avisar antes de guardar) y el texto «Dado de baja el … por …».
 *
 * PROTOTIPO DE FLOTA (2026-11-24): «Por vencer» y «Sin fechas» separados, la licencia del
 * conductor, «Datos incompletos» con la licencia (D2), el motivo de «Revisar», el salto de km, el
 * uso reciente de un garaje, la celda «Vehículo» y la columna «Hoy».
 */

import type { DisponibilidadDeVehiculo, EstadoParada } from "../interfaces/Flota.ts";
import type {
  Conductor,
  DatosDeBaja,
  EstadoDocumentos,
  FaltanteConductor,
  MantenimientoVehiculo,
  RevisionKm,
  UbicacionFlota,
  Vehiculo,
} from "../interfaces/Transporte.ts";
import { fechaLarga } from "./ausencias.util.ts";
import { normalizar } from "./texto.util.ts";
import { turnoDeLetra } from "./paletaTurnos.util.ts";

// ─────────────────────────── El día de hoy ───────────────────────────

/** El huso de la AMC. Los documentos vencen y los garajes se usan en el día de Quito. */
const ZONA = "America/Guayaquil";

/**
 * Hoy como AAAA-MM-DD **en Quito**, cualquiera que sea el huso del navegador (regla 12: sin
 * `toISOString`, que daría el día de Greenwich después de las 19H00).
 */
export const hoyEnGuayaquil = (ahora: Date = new Date()): string => {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ahora);
  const parte = (tipo: string) => partes.find((una) => una.type === tipo)?.value ?? "";
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
};

/** Días de calendario de `desde` a `hasta` (AAAA-MM-DD). Negativo si `hasta` es anterior. */
export const diasEntre = (desde: string, hasta: string): number => {
  const enUtc = (fecha: string) => {
    const [anio, mes, dia] = fecha.split("-").map(Number);
    return Date.UTC(anio, mes - 1, dia);
  };
  return Math.round((enUtc(hasta) - enUtc(desde)) / 86_400_000);
};

// ─────────────────────────── Filtros ───────────────────────────

export type FiltroEstado = "activos" | "inactivos" | "todos";

/**
 * El filtro que pone una tarjeta o un chip naranja (2026-11-24, prototipo de Flota). «Por vencer»
 * y «Sin fechas» van separados: `por-vencer` = vencido o por vencer; `sin-fechas` = sin una de
 * las dos fechas o sin ninguna. `licencia-por-vencer` es el mismo «Por vencer» en Conductores.
 */
export type FiltroIndicador =
  | "por-vencer"
  | "sin-fechas"
  | "sin-conductor"
  | "incompletos"
  | "licencia-por-vencer"
  | "sin-zonal"
  /** «Solo en taller ese día» (2026-10-20): la tarjeta «En taller hoy». */
  | "en-taller";

export interface FiltrosFlota {
  busqueda: string;
  estado: FiltroEstado;
  indicador?: FiltroIndicador | null;
  /** `DAF_DIAS_AVISO_VENCIMIENTO`, para la licencia (el vehículo lo trae calculado). */
  diasAviso?: number;
}

const pasaEstado = (activo: boolean, estado: FiltroEstado): boolean =>
  estado === "todos" ? true : estado === "activos" ? activo : !activo;

/** Los conductores ACTIVOS que tienen este vehículo como habitual. */
export const conductoresHabitualesDe = (
  vehiculoId: number,
  conductores: Conductor[],
): Conductor[] =>
  conductores.filter(
    (conductor) => conductor.activo && conductor.vehiculoHabitual?.id === vehiculoId,
  );

/** Matrícula o SOAT vencidos o por vencer (2026-11-24): la tarjeta «Documentos por vencer». */
export const documentosPorVencer = (vehiculo: Vehiculo): boolean =>
  vehiculo.documentos?.estado === "VENCIDO" || vehiculo.documentos?.estado === "POR_VENCER";

/** Sin matrícula ni SOAT, o sin una de las dos (2026-11-24): «Sin fechas de documentos». */
export const sinFechasDeDocumentos = (vehiculo: Vehiculo): boolean =>
  vehiculo.documentos?.estado === "SIN_FECHAS" || vehiculo.documentos?.estado === "INCOMPLETO";

/** El estado de la licencia, espejo de `estadoLicencia` del servidor (2026-11-24). */
export const estadoLicencia = (
  vencimiento: string | null | undefined,
  diasAviso: number,
  hoy: string = hoyEnGuayaquil(),
): "VENCIDO" | "POR_VENCER" | "AL_DIA" | "SIN_FECHA" => {
  if (!vencimiento) return "SIN_FECHA";
  const dias = diasEntre(hoy, vencimiento);
  if (dias < 0) return "VENCIDO";
  return dias <= diasAviso ? "POR_VENCER" : "AL_DIA";
};

/**
 * «Datos incompletos» del conductor (D2 del 2026-11-24): lo que el servidor señala (vehículo,
 * jornada, patrón) o la licencia sin vencimiento. Solo pantalla: los faltantes del servidor y la
 * planificación no cambian.
 */
export const conductorIncompleto = (conductor: Conductor): boolean =>
  (conductor.faltantes ?? []).length > 0 || !conductor.licenciaVencimiento;

/**
 * Vehículos que satisfacen los filtros. Se busca por placa (con o sin guion) y descripción.
 * «Sin conductor habitual» mira solo a los conductores activos, como el indicador del servidor.
 * «En taller» (2026-10-20) deja los que `enTaller` (los ids EN_TALLER de la fecha elegida) trae.
 */
export const filtrarVehiculos = (
  vehiculos: Vehiculo[],
  filtros: FiltrosFlota,
  conductores: Conductor[],
  enTaller: ReadonlySet<number> = new Set(),
): Vehiculo[] => {
  const buscado = normalizar(filtros.busqueda.trim());
  return vehiculos.filter((vehiculo) => {
    if (!pasaEstado(vehiculo.activo, filtros.estado)) return false;
    if (filtros.indicador === "en-taller" && !enTaller.has(vehiculo.id)) return false;
    if (filtros.indicador === "por-vencer" && !documentosPorVencer(vehiculo)) return false;
    if (filtros.indicador === "sin-fechas" && !sinFechasDeDocumentos(vehiculo)) return false;
    if (
      filtros.indicador === "sin-conductor" &&
      conductoresHabitualesDe(vehiculo.id, conductores).length > 0
    ) {
      return false;
    }
    if (!buscado) return true;
    const clave = clavePlaca(filtros.busqueda);
    if (clave && clavePlaca(vehiculo.placa).includes(clave)) return true;
    return normalizar(
      `${vehiculo.placa} ${vehiculo.descripcion ?? ""} ${vehiculo.tipo ?? ""} ` +
        `${vehiculo.marca ?? ""} ${vehiculo.modelo ?? ""} ${vehiculo.anio ?? ""}`,
    ).includes(buscado);
  });
};

/** Conductores que satisfacen los filtros: cédula, nombre, placa habitual, teléfono y licencia. */
export const filtrarConductores = (
  conductores: Conductor[],
  filtros: FiltrosFlota,
): Conductor[] => {
  const buscado = normalizar(filtros.busqueda.trim());
  return conductores.filter((conductor) => {
    if (!pasaEstado(conductor.activo, filtros.estado)) return false;
    if (filtros.indicador === "incompletos" && !conductorIncompleto(conductor)) return false;
    if (filtros.indicador === "licencia-por-vencer") {
      const estado = estadoLicencia(conductor.licenciaVencimiento, filtros.diasAviso ?? 30);
      if (estado !== "VENCIDO" && estado !== "POR_VENCER") return false;
    }
    if (!buscado) return true;
    const clave = clavePlaca(filtros.busqueda);
    const placa = conductor.vehiculoHabitual?.placa;
    if (clave.length >= 3 && /[A-Z]/.test(clave) && placa && clavePlaca(placa).includes(clave)) {
      return true;
    }
    return normalizar(
      `${conductor.cedula} ${conductor.nombreCompleto} ${placa ?? ""} ` +
        `${conductor.telefono ?? ""} ${conductor.licenciaTipo ?? ""}`,
    ).includes(buscado);
  });
};

/** Un garaje es vigente si está activo **y** autorizado (D2). */
export const esGarajeVigente = (garaje: UbicacionFlota): boolean =>
  garaje.vigente ?? (garaje.activo && garaje.garajeAutorizado !== false);

/** Garajes que satisfacen el filtro: nombre y zonal. «Activos» aquí es «Vigentes». */
export const filtrarGarajes = (
  garajes: UbicacionFlota[],
  filtros: FiltrosFlota,
): UbicacionFlota[] => {
  const buscado = normalizar(filtros.busqueda.trim());
  return garajes.filter((garaje) => {
    if (!pasaEstado(esGarajeVigente(garaje), filtros.estado)) return false;
    if (filtros.indicador === "sin-zonal" && garaje.zonalId != null) return false;
    if (!buscado) return true;
    return normalizar(
      `${garaje.nombre} ${garaje.zonal?.nombre ?? ""} ${garaje.direccion ?? ""}`,
    ).includes(buscado);
  });
};

// ─────────────────────────── Documentos ───────────────────────────

type Documento = NonNullable<EstadoDocumentos["documento"]>;

const NOMBRE_DOCUMENTO: Record<Documento, string> = {
  MATRICULA: "Matrícula",
  SOAT: "SOAT",
};

/**
 * ESPEJO de `estadoDocumentos` del servidor: el más crítico de matrícula y SOAT.
 *
 * VENCIDO pesa más que POR_VENCER; entre dos del mismo estado decide el que vence antes. Sin
 * ninguna fecha es SIN_FECHAS; con una sola y sin alerta, INCOMPLETO (`documento` = la que falta);
 * con las dos y sin alerta, AL_DIA. `diasAviso` es
 * `DAF_DIAS_AVISO_VENCIMIENTO`, que llega en el resumen: aquí no se fija ningún número.
 */
export const estadoDocumentos = (
  matricula: string | null | undefined,
  soat: string | null | undefined,
  hoy: string,
  diasAviso: number,
): EstadoDocumentos => {
  const fechas: { documento: Documento; vence: string }[] = [];
  if (matricula) fechas.push({ documento: "MATRICULA", vence: matricula });
  if (soat) fechas.push({ documento: "SOAT", vence: soat });

  if (fechas.length === 0) {
    return { estado: "SIN_FECHAS", documento: null, vence: null, dias: null };
  }

  const alertas = fechas
    .map((una) => ({ ...una, dias: diasEntre(hoy, una.vence) }))
    .filter((una) => una.dias <= diasAviso)
    .sort((a, b) => a.dias - b.dias);

  const peor = alertas[0];
  if (!peor && fechas.length === 1) {
    const falta: Documento = fechas[0].documento === "MATRICULA" ? "SOAT" : "MATRICULA";
    return { estado: "INCOMPLETO", documento: falta, vence: null, dias: null };
  }
  if (!peor) return { estado: "AL_DIA", documento: null, vence: null, dias: null };
  return {
    estado: peor.dias < 0 ? "VENCIDO" : "POR_VENCER",
    documento: peor.documento,
    vence: peor.vence,
    dias: peor.dias,
  };
};

/** El estado de los documentos en palabras: «Matrícula vencida», «SOAT vence en 19 d»… */
export const textoDocumentos = (documentos: EstadoDocumentos): string => {
  if (documentos.estado === "SIN_FECHAS") return "Sin fechas";
  if (documentos.estado === "AL_DIA" || !documentos.documento) return "Al día";
  if (documentos.estado === "INCOMPLETO") {
    return documentos.documento === "MATRICULA" ? "Falta matrícula" : "Falta SOAT";
  }
  const nombre = NOMBRE_DOCUMENTO[documentos.documento];
  if (documentos.estado === "VENCIDO") {
    return documentos.documento === "MATRICULA" ? `${nombre} vencida` : `${nombre} vencido`;
  }
  if ((documentos.dias ?? 0) <= 0) return `${nombre} vence hoy`;
  return `${nombre} vence en ${documentos.dias} d`;
};

/**
 * La variante de `Insignia` de cada estado: rojo solo lo vencido, ámbar «vence en N d», verde al
 * día y ámbar SUAVE (2026-10-15) sin fechas o con una que falta: es un dato que falta, no un
 * estado neutro.
 */
export const varianteDocumentos = (
  estado: EstadoDocumentos["estado"],
): "error" | "aviso" | "exito" | "avisoSuave" =>
  estado === "VENCIDO"
    ? "error"
    : estado === "POR_VENCER"
      ? "aviso"
      : estado === "AL_DIA"
        ? "exito"
        : "avisoSuave";

/**
 * La descripción que va debajo de la placa: la real, y nada si está vacía o solo repite el tipo
 * (2026-10-15: 21 de los 23 vehículos de desarrollo tienen «Camioneta» como descripción). El dato
 * no se toca; solo deja de pintarse dos veces.
 */
export const descripcionVisible = (vehiculo: {
  descripcion?: string | null;
  tipo?: string | null;
}): string | null => {
  const descripcion = vehiculo.descripcion?.trim();
  if (!descripcion) return null;
  if (vehiculo.tipo && normalizar(descripcion) === normalizar(vehiculo.tipo.trim())) return null;
  return descripcion;
};

// ─────────────────────────── Placa ───────────────────────────

const PLACA_VALIDA = /^[A-Z]{3}-\d{3,4}$/;

/**
 * ESPEJO de `normalizarPlaca` del servidor (2026-10-15): mayúsculas, sin espacios ni guiones y,
 * si queda AAA999 o AAA9999, con el guion (`pma 3370`, `PMA3370` y `pma-3370` → `PMA-3370`). Lo
 * que no se parece a una placa se devuelve en mayúsculas y sin espacios, para que el formato lo
 * rechace con su mensaje. Se aplica al guardar, al buscar, al comparar y al mostrar.
 */
export const normalizarPlaca = (placa: string): string => {
  const limpia = placa.toUpperCase().replace(/\s+/g, "");
  const compacta = limpia.replace(/-/g, "");
  return /^[A-Z]{3}\d{3,4}$/.test(compacta)
    ? `${compacta.slice(0, 3)}-${compacta.slice(3)}`
    : limpia;
};

/** Lo que se puede ELIMINAR de la flota (2026-11-25, plan `PLAN-flota-acciones-eliminar.md`). */
export type TipoEliminable = "conductor" | "vehiculo" | "garaje";

/** El tooltip de «Eliminar» apagado: el registro tiene historial (D2). El detalle lo da el 409. */
export const MOTIVO_NO_ELIMINABLE = "Tiene historial de asignaciones: use «Dar de baja»";

/** El nombre del sector del conductor («Norte»). */
export const NOMBRE_SECTOR: Record<NonNullable<Conductor["sector"]>, string> = {
  NORTE: "Norte",
  SUR: "Sur",
  CENTRO: "Centro",
  VALLE: "Valle",
};

/**
 * El tooltip de «Eliminar» apagado (2026-12-02, plan `PLAN-flota-acciones-texto-panel-turnos.md`):
 * «No se puede eliminar: tiene 1 traslado. Use «Dar de baja».» con el motivo del servidor
 * (`motivoNoEliminable`), o el genérico si no llegó. `null` si se puede eliminar.
 */
export const motivoParaEliminar = (registro: {
  eliminable?: boolean;
  motivoNoEliminable?: string | null;
}): string | null => {
  if (registro.eliminable !== false) return null;
  const delServidor = registro.motivoNoEliminable?.trim();
  if (!delServidor) return "No se puede eliminar: tiene historial de asignaciones. Use «Dar de baja».";
  return `No se puede eliminar: ${delServidor.charAt(0).toLocaleLowerCase("es")}${delServidor.slice(1)}`;
};

/**
 * ¿Lo escrito confirma el borrado? (D5) Sin mayúsculas, tildes ni espacios de los extremos; la placa
 * se normaliza (`pma3370` vale por `PMA-3370`). Vacío nunca confirma.
 */
export const coincideConfirmacion = (
  tipo: TipoEliminable,
  escrito: string,
  nombre: string,
): boolean => {
  if (escrito.trim() === "") return false;
  return tipo === "vehiculo"
    ? normalizarPlaca(escrito.trim()) === normalizarPlaca(nombre)
    : normalizar(escrito) === normalizar(nombre);
};

/** AAA-999 o AAA-9999, una vez normalizada. */
export const esPlacaValida = (placa: string): boolean =>
  PLACA_VALIDA.test(normalizarPlaca(placa));

/**
 * La placa sin guion ni espacios, para comparar y buscar: `PMA-7056`, `pma7056` y `PMA 7056` son
 * la misma. Tras la migración del 2026-10-15 todas llevan guion; la clave cubre la que no se pudo
 * migrar y lo que se teclea en el buscador.
 */
export const clavePlaca = (placa: string): string => placa.toUpperCase().replace(/[^A-Z0-9]/g, "");

// ─────────────────────────── Conductor ───────────────────────────

/** Cédula: diez dígitos (la unicidad la comprueba el cajón contra el maestro). */
export const esCedulaConFormato = (cedula: string): boolean => /^\d{10}$/.test(cedula.trim());

/** Patrón de rotación: de 2 a 14 letras D, N, E, L o A (el mismo `^[DNELA]{2,14}$` del servidor). */
export const esPatronValido = (patron: string): boolean => /^[DNELA]{2,14}$/.test(patron);

/** El patrón en palabras: «Noche → Noche → Libre». */
export const secuenciaPatron = (patron: string): string =>
  [...patron].map((letra) => turnoDeLetra(letra)?.nombre ?? letra).join(" → ");

/** Lo que falta, en palabras, para el indicador y el distintivo. */
const NOMBRE_FALTANTE: Record<FaltanteConductor, string> = {
  JORNADA_LABORAL: "jornada laboral",
  PATRON_ROTACION: "patrón",
};

/**
 * «Falta: jornada laboral, patrón». Vacío si la ficha está completa. El vehículo habitual ya no falta
 * (2026-12-02): es opcional y solo sugiere.
 */
export const textoFaltantes = (faltantes: FaltanteConductor[] | undefined): string =>
  faltantes && faltantes.length > 0
    ? `Falta: ${faltantes.map((uno) => NOMBRE_FALTANTE[uno]).join(", ")}`
    : "";

/** Un vehículo habitual dado de baja cuenta como «Sin vehículo», igual que en el servidor. */
export const tieneVehiculoUtil = (conductor: Conductor): boolean =>
  Boolean(conductor.vehiculoHabitual) && conductor.vehiculoHabitual?.activo !== false;

/**
 * Qué le falta a la ficha de un conductor para PLANIFICAR con él (2026-10-06). ESPEJO de
 * `faltantesDeConductor` del servidor que alimenta el paso 1 de «Planificar el día»: sin sector,
 * sin jornada laboral, o con parqueadero autorizado y sin acta VIGENTE en `fecha`. Lo usa la ficha
 * que se abre desde allí para señalar los campos. No es el `faltantes` de la flota (vehículo,
 * jornada, patrón): son dos preguntas distintas.
 */
export const faltantesDeConductor = (
  conductor: Conductor,
  fecha: string = hoyEnGuayaquil(),
): ("sector" | "jornada" | "parqueadero")[] => {
  const faltan: ("sector" | "jornada" | "parqueadero")[] = [];
  if (!conductor.sector) faltan.push("sector");
  if (conductor.jornadaLaboralId == null) faltan.push("jornada");
  const actaVigente =
    !!conductor.actaParqueaderoNumero &&
    !!conductor.actaParqueaderoDesde &&
    !!conductor.actaParqueaderoHasta &&
    conductor.actaParqueaderoDesde <= fecha &&
    conductor.actaParqueaderoHasta >= fecha;
  if (conductor.parqueaderoAutorizado && !actaVigente) faltan.push("parqueadero");
  return faltan;
};

// ─────────────────────────── Celdas ───────────────────────────

/** 85000 → «85.000 km». Sin `Intl`: el separador de es-EC cambia entre motores. */
export const formatoKilometraje = (kilometraje: number): string =>
  `${String(kilometraje).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} km`;

/** Separa los miles con punto, sin `Intl` (el separador de es-EC cambia entre motores). */
const miles = (numero: number): string => String(numero).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/**
 * El tooltip de «Revisar» (2026-11-24) con el motivo que decide el servidor:
 * «Supera el umbral de mantenimiento (250.000 km)» o «Salto inusual: subió 900.000 km en la
 * última edición, verifique el dato».
 */
export const textoRevisionKm = (revision: RevisionKm): string =>
  revision.motivo === "UMBRAL_MANTENIMIENTO"
    ? `Supera el umbral de mantenimiento (${miles(revision.umbral)} km)`
    : `Salto inusual: subió ${miles(revision.salto)} km en la última edición, verifique el dato`;

/**
 * El kilometraje sube más que el salto que pide confirmación (2026-11-24, espejo del 409
 * `KM_SALTO_SIN_CONFIRMAR`). Bajar, o un vehículo sin kilometraje previo, nunca lo pide.
 */
export const saltoDeKmSinConfirmar = (
  actual: number | null | undefined,
  nuevo: number | null | undefined,
  saltoConfirmar: number,
): boolean =>
  actual != null && nuevo != null && nuevo - actual > saltoConfirmar;

/**
 * Uso reciente de un garaje (2026-11-24): «hoy», «programado mañana» (o «programado dd/mm») si
 * es futuro, o «hace N d».
 */
export const textoUsoGaraje = (fecha: string, hoy: string): string => {
  const dias = diasEntre(fecha, hoy);
  if (dias === 0) return "hoy";
  if (dias === -1) return "programado mañana";
  if (dias < 0) return `programado ${diaCorto(fecha).slice(4)}`;
  return `hace ${dias} d`;
};

/** Los usos visibles en la celda; el resto va en «+N». */
export const USOS_VISIBLES = 3;

/** Un garaje que parece de prueba (2026-11-24, D6): «prueba» o «test» como palabra en el nombre. */
export const pareceDePrueba = (nombre: string): boolean =>
  /(^|[^a-z])(prueba|pruebas|test)([^a-z]|$)/.test(normalizar(nombre));

/** «2027-03-15» → «03/2027»: matrícula, SOAT y licencia en la tabla. */
export const mesAnio = (fecha: string): string => `${fecha.slice(5, 7)}/${fecha.slice(0, 4)}`;

/**
 * La celda «Vehículo» (2026-11-24): tipo, marca, modelo y año («Camioneta Toyota Hilux 2021»).
 * Sin marca ni modelo, la descripción en su lugar (D5). `faltaAnio` pide «Falta año».
 */
export const textoVehiculo = (vehiculo: {
  tipo?: string | null;
  marca?: string | null;
  modelo?: string | null;
  anio?: number | null;
  descripcion?: string | null;
}): { texto: string; faltaAnio: boolean } => {
  const marcaModelo = [vehiculo.marca, vehiculo.modelo].map((x) => x?.trim()).filter(Boolean);
  const partes =
    marcaModelo.length > 0
      ? [vehiculo.tipo?.trim(), ...marcaModelo, vehiculo.anio ? String(vehiculo.anio) : null]
      : [descripcionDelVehiculo(vehiculo), vehiculo.anio ? String(vehiculo.anio) : null];
  const texto = partes.filter((x) => x && x !== "—").join(" ") || "—";
  return { texto, faltaAnio: !vehiculo.anio };
};

// ─────────── Mantenimiento en la pestaña Vehículos (2026-10-20) ───────────

/** Los motivos de una parada que ofrece «Programar mantenimiento». */
export const MOTIVOS_PARADA = [
  "Mantenimiento preventivo",
  "Cambio de frenos",
  "Revisión técnica",
  "Reparación",
] as const;

/** El estado de una parada en palabras (regla 6). */
export const NOMBRE_ESTADO_PARADA: Record<EstadoParada, string> = {
  PROGRAMADO: "Programado",
  EN_TALLER: "En taller",
  LISTO: "Listo",
};

const DIAS_SEMANA = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/** «2026-10-23» → «jue 23/10». En UTC: la fecha de calendario no tiene huso (regla 12). */
export const diaCorto = (fecha: string): string => {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const semana = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
  return `${DIAS_SEMANA[semana]} ${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}`;
};

/**
 * «Descripción del vehículo»: el tipo y la descripción real («Camioneta · doble cabina blanca»).
 * Sin descripción, o si repite el tipo, solo el tipo; sin ninguno, «—».
 */
export const descripcionDelVehiculo = (vehiculo: {
  descripcion?: string | null;
  tipo?: string | null;
}): string => {
  const tipo = vehiculo.tipo?.trim() || null;
  const descripcion = descripcionVisible(vehiculo);
  if (tipo && descripcion) return `${tipo} · ${descripcion}`;
  return tipo ?? descripcion ?? "—";
};

/**
 * La columna «Hoy» (2026-11-24): «Asignado», «Disponible», «En taller hasta jue 23/10» o
 * «De baja», según la fecha del selector «Disponibilidad del».
 */
export const textoDisponibilidad = (
  fila: DisponibilidadDeVehiculo | undefined,
  activo = true,
): string => {
  if (!activo || fila?.disponibilidad === "DE_BAJA") return "De baja";
  if (!fila) return "—";
  if (fila.disponibilidad === "EN_TALLER" && fila.enTaller) {
    return `En taller hasta ${diaCorto(fila.enTaller.hasta)}`;
  }
  return fila.disponibilidad === "ASIGNADO" ? "Asignado" : "Disponible";
};

/** Una parada abierta de «Paradas programadas», con lo que se dice de ella (2026-12-03). */
export type ParadaAbierta = {
  parada: MantenimientoVehiculo;
  /** Ya terminó (`hasta` antes de hoy) y nadie la marcó lista. */
  sinCerrar: boolean;
  /** Cubre la jornada desde la que se abrió el cajón (`desde ≤ jornada ≤ hasta`). */
  cubreJornada: boolean;
};

/**
 * «Paradas programadas» (2026-12-03): las abiertas por fecha, las próximas primero, con «Sin cerrar» si
 * ya pasaron y siguen sin LISTO; las LISTO van al historial, la más reciente primero. Fechas
 * `AAAA-MM-DD` comparadas como cadena (regla 12).
 */
export const ordenarParadas = (
  paradas: readonly MantenimientoVehiculo[],
  hoy: string,
  jornada: string | null = null,
): { abiertas: ParadaAbierta[]; historial: MantenimientoVehiculo[] } => {
  const porFecha = (a: MantenimientoVehiculo, b: MantenimientoVehiculo) =>
    a.desde.localeCompare(b.desde) || a.hasta.localeCompare(b.hasta) || a.id - b.id;
  const abiertas = paradas
    .filter((p) => (p.estado ?? "PROGRAMADO") !== "LISTO")
    .sort(porFecha)
    .map((parada) => ({
      parada,
      sinCerrar: parada.hasta < hoy,
      cubreJornada: jornada !== null && parada.desde <= jornada && jornada <= parada.hasta,
    }));
  const historial = paradas.filter((p) => p.estado === "LISTO").sort((a, b) => porFecha(b, a));
  return { abiertas, historial };
};

/**
 * La parada del mismo vehículo que se cruza con [desde, hasta], o `null`. Es el espejo del 409
 * `VEHICULO_OCUPADO` del servidor (que compara con todas las paradas, también las LISTO).
 */
export const paradaQueSeCruza = <T extends { desde: string; hasta: string }>(
  paradas: readonly T[],
  desde: string,
  hasta: string,
): T | null => paradas.find((parada) => parada.desde <= hasta && parada.hasta >= desde) ?? null;

/** «Se cruza con la parada del 20/10/2026 al 23/10/2026 (Cambio de frenos)». */
export const textoCruceParada = (parada: {
  desde: string;
  hasta: string;
  motivo: string | null;
}): string =>
  `Se cruza con la parada del ${fechaLarga(parada.desde)} al ${fechaLarga(parada.hasta)}${parada.motivo ? ` (${parada.motivo})` : ""}`;

/** «Dado de baja el 14/10/2026 por Ana Pérez», con lo que conste; `null` si no consta nada. */
export const textoDeBaja = (registro: DatosDeBaja): string | null => {
  if (!registro.bajaEn && !registro.bajaPorNombre) return null;
  const cuando = registro.bajaEn
    ? ` el ${fechaLarga(hoyEnGuayaquil(new Date(registro.bajaEn)))}`
    : "";
  const quien = registro.bajaPorNombre ? ` por ${registro.bajaPorNombre}` : "";
  return `Dado de baja${cuando}${quien}`;
};

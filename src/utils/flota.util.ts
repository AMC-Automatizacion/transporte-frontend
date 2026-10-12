/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Asignación de transporte
 * Archivo: flota.util.ts
 * Responsabilidad: Filtrar la flota, avisar vencimientos y componer la edición de un conductor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * PV-33 SE CERRÓ EL 2026-08-31, Y AQUÍ QUEDA LA CICATRIZ.
 *
 * Hasta esa fecha la DAF no podía listar la flota: el único endpoint que enumeraba
 * vehículos era del `ADMINISTRADOR`, y este perfil solo llegaba a conocer el **vehículo
 * habitual de cada conductor**, que viajaba en `GET /transporte/conductores`. Una función
 * de este archivo, `vehiculosDeLosConductores`, componía la lista con eso.
 *
 * La consecuencia era que **un vehículo que no fuera habitual de nadie no se podía
 * asignar**, y además no se veía: la placa sencillamente no existía en la pantalla.
 *
 * Hoy la lista la da `GET /transporte/vehiculos?fecha=` y llega entera, con las placas no
 * utilizables marcadas y con su motivo. Aquella función **se retiró en lugar de dejarse
 * «por si acaso»**: mientras siguiera exportada, alguien podía volver a componer el
 * desplegable con ella y reabrir el defecto sin enterarse.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { ValoresConductor } from "../components/flota/ModalConductor";
import type { ActualizarConductor, FiltrosFlota } from "../interfaces/Flota";
import type {
  AlertaVencimiento,
  Conductor,
  Vehiculo,
} from "../interfaces/Transporte";
import { normalizar } from "./texto.util";

// ─────────────────── Administración de la flota (P-12) ───────────────────

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * SE FILTRA EN MEMORIA, Y NO POR COMODIDAD.
 *
 * `GET /administracion/conductores` y `GET /administracion/vehiculos` admiten un único
 * parámetro, `incluirInactivos`: no hay filtro de servidor por nombre, cédula ni placa.
 * Repartir los filtros entre servidor y memoria daría dos comportamientos distintos en la
 * misma barra —unos recargarían y otros no—, así que se pide el maestro entero una vez y
 * se filtra aquí. Es el mismo criterio, y el mismo motivo, que en `personal.util.ts`.
 *
 * La flota de la AMC son decenas de registros, no miles.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

/**
 * Conductores que satisfacen los filtros.
 *
 * La búsqueda mira **cédula, nombre, placa habitual y tipo de licencia**: son los cuatro
 * datos con los que alguien busca a un conductor, y el tercero importa porque quien llega
 * con una placa en la mano no siempre sabe de quién es.
 */
export const filtrarConductores = (
  conductores: Conductor[],
  filtros: FiltrosFlota,
): Conductor[] => {
  const buscado = normalizar(filtros.busqueda ?? "");

  return conductores.filter((conductor) => {
    if (filtros.estado === "activos" && !conductor.activo) return false;
    if (filtros.estado === "inactivos" && conductor.activo) return false;

    if (!buscado) return true;

    return normalizar(
      `${conductor.cedula} ${conductor.nombreCompleto} ` +
        `${conductor.vehiculoHabitual?.placa ?? ""} ${conductor.licenciaTipo ?? ""}`,
    ).includes(buscado);
  });
};

/** Vehículos que satisfacen los filtros. Se busca por placa y por descripción. */
export const filtrarVehiculos = (
  vehiculos: Vehiculo[],
  filtros: FiltrosFlota,
): Vehiculo[] => {
  const buscado = normalizar(filtros.busqueda ?? "");

  return vehiculos.filter((vehiculo) => {
    if (filtros.estado === "activos" && !vehiculo.activo) return false;
    if (filtros.estado === "inactivos" && vehiculo.activo) return false;

    if (!buscado) return true;

    return normalizar(
      `${vehiculo.placa} ${vehiculo.descripcion ?? ""}`,
    ).includes(buscado);
  });
};

/** `true` si hay algún filtro puesto. Distingue «sin datos» de «sin coincidencias». */
export const hayFiltrosDeFlota = (filtros: FiltrosFlota): boolean =>
  Boolean((filtros.busqueda ?? "").trim() || filtros.estado);

/** El documento del vehículo en palabras. */
const NOMBRE_DOCUMENTO: Record<AlertaVencimiento["documento"], string> = {
  SOAT: "SOAT",
  MATRICULA: "Matrícula",
};

/**
 * El aviso de vencimiento EN PALABRAS (regla 6), a partir de la alerta que calcula el servidor
 * (versión consolidada, 2026-10-06). Aquí no se decide si avisar ni con cuántos días: eso es el
 * parámetro `DAF_DIAS_AVISO_VENCIMIENTO` del servidor (regla 2). Solo se redacta.
 */
export const textoAlertaVencimiento = (alerta: AlertaVencimiento): string => {
  const documento = NOMBRE_DOCUMENTO[alerta.documento];
  if (alerta.estado === "VENCIDO") return `${documento}: vencido desde el ${alerta.vence}`;
  if (alerta.dias <= 0) return `${documento}: vence hoy`;
  return `${documento}: vence en ${alerta.dias} ${alerta.dias === 1 ? "día" : "días"}`;
};

/** Hoy como AAAA-MM-DD en la hora local (regla 12: sin pasar por `toISOString`). */
export const hoyCalendario = (): string => {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
};

/**
 * Qué le falta a la ficha de un conductor para planificar con él (2026-10-06). ESPEJO de
 * `faltantesDeConductor` del servidor, que alimenta «Antes de asignar»: sin sector, sin contrato,
 * o con parqueadero autorizado y sin acta VIGENTE en `fecha`. Solo pinta el distintivo
 * «⚠ Incompleto» de la tabla; la autoridad sigue siendo el servidor.
 */
export const faltantesDeConductor = (
  conductor: Conductor,
  fecha: string = hoyCalendario(),
): ("sector" | "contrato" | "parqueadero")[] => {
  const faltan: ("sector" | "contrato" | "parqueadero")[] = [];
  if (!conductor.sector) faltan.push("sector");
  if (!conductor.tipoContrato) faltan.push("contrato");
  const actaVigente =
    !!conductor.actaParqueaderoNumero &&
    !!conductor.actaParqueaderoDesde &&
    !!conductor.actaParqueaderoHasta &&
    conductor.actaParqueaderoDesde <= fecha &&
    conductor.actaParqueaderoHasta >= fecha;
  if (conductor.parqueaderoAutorizado && !actaVigente) faltan.push("parqueadero");
  return faltan;
};

/**
 * Lo que viaja en `PATCH /administracion/conductores/:id` a partir del formulario
 * (2026-10-08). Vive aquí porque lo comparten la administración de la flota (P-12) y el
 * «Completar» de «Planificar el día»: dos copias del mismo mapeo divergirían a la primera.
 *
 * Vacío significa «no consta» y viaja como ausente, NO como cadena vacía: el servidor
 * distingue un dato sin registrar de un valor. El acta solo viaja con parqueadero
 * autorizado; al quitarlo se envía `null`, que la borra (Art. 8).
 */
export const cambiosDeConductor = (valores: ValoresConductor): ActualizarConductor => {
  const conActa = valores.parqueaderoAutorizado;
  return {
    nombreCompleto: valores.nombreCompleto.trim(),
    telefono: valores.telefono.trim() || undefined,
    licenciaTipo: valores.licenciaTipo.trim() || undefined,
    vehiculoHabitualId: valores.vehiculoHabitualId
      ? Number(valores.vehiculoHabitualId)
      : undefined,
    sector: valores.sector || undefined,
    parqueaderoAutorizado: valores.parqueaderoAutorizado,
    tipoContrato: valores.tipoContrato || undefined,
    actaParqueaderoNumero: conActa ? valores.actaParqueaderoNumero.trim() : null,
    actaParqueaderoDesde: conActa ? valores.actaParqueaderoDesde : null,
    actaParqueaderoHasta: conActa ? valores.actaParqueaderoHasta : null,
    patronRotacion: valores.patronRotacion.trim().toUpperCase() || null,
  };
};

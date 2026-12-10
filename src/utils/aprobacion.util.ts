/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: aprobacion.util.ts
 * Responsabilidad: Los textos y señales de la barra de aprobación según el estado y el papel.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Reglas puras, sin React: qué dice la barra, de qué familia es su borde, qué botones ofrece y qué
 * dice el encabezado del panel. Los textos son los del prototipo «Jornada del Día — aprobación».
 * Cada estado lleva PALABRA además del color (regla 6).
 */

import type { FamiliaMensaje } from "../components/common/IconoMensaje.tsx";
import { formatHora12 } from "./horario.util.ts";
import type { VarianteBadge as VarianteInsignia } from "../components/ui/estados.ts";
import type { RolDepartamental } from "../config/env.ts";
import { nombreCortoDepartamento } from "../config/departamentos.ts";
import type {
  AprobacionCompartida,
  AprobacionOperativo,
  DetalleDepartamentoCompartido,
  EstadoAprobacion,
  EstadoAprobacionVista,
  EstadoOperativo,
  EstadoOperativoCompartido,
  ObservacionRevision,
  OperativoEditado,
  ParteDelDepartamento,
  Situacion,
} from "../interfaces/Aprobacion.ts";
import type {
  DepartamentoElegible,
  ResumenDepartamento,
  SeccionJornada,
} from "../interfaces/Jornada.ts";
import type { EstadoTransporte, EstadoTransporteVisible } from "../interfaces/Operativo.ts";
import { nombreEstadoDeFila } from "./listadoOperativos.util.ts";

/** «La Unidad de Operativos»: el sujeto de los textos. */
const SUJETO: Partial<Record<RolDepartamental, string>> = {
  DMIP_OPERATIVOS: "la Unidad de Operativos",
  DMIP_INSPECCIONES: "la Unidad de Inspecciones",
  DMIT_INSTRUCTOR: "la Unidad de Instrucción",
};

const conMayuscula = (texto: string): string =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

/** El distintivo del estado: variante, símbolo y palabra. */
export const DISTINTIVO_ESTADO: Record<
  EstadoAprobacion,
  { variante: VarianteInsignia; simbolo: string; texto: string }
> = {
  BORRADOR: { variante: "ghost", simbolo: "✎", texto: "Borrador" },
  EN_REVISION: { variante: "info", simbolo: "⟳", texto: "En revisión" },
  DEVUELTO: { variante: "warning", simbolo: "↩", texto: "Devuelto" },
  APROBADO: { variante: "success", simbolo: "✓", texto: "Aprobado" },
};

/** La familia del borde izquierdo de la barra. El borrador va neutro (`null`). */
export const FAMILIA_ESTADO: Record<EstadoAprobacion, FamiliaMensaje | null> = {
  BORRADOR: null,
  EN_REVISION: "info",
  DEVUELTO: "advertencia",
  APROBADO: "exito",
};

/** El texto de la barra según el estado y quién mira. */
export function detalleDeEstado(
  aprobacion: EstadoAprobacionVista,
  esAprobador: boolean,
  horaCierre: string | null,
): string {
  const sujeto = SUJETO[aprobacion.departamento] ?? aprobacion.departamentoNombre;
  const aprobadores = listaDeNombres(aprobacion.aprobadores);

  if (esAprobador) {
    switch (aprobacion.estado) {
      case "BORRADOR":
        return `${conMayuscula(sujeto)} aún no envía la jornada. Se muestra en lectura.`;
      case "EN_REVISION":
        return `Enviada por ${aprobacion.departamentoNombre}. Revise, comente con 💬 y apruebe o devuelva.`;
      case "DEVUELTO":
        return esReabierta(aprobacion)
          ? `Reabierta para ${sujeto}. Esperando el reenvío.`
          : `Devuelta a ${sujeto}. Esperando correcciones.`;
      case "APROBADO":
        return `Aprobada por ${aprobacion.aprobadoPor ?? aprobadores}. La jornada queda bloqueada y la Matriz lo muestra en la franja del departamento.`;
    }
  }

  // QUIEN LLENA LEE SIEMPRE QUÉ DEPARTAMENTO Y A QUIÉN (2026-11-18): con varios roles, la barra no
  // puede dejar dudas de qué jornada se envía ni quién la recibe.
  const nombre = aprobacion.departamentoNombre;
  switch (aprobacion.estado) {
    case "BORRADOR":
      return `${nombre} · Complete los operativos y envíe${horaCierre ? ` antes de las ${formatHora12(horaCierre)}` : ""}. ${textoSeEnviaraA(aprobacion.aprobadores)}.`;
    case "EN_REVISION":
      return `${nombre} · ${textoEnRevision(aprobacion.aprobadores, aprobacion.enviadoEn)}. La edición está bloqueada mientras se revisa.`;
    case "DEVUELTO":
      return `${nombre} · ${esReabierta(aprobacion) ? "Reabierta" : "Devuelta"} por ${aprobacion.devueltoPor ? nombreCorto(aprobacion.devueltoPor) : aprobadores}. Corrija y reenvíe; la edición está habilitada para su departamento.`;
    case "APROBADO":
      return `${nombre} · ${textoAprobada(aprobacion.aprobadoPor, aprobacion.aprobadoEn, aprobacion.aprobadores)}. La jornada queda bloqueada.`;
  }
}

/*
  NOMBRES Y TIEMPOS DE LA APROBACIÓN (2026-11-18, prototipo «Jornada · usuario multirol»). Los
  nombres llegan «Apellido Apellido Nombre Nombre»: se dicen con las dos primeras palabras.
*/

/** «Salazar Villavicencio Daniela Shantale» → «Salazar Villavicencio». */
export function nombreCorto(nombre: string): string {
  return nombre.trim().split(/\s+/).slice(0, 2).join(" ");
}

/** «A», «A y B», «A, B y C», o «el Aprobador» si no hay nadie. */
export function listaDeNombres(nombres: readonly string[]): string {
  const cortos = nombres.map(nombreCorto);
  if (cortos.length === 0) return "el Aprobador";
  if (cortos.length === 1) return cortos[0];
  return `${cortos.slice(0, -1).join(", ")} y ${cortos[cortos.length - 1]}`;
}

/** La hora de Quito de un instante ISO, en 12 h: «4:09 PM». */
export function horaQuito(instante: string): string {
  return formatHora12(new Date(instante));
}

/** «Se enviará a Navarrete Jungal» · «… · basta con que apruebe uno» con varios. */
export function textoSeEnviaraA(aprobadores: readonly string[]): string {
  return `Se enviará a ${listaDeNombres(aprobadores)}${aprobadores.length > 1 ? " · basta con que apruebe uno" : ""}`;
}

/** «En revisión con Navarrete Jungal desde 4:09 PM». */
export function textoEnRevision(
  aprobadores: readonly string[],
  enviadoEn: string | null | undefined,
): string {
  return `En revisión con ${listaDeNombres(aprobadores)}${enviadoEn ? ` desde ${horaQuito(enviadoEn)}` : ""}`;
}

/** «Aprobada por Navarrete Jungal · 9:40 AM». */
export function textoAprobada(
  aprobadoPor: string | null | undefined,
  aprobadoEn: string | null | undefined,
  aprobadores: readonly string[],
): string {
  return `Aprobada por ${aprobadoPor ? nombreCorto(aprobadoPor) : listaDeNombres(aprobadores)}${aprobadoEn ? ` · ${horaQuito(aprobadoEn)}` : ""}`;
}

/** La segunda línea de una pestaña de «Jornada de»: qué pasa con esa jornada y con quién. */
export function lineaDePestana(departamento: DepartamentoElegible): string {
  const aprobadores = departamento.aprobadores ?? [];
  if (departamento.conAprobador === false || !departamento.estado) {
    return "Sin Aprobador asignado · no pasa por aprobación";
  }
  if (departamento.papel === "APRUEBA") {
    return `Usted aprueba · ${DISTINTIVO_ESTADO[departamento.estado].texto}`;
  }
  switch (departamento.estado) {
    case "BORRADOR":
      return textoSeEnviaraA(aprobadores);
    case "EN_REVISION":
      return textoEnRevision(aprobadores, departamento.enviadoEn);
    case "DEVUELTO":
      return `${esReabierta(departamento) ? "Reabierta" : "Devuelta"} por ${departamento.devueltoPor ? nombreCorto(departamento.devueltoPor) : listaDeNombres(aprobadores)}`;
    case "APROBADO":
      return textoAprobada(departamento.aprobadoPor, departamento.aprobadoEn, aprobadores);
  }
}

/** El texto a la derecha del encabezado del panel. */
export function modoDelPanel(
  estado: EstadoAprobacion,
  esAprobador: boolean,
): string {
  if (esAprobador) {
    return estado === "EN_REVISION" ? "Modo revisión" : "Solo lectura";
  }
  return estado === "BORRADOR" || estado === "DEVUELTO"
    ? "Edición habilitada"
    : "Edición bloqueada";
}

/**
 * EL TÍTULO DE LA TARJETA DE ESTADO (2026-12-01, plan `PLAN-jornada-dia-franja.md`): dice el estado
 * del departamento activo una sola vez, en palabras. Quien llena lee «Enviado a aprobación»; el
 * Aprobador, «En revisión».
 */
export const tituloDeEstado = (
  aprobacion: Pick<EstadoAprobacionVista, "estado" | "situacion">,
  esAprobador: boolean,
): string => {
  switch (aprobacion.estado) {
    case "BORRADOR":
      return "Borrador · sin enviar";
    case "EN_REVISION":
      return esAprobador ? "En revisión" : "Enviado a aprobación";
    case "DEVUELTO":
      return aprobacion.situacion === "REABIERTA" ? "Reabierta" : "Devuelta · corrija y reenvíe";
    case "APROBADO":
      return "Aprobada";
  }
};

/** Qué botones ofrece la barra. */
export function accionesDisponibles(
  estado: EstadoAprobacion,
  esAprobador: boolean,
): { enviar: boolean; retirar: boolean; revisar: boolean; reabrir: boolean } {
  return {
    enviar: !esAprobador && (estado === "BORRADOR" || estado === "DEVUELTO"),
    retirar: !esAprobador && estado === "EN_REVISION",
    revisar: esAprobador && estado === "EN_REVISION",
    // 2026-11-18: el Aprobador reabre la aprobada para operativos de urgencia (queda DEVUELTA).
    reabrir: esAprobador && estado === "APROBADO",
  };
}

/** «Marque como resueltas las 2 observaciones antes de reenviar» (singular si es una). */
export function avisoObservacionesAbiertas(cantidad: number): string {
  return cantidad === 1
    ? "Marque como resuelta la observación antes de reenviar."
    : `Marque como resueltas las ${cantidad} observaciones antes de reenviar.`;
}

/** «13/11 9:40 AM», en Quito: la hora del historial. */
export function momentoCorto(instante: string): string {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("es-EC", {
      timeZone: "America/Guayaquil",
      day: "2-digit",
      month: "2-digit",
    })
      .formatToParts(new Date(instante))
      .map((parte) => [parte.type, parte.value]),
  );
  return `${partes.day}/${partes.month} ${formatHora12(new Date(instante))}`;
}

/*
  LA VISTA DEL APROBADOR POR ESTADO (2026-11-13, prototipo «Aprobador · revisión»). En revisión es
  «Modo revisión»; en cualquier otro estado la jornada se muestra en solo lectura y se dice por qué.
*/

/** El subtítulo de la Jornada para el Aprobador. */
export function subtituloAprobador(estado: EstadoAprobacion): string {
  switch (estado) {
    case "EN_REVISION":
      return "Revise la jornada de su departamento y apruébela o devuélvala con observaciones.";
    case "APROBADO":
      return "Jornada aprobada de su departamento. Se muestra en solo lectura.";
    case "DEVUELTO":
      return "Jornada devuelta a su departamento: se muestra en solo lectura hasta que la reenvíen.";
    case "BORRADOR":
      return "Su departamento aún no envía la jornada a aprobación. Se muestra en solo lectura.";
  }
}

/** El chip del encabezado: «Modo revisión» o «Solo lectura · <estado>». */
export function chipModoAprobador(estado: EstadoAprobacion): string {
  switch (estado) {
    case "EN_REVISION":
      return "Modo revisión";
    case "APROBADO":
      return "Solo lectura · aprobada";
    case "DEVUELTO":
      return "Solo lectura · devuelta";
    case "BORRADOR":
      return "Solo lectura";
  }
}

/** Lo que dicen las franjas de cada formulario para el Aprobador. */
export function rotuloFranjaAprobador(estado: EstadoAprobacion): string {
  return estado === "EN_REVISION" ? "revisión" : "solo lectura";
}

/**
 * Por qué el 💬 está apagado, o `null` si se puede observar. Desde el 2026-11-19 (entrega unificada)
 * un solo texto fuera de la revisión, el del prototipo.
 */
export function motivoSinObservar(estado: EstadoAprobacion): string | null {
  return estado === "EN_REVISION" ? null : MOTIVO_SOLO_EN_REVISION;
}

/** El tooltip del 💬 apagado (2026-11-19). */
export const MOTIVO_SOLO_EN_REVISION = "Solo durante la revisión";

/** El tooltip del ✎ que bloquea la aprobación (en revisión o aprobada), 2026-11-19. */
export const MOTIVO_EDICION_BLOQUEADA = "Edición bloqueada";

/*
  APROBACIÓN POR PERSONA EN LOS FORMULARIOS COMPARTIDOS (2026-11-19, prototipo «Aprobación por
  persona»). En el 4 y el 6 a cada persona la aprueba el departamento de SU área. Estos son los
  textos de la Jornada, la Matriz y el modal; el estado lo calcula el servidor.
*/

/** «OCECU-001-20-NOV-2026» → «OCECU-001». */
export function identificadorCorto(identificador: string): string {
  return identificador.split("-").slice(0, 2).join("-");
}

/** «1 operativo · 1 persona de su departamento» / «3 operativos · 4 personas de su departamento». */
export function chipPersonasDelDepartamento(operativos: number, personas: number): string {
  return `${operativos} ${operativos === 1 ? "operativo" : "operativos"} · ${personas} ${
    personas === 1 ? "persona" : "personas"
  } de su departamento`;
}

/** Cómo se pinta el chip de atribución bajo el cargo. */
export type VarianteEtiquetaPersona = "propia" | "ajena" | "neutra" | "noRequiere";

/**
 * El chip de atribución de una persona en un operativo compartido (2026-11-19, prototipo «Chips de
 * atribución»). Texto CORTO en una línea —el nombre completo del departamento va en el tooltip—:
 * «Usted aprueba» (su gente), «Lo aprueba DMIT» (la ajena), «No requiere aprobación» (departamento
 * sin Aprobador) y, para quien llena o la Dirección, solo el departamento corto («DMIT»).
 */
export function etiquetaDepartamentoPersona(
  persona: {
    departamento?: RolDepartamental;
    departamentoNombre?: string;
    aprobacion?: { estado: string };
  },
  departamentoActivo: RolDepartamental | null,
  esAprobador: boolean,
): { texto: string; tooltip: string; variante: VarianteEtiquetaPersona } | null {
  const nombre = persona.departamentoNombre;
  if (!nombre) return null;
  if (persona.aprobacion?.estado === "NO_REQUIERE") {
    return { texto: "No requiere aprobación", tooltip: `${nombre} no tiene Aprobador`, variante: "noRequiere" };
  }
  const corto = nombreCortoDepartamento(persona) ?? nombre;
  if (!esAprobador) return { texto: corto, tooltip: nombre, variante: "neutra" };
  const propia = persona.departamento !== undefined && persona.departamento === departamentoActivo;
  return propia
    ? { texto: "Usted aprueba", tooltip: `Usted aprueba · ${nombre}`, variante: "propia" }
    : { texto: `Lo aprueba ${corto}`, tooltip: `Lo aprueba ${nombre}`, variante: "ajena" };
}

/** El distintivo del estado de un operativo compartido: símbolo y familia (regla 6: con palabra). */
export const DISTINTIVO_COMPARTIDO: Record<
  EstadoOperativoCompartido,
  { variante: VarianteInsignia; simbolo: string }
> = {
  PENDIENTE: { variante: "warning", simbolo: "!" },
  PARCIAL: { variante: "info", simbolo: "◐" },
  TODOS: { variante: "success", simbolo: "✓" },
};

/** «DMIP · Unidad de Operativos · aprobó 9:21 AM» / «DMIT · Instrucción · falta» (hora de Quito). */
export function textoDetalleCompartido(detalle: DetalleDepartamentoCompartido): string {
  return detalle.aprobadoEn
    ? `${detalle.nombre} · aprobó ${horaQuito(detalle.aprobadoEn)}`
    : `${detalle.nombre} · falta`;
}

/** La línea de un operativo compartido en el modal de Aprobar o Devolver. */
export function textoCompartidoEnModal(
  identificador: string,
  otros: readonly { nombre: string }[],
  devolver: boolean,
): string {
  return `${identificador}: el personal de ${otros.map((o) => o.nombre).join(", ")} lo aprueba su departamento. ${
    devolver ? "Su parte no cambia." : "El operativo quedará aprobado cuando aprueben todos."
  }`;
}

/**
 * El aviso tras aprobar la parte, con la jornada ya releída: «aprobado por todos» si algún operativo
 * compartido quedó completo; si no, «aprobación parcial N de M». `null`: no hay compartidos y vale
 * el aviso de siempre.
 */
export function avisoTrasAprobarParte(
  compartidos: readonly { identificador: string; aprobacionCompartida?: AprobacionCompartida | null }[],
): string | null {
  const conEstado = compartidos.filter((c) => c.aprobacionCompartida);
  const completo = conEstado.find((c) => c.aprobacionCompartida?.estado === "TODOS");
  if (completo) {
    return `✓ ${identificadorCorto(completo.identificador)} aprobado por todos los departamentos`;
  }
  const parcial = conEstado.find((c) => c.aprobacionCompartida?.estado === "PARCIAL");
  if (parcial?.aprobacionCompartida) {
    const { aprobados, total } = parcial.aprobacionCompartida;
    return `✓ Su parte aprobada · ${identificadorCorto(parcial.identificador)} queda con aprobación parcial ${aprobados} de ${total}`;
  }
  return null;
}

/**
 * ¿La sección dice «<departamento> no aportó personal en este formulario»? Desde el 2026-11-19 (aprobación
 * por persona) solo en un formulario COMPARTIDO sin personas del departamento activo. Un servidor
 * anterior no manda `compartido`: vale la regla del 2026-11-18 (aporte sin operativos).
 */
export const sinAporteDelDepartamento = (
  seccion: Pick<
    SeccionJornada,
    "compartido" | "personasDelDepartamento" | "acceso" | "totalOperativos"
  >,
): boolean =>
  seccion.compartido === undefined
    ? seccion.acceso === "APORTA" && seccion.totalOperativos === 0
    : seccion.compartido && seccion.personasDelDepartamento === 0;

/** «OCECU-001-20-NOV-2026 · Aprobación parcial · 1 de 2 · falta DMIT · Instrucción» (cierre del cuadro). */
export function textoOperativoParcial(operativo: {
  identificador: string;
  aprobados: number;
  total: number;
  /** «Aprobación parcial · 1 de 2», del servidor; sin él se arma con los números. */
  texto?: string;
  faltan: readonly string[];
}): string {
  const estado = operativo.texto ?? `Aprobación parcial · ${operativo.aprobados} de ${operativo.total}`;
  return `${operativo.identificador} · ${estado} · falta ${operativo.faltan.join(", ")}`;
}

/*
  ENTREGA UNIFICADA (2026-11-19, plan `PLAN-aprobacion-jornada-unificada.md`, prototipo
  «Aprobación de jornada — flujo completo»). El estado de cada operativo, la reapertura, las
  tarjetas de departamento, el modal único y las observaciones por envío. Todo llega calculado del
  servidor; aquí solo se dice con palabras y símbolo (regla 6).
*/

/** ¿Es una jornada reabierta? (DEVUELTO cuyo último evento fue REABRIR). */
export const esReabierta = (aprobacion: {
  estado?: EstadoAprobacion | null;
  situacion?: Situacion | null;
}): boolean => aprobacion.estado === "DEVUELTO" && aprobacion.situacion === "REABIERTA";

/** El distintivo de una jornada: el de su estado o, si se reabrió, «↺ Reabierta». */
export function distintivoDe(
  estado: EstadoAprobacion,
  situacion?: Situacion | null,
): { variante: VarianteInsignia; simbolo: string; texto: string } {
  return esReabierta({ estado, situacion })
    ? { variante: "warning", simbolo: "↺", texto: "Reabierta" }
    : DISTINTIVO_ESTADO[estado];
}

/** El distintivo del estado único de un operativo: «✓ Aprobado», «◐ Aprobación parcial · 1 de 2»… */
export const DISTINTIVO_OPERATIVO: Record<
  EstadoOperativo,
  { variante: VarianteInsignia; simbolo: string }
> = {
  APROBADO: { variante: "success", simbolo: "✓" },
  TODOS: { variante: "success", simbolo: "✓" },
  PARCIAL: { variante: "info", simbolo: "◐" },
  EN_REVISION: { variante: "info", simbolo: "⟳" },
  PENDIENTE: { variante: "warning", simbolo: "◷" },
  NO_REQUIERE: { variante: "ghost", simbolo: "—" },
};

/** Una línea del detalle de un compartido: «✓ DMIT · Instrucción · aprobó 9:21 AM». */
export function lineaDetalleOperativo(detalle: AprobacionOperativo["detalle"][number]): {
  simbolo: string;
  texto: string;
} {
  switch (detalle.estado) {
    case "APROBO":
      return {
        simbolo: "✓",
        texto: `${detalle.nombre} · aprobó${detalle.aprobadoEn ? ` ${horaQuito(detalle.aprobadoEn)}` : ""}`,
      };
    case "EN_REVISION":
      return { simbolo: "◷", texto: `${detalle.nombre} · en revisión` };
    case "NO_REQUIERE":
      return { simbolo: "—", texto: `${detalle.nombre} · no requiere aprobación` };
    case "FALTA":
      return { simbolo: "◷", texto: `${detalle.nombre} · falta` };
  }
}

/** «Validación: pendiente» / «Validación: propios medios»: el estado de transporte (decisión D1). */
export const textoValidacion = (fila: {
  estadoTransporte: EstadoTransporte;
  estadoVisible?: EstadoTransporteVisible;
  tipoTransporte?: string | null;
}): string => `Validación: ${nombreEstadoDeFila(fila).toLocaleLowerCase("es")}`;

/** Lo que dice debajo del resultado simulado: «falta X» o «X no requiere aprobación». */
export function notaDeResultado(operativo: AprobacionOperativo): string {
  if (operativo.faltan.length > 0) return `falta ${operativo.faltan.join(", ")}`;
  if (operativo.noRequieren.length > 0) {
    return `${operativo.noRequieren.join(", ")} no requiere aprobación`;
  }
  return "";
}

/** El subtítulo de la tarjeta de un departamento: «En revisión con X», «Reabierta por X»… */
export function subtituloDeJornada(resumen: ResumenDepartamento): string {
  if (!resumen.conAprobador || !resumen.estado) return "No pasa por aprobación";
  const aprobadores = listaDeNombres(resumen.aprobadores);
  switch (resumen.estado) {
    case "BORRADOR":
      return `Se enviará a ${aprobadores}`;
    case "EN_REVISION":
      return `En revisión con ${aprobadores}`;
    case "APROBADO":
      return textoAprobada(resumen.aprobadoPor, resumen.aprobadoEn, resumen.aprobadores);
    case "DEVUELTO": {
      const quien = resumen.devueltoPor ? nombreCorto(resumen.devueltoPor) : aprobadores;
      return `${esReabierta(resumen) ? "Reabierta" : "Devuelta"} por ${quien}`;
    }
  }
}

const plural = (cantidad: number, singular: string, varios: string): string =>
  `${cantidad} ${cantidad === 1 ? singular : varios}`;

/**
 * El personal de la parte: cuántas personas (distintas) en cuántos operativos, y una línea por
 * persona «7 · INECU-001 +2 · ESCOBAR MONTATIXE MARIA CRISTINA». Solo el personal propio: la parte
 * ya llega recortada al departamento.
 */
export function resumenDeParte(parte: ParteDelDepartamento): {
  personas: number;
  operativos: number;
  lineas: { clave: number; texto: string }[];
} {
  const personas = new Set(parte.asignaciones.map((a) => a.funcionarioId)).size;
  const operativos =
    parte.operativos ??
    new Set(parte.asignaciones.map((a) => a.identificadorCorto ?? identificadorCorto(a.identificador)))
      .size;
  return {
    personas,
    operativos,
    lineas: parte.asignaciones.map((a) => ({
      clave: a.asignacionId,
      texto: [
        a.formularioNumero,
        a.identificadorCorto ?? identificadorCorto(a.identificador),
        a.nombre,
      ]
        .filter((parteDelTexto) => parteDelTexto !== undefined && parteDelTexto !== "")
        .join(" · "),
    })),
  };
}

/** «Personal de DMIT · Instrucción · 2 personas en 1 operativo». */
export const rotuloPersonalDeParte = (
  departamentoNombre: string,
  personas: number,
  operativos: number,
): string =>
  `Personal de ${departamentoNombre} · ${plural(personas, "persona", "personas")} en ${plural(
    operativos,
    "operativo",
    "operativos",
  )}`;

/** «2 operativos editados: OCF-001, OCECU-001» o «Sin cambios desde la reapertura». */
export function textoEditados(editados: readonly OperativoEditado[], reabierta: boolean): string {
  if (editados.length === 0) {
    return `Sin cambios desde la ${reabierta ? "reapertura" : "devolución"}`;
  }
  return `${plural(editados.length, "operativo editado", "operativos editados")}: ${editados
    .map((e) => e.identificadorCorto || identificadorCorto(e.identificador))
    .join(", ")}`;
}

/*
  REVISIONES RESUELTAS (2026-11-19, prototipos «Columna Personal y observaciones» y «Revisión
  resuelta»). Toda observación resuelta —del envío en curso o de uno anterior— se pliega en el chip
  «✓ N revisiones resueltas»; las abiertas se ven siempre.
*/

/** «✓ 1 revisión resuelta» / «✓ 3 revisiones resueltas». */
export const textoRevisionesResueltas = (cantidad: number): string =>
  `✓ ${plural(cantidad, "revisión resuelta", "revisiones resueltas")}`;

/** Las resueltas por envío (las sin envío, al final) y, dentro de cada uno, por fecha. */
export function ordenarResueltas(observaciones: readonly ObservacionRevision[]): ObservacionRevision[] {
  return [...observaciones].sort(
    (a, b) =>
      (a.envio ?? Number.MAX_SAFE_INTEGER) - (b.envio ?? Number.MAX_SAFE_INTEGER) ||
      a.creadaEn.localeCompare(b.creadaEn),
  );
}

/** «Navarrete Jungal Franklin Fernando» → «Navarrete» (los nombres llegan con el apellido primero). */
export function apellidoDe(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? "";
}

/** «19/11 9:21 AM · envío 1» (hora de Quito); sin envío (servidor anterior), solo la fecha. */
export function lineaRevisionResuelta(observacion: ObservacionRevision): string {
  const fecha = momentoCorto(observacion.creadaEn);
  return observacion.envio !== undefined ? `${fecha} · envío ${observacion.envio}` : fecha;
}

/** La cita del panel «Estado de la jornada» (2026-12-08): la observación general o el motivo de reapertura, con su autor. */
export type CitaAprobador = {
  rotulo: string;
  texto: string;
  momento: string | null;
  /** El mensaje de la alerta que repite, si repite una. */
  relacionadaCon: string | null;
};

/** La cita que corresponde al estado, o `null`. Reabierta: el motivo; devuelta: la observación general. */
export const citaDelAprobador = (aprobacion: EstadoAprobacionVista): Omit<CitaAprobador, "relacionadaCon"> | null => {
  if (esReabierta(aprobacion) && (aprobacion.motivo || aprobacion.general)) {
    return {
      rotulo: `Motivo de reapertura · ${aprobacion.motivo?.autor ?? aprobacion.general?.autor}:`,
      texto: aprobacion.motivo?.texto ?? aprobacion.general?.texto ?? "",
      momento: aprobacion.motivo?.momento ?? aprobacion.general?.creadaEn ?? null,
    };
  }
  if (aprobacion.estado === "DEVUELTO" && aprobacion.general) {
    return {
      rotulo: `Observación general de ${aprobacion.general.autor}`,
      texto: aprobacion.general.texto,
      momento: aprobacion.general.creadaEn,
    };
  }
  return null;
};

/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Roles de Auth central
 * Archivo: rolesAuth.util.ts
 * Responsabilidad: Reglas puras del alta de correspondencias y de la separación de funciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * El servidor decide (valida el id contra Auth y rechaza que alguien apruebe lo que él mismo
 * envió); aquí solo se arma lo que la pantalla dice antes de preguntar. Los textos del veredicto del id son los del prototipo «Roles de Auth».
 *
 * SIN FECHA DE CREACIÓN (2026-11-13): la lista sale de `GET /roles/bySubsystem` del API de Auth,
 * que entrega solo `{ id, name }`. El orden (más nuevo primero) lo da el id.
 */

import type { RolDepartamental } from "../config/env.ts";
import type {
  RolDisponibleAuth,
  VerificacionIdAuth,
} from "../interfaces/RolAuth.ts";

/**
 * El Aprobador de cada departamento que llena el cuadro (2026-11-13): un rol propio con el
 * departamento fijo, como el servidor (`DEPARTAMENTO_QUE_APRUEBA` de `catalogo-roles.ts`).
 */
const APROBADOR_DE: Partial<Record<RolDepartamental, RolDepartamental>> = {
  DMIP_OPERATIVOS: "APROBADOR_DMIP_OPERATIVOS",
  DMIP_INSPECCIONES: "APROBADOR_DMIP_INSPECCIONES",
  DMIT_INSTRUCTOR: "APROBADOR_DMIT_INSTRUCCION",
};

/** El mensaje cuando Auth no se pudo leer; el detalle técnico queda en el registro del servidor. */
export const MOTIVO_SIN_AUTH =
  "No se pudo leer la lista de roles de Auth central. Ingrese el id manualmente o pida a soporte que revise la conexión.";

/** «126 · Transporte - Aprobador Operativos»: una opción del combo. */
export const textoRolDisponible = (rol: RolDisponibleAuth): string =>
  `${rol.id} · ${rol.nombre}`;

const sinTildes = (valor: string) =>
  valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** La palabra del nombre de Auth que nombra a cada rol del cuadro. */
const PALABRA_ROL: Record<string, RolDepartamental> = {
  operativos: "DMIP_OPERATIVOS",
  inspeccion: "DMIP_INSPECCIONES",
  inspecciones: "DMIP_INSPECCIONES",
  instructor: "DMIT_INSTRUCTOR",
  instructores: "DMIT_INSTRUCTOR",
  instruccion: "DMIT_INSTRUCTOR",
  daf: "DAF",
  director: "DIRECTOR",
  administrador: "ADMINISTRADOR_DMIP",
};

/**
 * EL ROL DEL CUADRO QUE SUGIERE EL NOMBRE DE AUTH (2026-11-13). Tras el prefijo («Transporte - »)
 * y sin las siglas DMIP/DMIT, debe quedar UNA palabra conocida, con «Aprobador» delante si lo es:
 * «Aprobador Operativos» → Aprobador · DMIP · Unidad de Operativos; «Aprobador Inspeccion» →
 * Aprobador · DMIP · Inspecciones; «Aprobador Instruccion» → Aprobador · DMIT · Instrucción;
 * «DMIP Inspeccion» → DMIP · Inspecciones. Cualquier otra cosa («Operativos Conductor») no sugiere
 * nada: elige el administrador. Es solo una sugerencia; el rol se puede cambiar antes de guardar.
 */
export const sugerirRolDelCuadro = (
  nombreAuth: string,
): RolDepartamental | null => {
  const separador = nombreAuth.indexOf(" - ");
  const resto = separador >= 0 ? nombreAuth.slice(separador + 3) : nombreAuth;
  const palabras = sinTildes(resto)
    .split(/\s+/)
    .filter((palabra) => palabra && palabra !== "dmip" && palabra !== "dmit");
  const aprobador = palabras[0] === "aprobador";
  const resto2 = aprobador ? palabras.slice(1) : palabras;
  if (resto2.length !== 1) return null;
  const rol = PALABRA_ROL[resto2[0]];
  if (!rol) return null;
  if (!aprobador) return rol;
  return APROBADOR_DE[rol] ?? null;
};

/** Filtro del combo: por id o por nombre, sin tildes ni mayúsculas. */
export const filtrarDisponibles = (
  roles: RolDisponibleAuth[],
  texto: string,
): RolDisponibleAuth[] => {
  const buscado = sinTildes(texto.trim());
  if (!buscado) return roles;
  return roles.filter(
    (rol) =>
      String(rol.id).includes(buscado) ||
      sinTildes(rol.nombre).includes(buscado),
  );
};

/** Lo que se dice junto al id escrito a mano. `error` impide guardar; `aviso`, no. */
export type MensajeVerificacion =
  | { tipo: "ok"; texto: string; nombre: string }
  | { tipo: "error"; texto: string }
  | { tipo: "aviso"; texto: string };

export const mensajeVerificacion = (
  verificacion: VerificacionIdAuth,
  nombreDe: (rol: RolDepartamental) => string,
): MensajeVerificacion => {
  switch (verificacion.estado) {
    case "disponible":
      return {
        tipo: "ok",
        texto: `Encontrado en Auth: ${verificacion.nombre}.`,
        nombre: verificacion.nombre,
      };
    case "registrado":
      return {
        tipo: "error",
        texto: `Este id ya está registrado como ${nombreDe(verificacion.rol)} («${verificacion.nombre}»). Edite esa fila en lugar de crear otra.`,
      };
    case "inexistente":
      return {
        tipo: "error",
        texto:
          "No existe ningún rol con ese id en Auth central. Revise el número.",
      };
    case "otro-modulo":
      return {
        tipo: "error",
        texto: `Ese id es «${verificacion.nombre}», de otro subsistema de Auth: no es un rol de SIGOC.`,
      };
    case "sin-prefijo":
      return {
        tipo: "error",
        texto: `Ese id es «${verificacion.nombre}»: su nombre no lleva el prefijo de los roles de Transporte.`,
      };
    case "sin-auth":
      // Sin Auth no se puede comprobar: se deja guardar y el servidor tiene la última palabra.
      return { tipo: "aviso", texto: verificacion.motivo };
  }
};

/**
 * SEPARACIÓN DE FUNCIONES. Una cuenta con el rol de un departamento Y el Aprobador de ese mismo
 * departamento llenaría y aprobaría su propia jornada. El servidor no deja aprobar lo que la misma
 * persona envió; esto lo avisa antes, en Cuentas. Desde el 2026-11-13 una cuenta puede aprobar
 * varios departamentos: devuelve TODOS los que llena y aprueba, en el orden de sus roles.
 */
export const llenaYAprueba = (
  roles: readonly RolDepartamental[],
  departamentoQueAprueba: (rol: RolDepartamental) => RolDepartamental | null,
): RolDepartamental[] =>
  roles
    .map(departamentoQueAprueba)
    .filter(
      (departamento): departamento is RolDepartamental =>
        departamento !== null && roles.includes(departamento),
    );

/** El texto del aviso «Llena y aprueba», con el nombre del departamento. */
export const textoLlenaYAprueba = (departamento: string): string =>
  `Llena y aprueba: la cuenta tiene el rol de ${departamento} y además lo aprueba. No podrá aprobar una jornada que haya enviado desde esta misma cuenta; la debe aprobar otro Aprobador del departamento.`;

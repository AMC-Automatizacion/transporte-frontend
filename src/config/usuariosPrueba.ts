/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Usuarios de prueba (mientras no exista login real)
 * Archivo: usuariosPrueba.ts
 * Responsabilidad: Catálogo de perfiles simulados para cambiar de rol desde la interfaz.
 *                  TEMPORAL: eliminar cuando el microservicio de identidad esté operativo.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-04
 */

import { rolUser } from "./env";
import type { User } from "../interfaces/User";

export type UsuarioPrueba = Pick<
  User,
  "userid" | "usuFullName" | "usuEmail" | "rolCode" | "rolName"
>;

/**
 * Clave de almacenamiento del perfil activo.
 *
 * Vive aquí y no en `UserProvider` porque la comparten dos piezas que no se conocen
 * entre sí: el proveedor, que la escribe al cambiar de perfil, y `httpClient`, que la
 * lee para enviar la cabecera de identidad provisional. Duplicar la cadena habría
 * dejado dos verdades que se separan en cuanto una cambie.
 *
 * TEMPORAL: desaparece con este archivo cuando llegue la identidad real.
 */
export const CLAVE_USUARIO_PRUEBA = "usuarioPruebaId";

/** Un perfil representativo por rol. Ver docs/FASE2-documentacion-funcional.md §4.1. */
export const USUARIOS_PRUEBA: UsuarioPrueba[] = [
  {
    userid: 1,
    usuFullName: "Asistente de Operativos",
    usuEmail: "dmip.operativos@amc.gob.ec",
    rolCode: rolUser.rolDmipOperativos,
    rolName: "DMIP · Operativos",
  },
  {
    userid: 2,
    usuFullName: "Asistente de Inspecciones",
    usuEmail: "dmip.inspecciones@amc.gob.ec",
    rolCode: rolUser.rolDmipInspecciones,
    rolName: "DMIP · Inspecciones",
  },
  {
    userid: 3,
    usuFullName: "Responsable de Instrucción",
    usuEmail: "dmit.instruccion@amc.gob.ec",
    rolCode: rolUser.rolDmitInstructor,
    rolName: "DMIT · Instrucción",
  },
  {
    userid: 4,
    usuFullName: "Analista de Transportes",
    usuEmail: "daf.transportes@amc.gob.ec",
    rolCode: rolUser.rolDaf,
    rolName: "DAF · Transportes",
  },
  {
    userid: 5,
    usuFullName: "Dirección",
    usuEmail: "direccion@amc.gob.ec",
    rolCode: rolUser.rolDirector,
    rolName: "Dirección",
  },
  {
    userid: 6,
    usuFullName: "Administrador del sistema",
    usuEmail: "administrador@amc.gob.ec",
    rolCode: rolUser.rolAdministrador,
    rolName: "Administrador",
  },
  {
    userid: 7,
    usuFullName: "Funcionario de campo",
    usuEmail: "funcionario@amc.gob.ec",
    rolCode: rolUser.rolFuncionario,
    rolName: "Funcionario de campo",
  },
];

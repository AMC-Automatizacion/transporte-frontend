/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capturas y test visual
 * Archivo: sesion.ts
 * Responsabilidad: Firmar una sesión de prueba para recorrer las pantallas con Playwright.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * La firma el CONTENEDOR del backend (`transporte-app`) con su propio `SESSION_JWT_SECRET`, igual
 * que las pruebas de integración (`transporte-backend/test/identidad-de-prueba.ts`): el secreto no
 * sale del contenedor ni se escribe en ningún archivo. El usuario 14 de la base local tiene los
 * roles de Dirección, los tres departamentales, la DAF y el Administrador DMIP, así que abre casi
 * todas las pantallas.
 */
import { execFileSync } from "node:child_process";

const USUARIO = {
  usuarioId: 14,
  roles: ["DIRECTOR", "ADMINISTRADOR_DMIP", "DMIP_OPERATIVOS", "DMIP_INSPECCIONES", "DAF", "DMIT_INSTRUCTOR"],
  nombre: "Usuario de capturas",
  funcionarioId: null,
  tokenAuth: null,
};

/** El usuario de Auth de la cuenta, leído de la base local (no se escribe en el repositorio). */
const usuarioAuth = (): string =>
  execFileSync(
    "docker",
    ["exec", "transportedb", "psql", "-U", "postgres", "-d", "transportedb", "-tAc",
      `SELECT usua_identificador_ad FROM t_usuario WHERE usua_id = ${USUARIO.usuarioId}`],
    { encoding: "utf8" },
  ).trim();

const programa = (auth: string) => `
const { appConfig } = require("./dist/config/app.config");
const { firmarSesion } = require("./dist/common/auth/token-sesion");
process.stdout.write(appConfig.sesion.cookie.nombre + "\\n" + firmarSesion(${JSON.stringify({ ...USUARIO, usuarioAuth: auth })}));
`;

/** Nombre y valor de la cookie de sesión, firmados por el backend local. */
export const firmarSesionDePrueba = (): { nombre: string; valor: string } => {
  const salida = execFileSync("docker", ["exec", "transporte-app", "node", "-e", programa(usuarioAuth())], {
    encoding: "utf8",
    env: { ...process.env, MSYS_NO_PATHCONV: "1" },
  });
  const [nombre, valor] = salida.trim().split("\n");
  return { nombre, valor };
};

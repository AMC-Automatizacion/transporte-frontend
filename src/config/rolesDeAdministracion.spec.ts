/**
 * Microservicio: transporte
 * Módulo: Cuadro de Colores
 * Feature: Autorización de pantallas
 * Archivo: rolesDeAdministracion.spec.ts
 * Responsabilidad: Fijar el alcance del super-administrador y de las pantallas sensibles.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-01 · reescrita el 2026-09-10
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES LA GEMELA DE `roles-administracion.spec.ts` DEL SERVIDOR, Y HACE FALTA APARTE.
 *
 * Aquélla recorre los `@Roles` de los controladores; ésta recorre `pantallas` y
 * `shellNavigationItems`. Son dos listas distintas que tienen que decir lo mismo: el
 * servidor decide quién puede, el frontend decide qué se ofrece, y una pantalla ofrecida
 * a quien el servidor rechazará es un 403 en la cara del usuario.
 *
 * `ADMINISTRADOR` SE REVIVIÓ EL 2026-09-10 como administrador GENERAL. Estuvo retirado y
 * vacío desde el 2026-09-01; el negocio revirtió esa decisión: ahora abre **todo** el
 * módulo de administración —y solo eso—. Esta prueba vigila las dos mitades: que las abra
 * todas, y que no se cuele en una pantalla operativa o departamental que no le toca.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { describe, expect, it } from "vitest";

import type { RolDepartamental } from "./env.ts";
import { shellNavigationItems, type NavigationItem } from "./navigation.ts";
import { pantallas } from "./routes.tsx";

/** El super-administrador general: abre todo lo de administración, nada más. */
const SUPER: RolDepartamental = "ADMINISTRADOR";

/** Las rutas del módulo de administración cuelgan de `administracion/`. */
const esRutaAdmin = (path: string): boolean => path.startsWith("administracion/");

/** Recoge las rutas del menú (padres e hijas) que ofrecen un rol. */
const rutasDeMenuQueOfrecen = (rol: RolDepartamental): string[] => {
  const rutas: string[] = [];
  const recorrer = (entradas: NavigationItem[]): void => {
    for (const entrada of entradas) {
      if (entrada.allowedRoles?.includes(rol)) rutas.push(entrada.path);
      if (entrada.children) recorrer(entrada.children);
    }
  };
  recorrer(shellNavigationItems);
  return rutas;
};

describe("el super-administrador general", () => {
  it("abre TODAS las pantallas de administración", () => {
    const admin = pantallas.filter((pantalla) => esRutaAdmin(pantalla.path));

    // Si esto fuera cero, la prueba pasaría sin comprobar nada.
    expect(admin.length).toBeGreaterThan(4);

    const sinSuper = admin
      .filter(
        (pantalla) =>
          !(pantalla.roles as readonly RolDepartamental[]).includes(SUPER),
      )
      .map((pantalla) => pantalla.path);

    expect(sinSuper).toEqual([]);
  });

  it("no abre ninguna pantalla que no sea de administración", () => {
    const intrusas = pantallas
      .filter((pantalla) => !esRutaAdmin(pantalla.path))
      .filter((pantalla) =>
        (pantalla.roles as readonly RolDepartamental[]).includes(SUPER),
      )
      .map((pantalla) => pantalla.path);

    expect(intrusas).toEqual([]);
  });

  it("en el menú aparece solo en administración —el grupo y sus hijas—", () => {
    const rutas = rutasDeMenuQueOfrecen(SUPER);

    // El grupo padre `administracion` cuenta; el resto tiene que ser ruta de administración.
    const fuera = rutas.filter(
      (path) => path !== "administracion" && !esRutaAdmin(path),
    );

    expect(fuera).toEqual([]);
    // Y sí ofrece las de administración: al menos las cuentas del cuadro.
    expect(rutas).toContain("administracion/usuarios");
  });
});

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * P-07 «PERSONAL Y DISPONIBILIDAD» LA ABRE UN CONJUNTO ACOTADO.
 *
 * Es la pantalla que devuelve **cédulas, teléfonos y motivos de ausencia**, y el motivo
 * puede describir una condición de salud. Su lista de roles ha cambiado varias veces, y
 * cada cambio se hizo tocando un arreglo que nadie vigilaba.
 *
 * La abren los dos administradores con personal a cargo —`ADMINISTRADOR_DMIP` y
 * `ADMINISTRADOR_DMIT`— y el super-administrador general. Quién entra lo dice esta lista;
 * qué ve cada uno lo acota el servidor por dirección, fila por fila. `ADMINISTRADOR_DAF` no
 * entra: la DAF tiene gente pero no tiene área, así que no hay ficha suya que crear aquí.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
describe("la pantalla de personal", () => {
  const RUTA = "administracion/personal";
  const ESPERADOS: RolDepartamental[] = [
    "ADMINISTRADOR",
    "ADMINISTRADOR_DMIP",
    "ADMINISTRADOR_DMIT",
  ];

  it("la abren los dos administradores con personal a cargo, más el general", () => {
    const pantalla = pantallas.find((una) => una.path === RUTA);

    expect(pantalla).toBeDefined();
    expect(pantalla!.roles).toEqual(ESPERADOS);
  });

  /**
   * ES LA QUE DISCRIMINA. La anterior pasaría con un menú que la ofreciera a media
   * institución: quien la ve ofrecida y no puede entrar recibe un rebote sin explicación.
   */
  it("y el menú la ofrece a esos mismos", () => {
    const ofrecidaA: string[] = [];

    const recorrer = (entradas: NavigationItem[]): void => {
      for (const entrada of entradas) {
        if (entrada.path === RUTA) {
          ofrecidaA.push(...(entrada.allowedRoles ?? []));
        }
        if (entrada.children) recorrer(entrada.children);
      }
    };

    recorrer(shellNavigationItems);

    expect(ofrecidaA).toEqual(ESPERADOS);
  });
});

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LAS DOS PANTALLAS DE LA FLOTA. Reparto vigente desde el 2026-09-10.
 *
 * «Conductores y vehículos» y «Mantenimiento de vehículos» las abren el administrador de
 * Vehículos (`ADMINISTRADOR_DAF`), la DAF operativa (`DAF`) y el super-administrador
 * general (`ADMINISTRADOR`). El negocio devolvió la flota a la DAF operativa —que además
 * gestiona conductores y vehículos— y sumó al administrador general.
 *
 * SE COMPRUEBAN LAS DOS RUTAS Y LAS DOS ENTRADAS DE MENÚ, que se declaran por separado y
 * pueden separarse: quien ve una entrada que la ruta no admite rebota sin explicación.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
describe("las dos pantallas de la flota", () => {
  const RUTAS = ["administracion/flota", "administracion/mantenimiento"];
  const ESPERADOS: RolDepartamental[] = [
    "ADMINISTRADOR",
    "ADMINISTRADOR_DAF",
    "DAF",
  ];

  it.each(RUTAS)("%s la abren el general, el de la DAF y la DAF operativa", (ruta) => {
    const pantalla = pantallas.find((una) => una.path === ruta);

    expect(pantalla).toBeDefined();
    expect(pantalla!.roles).toEqual(ESPERADOS);
  });

  it.each(RUTAS)("%s el menú la ofrece a esos mismos", (ruta) => {
    const ofrecidaA: string[] = [];

    const recorrer = (entradas: NavigationItem[]): void => {
      for (const entrada of entradas) {
        if (entrada.path === ruta) {
          ofrecidaA.push(...(entrada.allowedRoles ?? []));
        }
        if (entrada.children) recorrer(entrada.children);
      }
    };

    recorrer(shellNavigationItems);

    expect(ofrecidaA).toEqual(ESPERADOS);
  });
});

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * «VENTANAS Y PARÁMETROS» LA ABRE TAMBIÉN EL ADMINISTRADOR_DMIT, DESDE EL 2026-09-16.
 *
 * La pantalla es de la administración general (ventanas de carga + umbrales de política),
 * pero el DMIT entra por UNA cosa: las ventanas horarias de los turnos de la cobertura de
 * Instrucción. El servidor le filtra los parámetros a esos cuatro y la pantalla le oculta
 * la sección de ventanas de carga. Que aparezca en la ruta y el menú es deliberado, y esta
 * prueba obliga a que quede escrito.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
describe("ventanas y parámetros", () => {
  const RUTA = "administracion/ventanas";
  const ESPERADOS: RolDepartamental[] = [
    "ADMINISTRADOR",
    "ADMINISTRADOR_DMIP",
    "ADMINISTRADOR_DMIT",
  ];

  it("la abren el general, el DMIP y el DMIT", () => {
    const pantalla = pantallas.find((una) => una.path === RUTA);

    expect(pantalla).toBeDefined();
    expect(pantalla!.roles).toEqual(ESPERADOS);
  });

  it("y el menú la ofrece a esos mismos", () => {
    const ofrecidaA: string[] = [];

    const recorrer = (entradas: NavigationItem[]): void => {
      for (const entrada of entradas) {
        if (entrada.path === RUTA) {
          ofrecidaA.push(...(entrada.allowedRoles ?? []));
        }
        if (entrada.children) recorrer(entrada.children);
      }
    };

    recorrer(shellNavigationItems);

    expect(ofrecidaA).toEqual(ESPERADOS);
  });
});

/**
 * Microservicio: transporte
 * Módulo: Cuadro de Colores
 * Feature: Autorización de pantallas
 * Archivo: rolesDeAdministracion.spec.ts
 * Responsabilidad: Fijar que el rol de administración retirado no abra ninguna pantalla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-01
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES LA GEMELA DE `roles-administracion.spec.ts` DEL SERVIDOR, Y HACE FALTA APARTE.
 *
 * Aquélla recorre los `@Roles` de los controladores; ésta recorre `pantallas` y
 * `shellNavigationItems`. Son dos listas distintas que tienen que decir lo mismo: el
 * servidor decide quién puede, el frontend decide qué se ofrece, y una pantalla ofrecida
 * a quien el servidor rechazará es un 403 en la cara del usuario.
 *
 * `ADMINISTRADOR` quedó vacío el 2026-09-01: sus cuentas pasaron a `ADMINISTRADOR_DMIP` y
 * el valor sobrevive solo porque PostgreSQL no admite retirar un valor de un enumerado.
 * Devolvérselo a una pantalla no rompería nada visible —nadie tiene ya ese rol—, y por eso
 * conviene que falle aquí en vez de descubrirse el día que alguien vuelva a asignarlo.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { describe, expect, it } from "vitest";

import type { RolDepartamental } from "./env.ts";
import { shellNavigationItems, type NavigationItem } from "./navigation.ts";
import { pantallas } from "./routes.tsx";

/** El rol que existe, se sabe nombrar, y no debe abrir nada. */
const RETIRADO: RolDepartamental = "ADMINISTRADOR";

describe("el rol de administración retirado", () => {
  it("no abre ninguna pantalla", () => {
    /*
     * SE ENSANCHA EL TIPO A PROPÓSITO. `pantallas` no lleva anotación, así que TypeScript
     * infiere para cada `roles` la unión exacta de los literales que hay escritos hoy —y
     * como `ADMINISTRADOR` ya no está en ninguno, `includes` lo rechaza con
     * «not assignable to parameter of type never» y el `tsc -b` no compila.
     *
     * Que el compilador lo sepa es una garantía extra, no un sustituto: se apoya en la
     * inferencia de un literal y desaparecería en cuanto alguien anotara `pantallas` con
     * `RolDepartamental[]`, que es un cambio razonable y silencioso. La comprobación en
     * ejecución sobrevive a eso.
     */
    const infractoras = pantallas
      .filter((pantalla) =>
        (pantalla.roles as readonly RolDepartamental[]).includes(RETIRADO),
      )
      .map((pantalla) => pantalla.path);

    // Si esto fuera cero, la prueba pasaría sin comprobar nada.
    expect(pantallas.length).toBeGreaterThan(10);
    expect(infractoras).toEqual([]);
  });

  it("no aparece en ninguna entrada del menú, ni en las anidadas", () => {
    const infractoras: string[] = [];

    const recorrer = (entradas: NavigationItem[]): void => {
      for (const entrada of entradas) {
        if (entrada.allowedRoles?.includes(RETIRADO)) {
          infractoras.push(entrada.id);
        }
        if (entrada.children) recorrer(entrada.children);
      }
    };

    recorrer(shellNavigationItems);

    expect(infractoras).toEqual([]);
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * LA OTRA MITAD SE MUDÓ AL SERVIDOR EL 2026-09-01, Y SE DICE DÓNDE.
   *
   * Aquí se afirmaba que `ADMINISTRADOR` no estuviera en `ROLES_ASIGNABLES` y que
   * `NOMBRE_ROL` supiera nombrarlo. Las dos constantes eran del frontend, y el negocio
   * decidió que **ningún rol esté escrito en el navegador**: ahora el catálogo llega de
   * `GET /administracion/roles` y esas dos afirmaciones viven en
   * `common/roles/catalogo-roles.spec.ts`, junto a la fuente.
   *
   * NO SE SUSTITUYEN POR UNA VERSIÓN LOCAL. Comprobar aquí lo que el servidor decide
   * exigiría un doble, y un doble solo demuestra que el doble coincide consigo mismo.
   * Lo que esta prueba sigue vigilando es lo suyo: las rutas y el menú.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
});

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * P-07 «PERSONAL Y DISPONIBILIDAD» LA ABRE UN SOLO ROL. Decidido el 2026-09-01.
 *
 * Es la pantalla que devuelve **cédulas, teléfonos y motivos de ausencia**, y el motivo
 * puede describir una condición de salud. Su lista de roles ha cambiado tres veces en
 * seis días —exclusiva del administrador, abierta a los tres departamentos por PER-09,
 * abierta a los tres administradores, y de vuelta a uno—, y cada cambio se hizo tocando
 * un arreglo que nadie vigilaba.
 *
 * Esta prueba no impide cambiarla: obliga a que cambiarla sea deliberado. Un rol de más
 * aquí no rompe nada visible; entrega datos personales a quien no debía verlos.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
describe("la pantalla de personal", () => {
  const RUTA = "administracion/personal";

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * LA ABREN LOS DOS ADMINISTRADORES CON PERSONAL A CARGO. 2026-09-01, tarde.
   *
   * Es el tercer movimiento de este `roles` en un día, y conviene tener la historia entera
   * para no deshacer una decisión creyendo que se corrige un descuido:
   *
   *   · Por la mañana: los tres roles departamentales, que consultaban el maestro.
   *   · Ese mismo día: solo `ADMINISTRADOR_DMIP`.
   *   · Ahora: entra `ADMINISTRADOR_DMIT`, porque el personal de Instrucción es suyo.
   *
   * ABRIR LA RUTA NO ENSEÑA EL PERSONAL DE NADIE. Quién entra lo dice esta lista; qué ve
   * cada uno lo acota el servidor por dirección, fila por fila. `ADMINISTRADOR_DAF` no
   * entra: la DAF tiene gente pero no tiene área, así que no hay ficha suya que crear aquí.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("la abren los dos administradores con personal a cargo", () => {
    const pantalla = pantallas.find((una) => una.path === RUTA);

    expect(pantalla).toBeDefined();
    expect(pantalla!.roles).toEqual([
      "ADMINISTRADOR_DMIP",
      "ADMINISTRADOR_DMIT",
    ]);
  });

  /**
   * ES LA QUE DISCRIMINA. La anterior pasaría con un menú que la ofreciera a media
   * institución: quien la ve ofrecida y no puede entrar recibe un rebote sin explicación,
   * y quien la ve ofrecida y **sí** puede entrar sin que la ruta lo esperara es peor.
   */
  it("y el menú no la ofrece a nadie más", () => {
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

    expect(ofrecidaA).toEqual(["ADMINISTRADOR_DMIP", "ADMINISTRADOR_DMIT"]);
  });
});

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LAS DOS PANTALLAS DE LA FLOTA LAS ABRE UN SOLO ROL. Decidido el 2026-09-01.
 *
 * «Conductores y vehículos» y «Mantenimiento de vehículos» pasan a `ADMINISTRADOR_DAF`,
 * y es el **primer trabajo real del reparto** de la administración: dos de los tres
 * administradores se crearon esa mañana sin ningún acceso.
 *
 * SALEN DOS ROLES, Y NO ES LO MISMO PERDER CADA UNO. `ADMINISTRADOR_DMIP` administraba
 * la flota entera; el `DAF` operativo podía además parar un vehículo desde
 * mantenimiento, y desde ahora lo pide al administrador. La regla RN-DAF-05 no cambia y
 * la DAF **sigue viendo** el vehículo parado: el estado viaja en `GET /transporte/
 * vehiculos`, que es otro controlador. Lo que se cerró es el camino de escritura.
 *
 * SE COMPRUEBAN LAS DOS RUTAS Y LAS DOS ENTRADAS DE MENÚ, que se declaran por separado y
 * pueden separarse: quien ve una entrada que la ruta no admite rebota sin explicación.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
describe("las dos pantallas de la flota", () => {
  const RUTAS = ["administracion/flota", "administracion/mantenimiento"];

  it.each(RUTAS)("%s la abre solo el administrador de la DAF", (ruta) => {
    const pantalla = pantallas.find((una) => una.path === ruta);

    expect(pantalla).toBeDefined();
    expect(pantalla!.roles).toEqual(["ADMINISTRADOR_DAF"]);
  });

  /**
   * ES LA QUE DISCRIMINA. La anterior pasaría con un menú que las siguiera ofreciendo al
   * DMIP o a la DAF operativa, que es justo de donde vienen: los dos las tenían ayer.
   */
  it.each(RUTAS)("%s tampoco se ofrece en el menú a nadie más", (ruta) => {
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

    expect(ofrecidaA).toEqual(["ADMINISTRADOR_DAF"]);
  });
});

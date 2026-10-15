/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Cajón lateral estándar
 * Archivo: cajonEstandar.spec.ts
 * Responsabilidad: Fallar si el cajón estándar se vuelve a fragmentar: anchos fuera de lg|md,
 *                  versalita o pie propio en un cajón, `MarcoModal` para un formulario, o el regreso
 *                  de `ModalExito` / `PieDrawer`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-15
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES LA PRUEBA GUARDIÁN DEL PLAN «drawer-estandar» (bloque 4). TypeScript ya rechaza un ancho o
 * una propiedad que `DrawerLateral` no declara; esto vigila lo que el tipo no ve:
 *
 *   · que nadie vuelva a declarar un ancho propio (p. ej. con un `as`), ni pase `antetitulo`,
 *     `marca` o `pie`, ni ponga `uppercase` en el título o el subtítulo del cajón;
 *   · que `MarcoModal` quede para las confirmaciones y decisiones cortas de D2;
 *   · que `ModalExito` y `PieDrawer` no reaparezcan: el éxito es un aviso breve (`AvisoEfimero`)
 *     y el pie lo arma `DrawerLateral`.
 *
 * Un caso nuevo de `MarcoModal` se decide (¿es de verdad una confirmación?) y se suma a la lista.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";

import { describe, expect, it } from "vitest";

// Vitest corre desde la raíz del proyecto (`import.meta.url` no es `file:` en jsdom).
const RAIZ = join(process.cwd(), "src") + sep;

/** Todos los `.ts`/`.tsx` de `src/` salvo las pruebas. */
const archivos = (carpeta: string): string[] =>
  readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return /\.tsx?$/.test(ruta) && !ruta.includes(".spec.") ? [ruta] : [];
  });

const relativa = (ruta: string) => ruta.slice(RAIZ.length).split(sep).join("/");

const FUENTES = archivos(RAIZ).map((ruta) => ({
  ruta: relativa(ruta),
  texto: readFileSync(ruta, "utf8"),
}));

/**
 * Las etiquetas de apertura `<Componente …>` de un archivo, con sus atributos. Recorre llaves y
 * comillas para no cortar en el `>` de una flecha (`() => …`) dentro de un atributo.
 */
const etiquetas = (texto: string, componente: string): string[] => {
  const encontradas: string[] = [];
  const inicio = new RegExp(`<${componente}\\b`, "g");
  let coincidencia: RegExpExecArray | null;
  while ((coincidencia = inicio.exec(texto))) {
    let profundidad = 0;
    let comilla: string | null = null;
    let fin = coincidencia.index + coincidencia[0].length;
    for (; fin < texto.length; fin += 1) {
      const caracter = texto[fin];
      if (comilla) {
        if (caracter === comilla) comilla = null;
      } else if (caracter === '"' || caracter === "'" || caracter === "`") {
        comilla = caracter;
      } else if (caracter === "{") {
        profundidad += 1;
      } else if (caracter === "}") {
        profundidad -= 1;
      } else if (caracter === ">" && profundidad === 0) {
        break;
      }
    }
    encontradas.push(texto.slice(coincidencia.index, fin));
  }
  return encontradas;
};

/** Los únicos que siguen siendo `MarcoModal` (D2): confirmaciones y decisiones cortas. */
const MARCO_MODAL_PERMITIDO = [
  "components/common/ModalConfirmacion.tsx",
  "components/personal/ModalBajaConMotivo.tsx",
  "components/personal/ModalReactivarFicha.tsx",
  "components/transporte/planificar/ModalCandidatos.tsx",
  "components/transporte/planificar/PasoAsignar.tsx",
];

describe("Cajón lateral estándar", () => {
  const cajones = FUENTES.flatMap(({ ruta, texto }) =>
    etiquetas(texto, "DrawerLateral").map((etiqueta) => ({ ruta, etiqueta })),
  );

  it("hay cajones que vigilar (la búsqueda no se quedó vacía)", () => {
    expect(cajones.length).toBeGreaterThan(10);
  });

  it("todo cajón es lg o md", () => {
    const fuera = cajones
      .map(({ ruta, etiqueta }) => ({ ruta, ancho: /\bancho=(?:"([^"]*)"|\{)/.exec(etiqueta) }))
      .filter(({ ancho }) => ancho && ancho[1] !== "lg" && ancho[1] !== "md")
      .map(({ ruta, ancho }) => `${ruta}: ancho=${ancho?.[1] ?? "{…}"}`);
    expect(fuera).toEqual([]);
  });

  it("ningún cajón lleva versalita, distintivo ni pie propios", () => {
    const fuera = cajones
      .filter(({ etiqueta }) => /\b(antetitulo|marca|pie)=|\buppercase\b/.test(etiqueta))
      .map(({ ruta }) => ruta);
    expect(fuera).toEqual([]);
  });

  it("la cabecera de DrawerLateral no tiene versalita", () => {
    const fuente = FUENTES.find(({ ruta }) => ruta === "components/common/DrawerLateral.tsx");
    expect(fuente?.texto).not.toMatch(/className="[^"]*\buppercase\b/);
  });

  it("MarcoModal solo para confirmaciones y decisiones cortas (D2)", () => {
    const fuera = FUENTES.filter(
      ({ ruta, texto }) =>
        etiquetas(texto, "MarcoModal").length > 0 && !MARCO_MODAL_PERMITIDO.includes(ruta),
    ).map(({ ruta }) => ruta);
    expect(fuera).toEqual([]);
  });

  it("ModalExito y PieDrawer no vuelven", () => {
    const fuera = FUENTES.filter(
      ({ ruta, texto }) =>
        /(^|\/)(ModalExito|PieDrawer)\.tsx$/.test(ruta) ||
        /from\s+["'][^"']*\/(ModalExito|PieDrawer)(\.tsx)?["']/.test(texto),
    ).map(({ ruta }) => ruta);
    expect(fuera).toEqual([]);
  });
});

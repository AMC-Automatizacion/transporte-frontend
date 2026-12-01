/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Tablas sin desbordes · test visual
 * Archivo: textosLargos.ts
 * Responsabilidad: Alargar en el navegador los textos que llegan de la API (nombres de 60
 *   caracteres, observaciones de 200, tipos de control largos) para probar las tablas en el peor caso.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-tablas-sin-desbordes.md`, D3: Playwright intercepta las respuestas `GET` de la API y
 * alarga los textos antes de que lleguen a la aplicación. No toca la base ni el backend. El alargado
 * es determinista (el mismo texto da siempre el mismo resultado), así lo que la pantalla cruza por
 * nombre sigue coincidiendo.
 */
import type { Page } from "@playwright/test";

/** Nombres, lugares y catálogos: hasta 60 caracteres. */
const CLAVES_NOMBRE =
  /^(nombre|nombres|nombreCompleto|nombreCorto|conductor|funcionario|autor|cargo|zonal|zona|punto|puntoEncuentro|puntoLibre|tipoControl|tipoLibre|institucion|descripcion|titulo|direccion|areaNombre|departamentoNombre|formularioNombre|marca|modelo|motivo)$/;

/** Textos libres: hasta 200 caracteres. */
const CLAVES_TEXTO = /^(texto|observacion|observaciones)$/;

/** Listas de textos que también se alargan. */
const CLAVES_LISTA = /^(instituciones|observaciones|tiposControl)$/;

const RELLENO =
  "Extendido de prueba con palabras larguísimas para verificar que ningún texto sobresale de su celda";

const LARGO_NOMBRE = 60;
const LARGO_TEXTO = 200;

/** Alarga `valor` hasta `largo`, en mayúsculas si el original lo está. */
export function alargar(valor: string, largo: number): string {
  if (valor.length >= largo || valor.trim().length < 2) return valor;
  const mayusculas = valor === valor.toUpperCase();
  let relleno = "";
  while (valor.length + 1 + relleno.length < largo) relleno += `${relleno ? " " : ""}${RELLENO}`;
  const texto = `${valor} ${relleno}`.slice(0, largo).trimEnd();
  return mayusculas ? texto.toUpperCase() : texto;
}

/** La observación que se agrega a los operativos sin notas. */
const NOTA_LARGA = {
  id: "nota-larga-de-prueba",
  tipo: "NOTA",
  texto: alargar("Observación de prueba", LARGO_TEXTO),
  autor: alargar("Autor de prueba", LARGO_NOMBRE),
  fecha: "2026-11-27T13:30:00.000Z",
  operativoRelacionadoId: null,
};

/** Recorre la respuesta y alarga los textos de las claves conocidas. */
function recorrer(dato: unknown, clave = ""): unknown {
  if (typeof dato === "string") {
    if (CLAVES_TEXTO.test(clave)) return alargar(dato, LARGO_TEXTO);
    if (CLAVES_NOMBRE.test(clave)) return alargar(dato, LARGO_NOMBRE);
    return dato;
  }
  if (Array.isArray(dato)) {
    return dato.map((elemento) =>
      typeof elemento === "string" && CLAVES_LISTA.test(clave)
        ? alargar(elemento, clave === "observaciones" ? LARGO_TEXTO : LARGO_NOMBRE)
        : recorrer(elemento, clave),
    );
  }
  if (dato && typeof dato === "object") {
    const objeto = Object.fromEntries(
      Object.entries(dato as Record<string, unknown>).map(([hija, valor]) => [hija, recorrer(valor, hija)]),
    );
    // Un operativo sin notas recibe una observación de 200 caracteres, para probar su celda.
    if (Array.isArray(objeto.notas) && objeto.notas.length === 0) objeto.notas = [NOTA_LARGA];
    return objeto;
  }
  return dato;
}

/** Desde aquí, toda respuesta `GET` de la API llega con los textos alargados (no la sesión). */
export async function conTextosLargos(pagina: Page): Promise<void> {
  await pagina.route(/\/api\/v1\//, async (ruta) => {
    const peticion = ruta.request();
    if (peticion.method() !== "GET" || /\/auth\//.test(peticion.url())) return ruta.fallback();
    const respuesta = await ruta.fetch();
    const tipo = respuesta.headers()["content-type"] ?? "";
    if (!tipo.includes("application/json")) return ruta.fulfill({ response: respuesta });
    const cuerpo: unknown = await respuesta.json();
    return ruta.fulfill({ response: respuesta, json: recorrer(cuerpo) });
  });
}

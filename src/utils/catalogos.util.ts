/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: catalogos.util.ts
 * Responsabilidad: Las decisiones puras de P-08: duplicados, filtros, la dirección (nivel, formulario
 *                  y pestaña), el uso, por qué no se elimina, el resumen de áreas y de cada formulario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-12
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL DUPLICADO SE AVISA EN VIVO, PERO LO DECIDE EL SERVIDOR.
 *
 * `buscarDuplicado` compara contra lo que la pantalla ya tiene cargado, con la MISMA regla que el
 * servidor (sin tildes, mayúsculas ni espacios sobrantes) y el MISMO ámbito, que desde el
 * 2026-10-13 es SIEMPRE EL FORMULARIO: zonal, tipo e institución dentro de él, punto dentro de su
 * zonal. En formularios distintos el mismo nombre sí se permite. Sirve para que
 * «Guardar» se apague antes de enviar; el 409 `CATALOGO_DUPLICADO` sigue siendo la garantía
 * (otra persona pudo crear el mismo valor un minuto antes).
 *
 * «X DE N PUNTOS ACTIVOS» ES DEL FORMULARIO ELEGIDO, como todo lo de P-08: cada formulario tiene
 * su configuración propia y nada se comparte, copia ni vincula entre formularios (2026-10-13).
 *
 * DOS NIVELES (2026-12-01): se retiraron con el acordeón `resumenZonal`, `tienePuntos` y
 * `textoSinPuntos`; los conteos de cada zonal llegan del servidor (`puntos`, `puntosActivos`).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type {
  Institucion,
  PuntoEncuentro,
  ZonalAdmin,
  TipoControl,
} from "../interfaces/Formulario.ts";
import { normalizar } from "./texto.util.ts";

/** Sin tildes, mayúsculas ni espacios sobrantes, también los de en medio. Espejo del servidor. */
export const clave = (texto: string): string =>
  normalizar(texto).replace(/\s+/g, " ");

/** Vigente salvo que el servidor diga lo contrario (el registro no envía `activo`). */
export const estaActivo = (valor: { activo?: boolean }): boolean =>
  valor.activo !== false;

export type FiltroEstado = "todos" | "activos" | "inactivos";

/**
 * El orden de TODA la aplicación (estándar, 2026-10-15): lo vigente primero, lo retirado después y
 * «Todos» al final; la pantalla arranca en «Activos». Igual que Personal, Formularios y Flota.
 */
export const OPCIONES_ESTADO: { valor: FiltroEstado; nombre: string }[] = [
  { valor: "activos", nombre: "Activos" },
  { valor: "inactivos", nombre: "Inactivos" },
  { valor: "todos", nombre: "Todos" },
];

export const pasaEstado = (activo: boolean, filtro: FiltroEstado): boolean =>
  filtro === "todos" || (filtro === "activos" ? activo : !activo);

// ─────────────────────────── Duplicados ───────────────────────────

export type PropuestaCatalogo =
  | { tipo: "punto"; nombre: string; zonalId: number }
  | { tipo: "tipoControl"; nombre: string }
  | { tipo: "institucion"; sigla: string; nombre: string };

/** Lo que la pantalla tiene cargado para comparar: todo es del formulario que se administra. */
export type ExistentesCatalogo = {
  /** Para nombrar la zonal en el aviso del punto repetido. */
  zonales: { id: number; nombre: string }[];
  puntos: PuntoEncuentro[];
  tiposControl: TipoControl[];
  instituciones: Institucion[];
};

/**
 * El mensaje del duplicado, o `null`. `excluirId` es el valor que se está editando: compararse
 * consigo mismo no es un duplicado. Los textos son los del servidor (409 CATALOGO_DUPLICADO).
 */
export const buscarDuplicado = (
  propuesta: PropuestaCatalogo,
  existentes: ExistentesCatalogo,
  excluirId: number | null = null,
): string | null => {
  const otro = <T extends { id: number }>(fila: T) => fila.id !== excluirId;

  switch (propuesta.tipo) {
    case "punto": {
      const buscada = clave(propuesta.nombre);
      if (!buscada) return null;
      const choque = existentes.puntos.find(
        (punto) =>
          otro(punto) &&
          punto.zonalId === propuesta.zonalId &&
          clave(punto.nombre) === buscada,
      );
      if (!choque) return null;
      const zonal = existentes.zonales.find((z) => z.id === propuesta.zonalId);
      return `Ya existe '${choque.nombre}' en ${zonal?.nombre ?? "esa zonal"}.`;
    }
    case "tipoControl": {
      const buscada = clave(propuesta.nombre);
      if (!buscada) return null;
      return existentes.tiposControl.some(
        (tipo) => otro(tipo) && clave(tipo.nombre) === buscada,
      )
        ? "Ya existe un tipo de control con ese nombre en este formulario."
        : null;
    }
    case "institucion": {
      const sigla = clave(propuesta.sigla);
      const nombre = clave(propuesta.nombre);
      const porSigla = sigla
        ? existentes.instituciones.find(
            (inst) => otro(inst) && clave(inst.sigla) === sigla,
          )
        : undefined;
      if (porSigla) return `Ya existe la sigla ${porSigla.sigla} en este formulario.`;
      const porNombre = nombre
        ? existentes.instituciones.find(
            (inst) => otro(inst) && clave(inst.nombre) === nombre,
          )
        : undefined;
      return porNombre
        ? `Ya existe una institución con la denominación «${porNombre.nombre}» en este formulario.`
        : null;
    }
  }
};

// ─────────────────────────── Búsqueda en zonales ───────────────────────────

/**
 * Las zonales que hay que ABRIR al buscar: las que tienen algún punto que coincide. Si coincide
 * el nombre de la zonal, se muestra entera (quien escribe «quitumbe» quiere ver Quitumbe).
 */
export const zonalesQueCoinciden = (
  zonales: { id: number; nombre: string }[],
  puntos: PuntoEncuentro[],
  busqueda: string,
): Set<number> => {
  const termino = clave(busqueda);
  if (!termino) return new Set();
  const ids = new Set<number>();
  for (const zonal of zonales) {
    if (clave(zonal.nombre).includes(termino)) ids.add(zonal.id);
  }
  for (const punto of puntos) {
    if (clave(punto.nombre).includes(termino)) ids.add(punto.zonalId);
  }
  return ids;
};

/*
 * ═══════════════════════════════════════════════════════════════════════════════
 * DOS NIVELES (2026-12-01, plan `transporte-backend/docs/PLAN-catalogos-dos-niveles.md`, D1–D3 = A):
 * «Por formulario» (puntos, tipos e instituciones de UNO) y «Zonas de la ciudad» (la lista maestra,
 * común a todos). La dirección lleva `?nivel=formulario|zonas`, `?formulario=` y `?tab=`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

/** Los dos niveles de la pantalla. */
export type NivelCatalogos = "formulario" | "zonas";

/** Las pestañas de un formulario. */
export const PESTANAS_CATALOGO = ["puntos", "tipos", "instituciones"] as const;
export type PestanaCatalogo = (typeof PESTANAS_CATALOGO)[number];

/** Lo que pide la dirección al entrar. */
export type PedidoCatalogos = {
  nivel: NivelCatalogos;
  formulario: string | null;
  areasAbiertas: boolean;
  pestana: PestanaCatalogo;
};

/**
 * Lee `?nivel=&formulario=<código o id>&tab=&areas=abierto`. Sin nivel, «Por formulario»; el
 * `?tab=zonas` de antes (2026-11-05) se lee como `nivel=zonas`, así los enlaces viejos siguen.
 * Una pestaña que no existe cae en Puntos de encuentro.
 */
export const leerPedidoCatalogos = (busqueda: string): PedidoCatalogos => {
  const parametros = new URLSearchParams(busqueda);
  const formulario = parametros.get("formulario")?.trim() || null;
  const tab = parametros.get("tab");
  const nivel: NivelCatalogos =
    parametros.get("nivel") === "zonas" || (parametros.get("nivel") === null && tab === "zonas")
      ? "zonas"
      : "formulario";
  const pestana = PESTANAS_CATALOGO.find((una) => una === tab) ?? "puntos";
  return { nivel, formulario, areasAbiertas: parametros.get("areas") === "abierto", pestana };
};

/** La dirección con el nivel, la pestaña y el formulario, sin tocar lo demás. */
export const direccionCatalogos = (
  actual: string,
  cambios: { nivel: NivelCatalogos; pestana: PestanaCatalogo; formulario?: string },
): string => {
  const parametros = new URLSearchParams(actual);
  parametros.set("nivel", cambios.nivel);
  parametros.set("tab", cambios.pestana);
  if (cambios.formulario) parametros.set("formulario", cambios.formulario);
  parametros.delete("areas");
  return `?${parametros.toString()}`;
};

/** «12 operativos», «1 operativo» o «Sin uso» (la columna «Uso»). */
export const textoUsoCatalogo = (usos: number | undefined): string =>
  !usos ? "Sin uso" : usos === 1 ? "1 operativo" : `${usos} operativos`;

/**
 * Por qué «Eliminar» está apagado; `null` si se puede. La regla es la del servidor
 * (`puedeEliminar`): con uso se dice cuánto, y si no, su motivo.
 */
export const motivoParaNoEliminar = (fila: {
  usos?: number;
  puedeEliminar?: boolean;
  motivoNoEliminar?: string | null;
}): string | null => {
  if (fila.puedeEliminar !== false) return null;
  if (fila.usos && fila.usos > 0)
    return `No se puede eliminar: usado en ${textoUsoCatalogo(fila.usos)}.`;
  return fila.motivoNoEliminar ?? MOTIVO_NO_ELIMINAR;
};

/** «10 zonales · 8 tipos · 3 instituciones», con las vigentes de cada catálogo (D1). */
export const resumenDeFormulario = (conteo: {
  zonales: number;
  tipos: number;
  instituciones: number;
}): string =>
  [
    conteo.zonales === 1 ? "1 zonal" : `${conteo.zonales} zonales`,
    conteo.tipos === 1 ? "1 tipo" : `${conteo.tipos} tipos`,
    conteo.instituciones === 1 ? "1 institución" : `${conteo.instituciones} instituciones`,
  ].join(" · ");

/**
 * El pie del popover de áreas: «2 áreas · 27 personas · 1 cambio», «Sin cambios» o «Elija al menos
 * un área». Guardar solo con cambios y al menos un área (el servidor exige una).
 */
export const resumenAreas = (
  marcadas: readonly string[],
  guardadas: readonly string[],
  personasPorArea: Readonly<Record<string, number>> | undefined,
): { texto: string; puedeGuardar: boolean } => {
  if (marcadas.length === 0) return { texto: "Elija al menos un área", puedeGuardar: false };
  const cambios =
    marcadas.filter((area) => !guardadas.includes(area)).length +
    guardadas.filter((area) => !marcadas.includes(area)).length;
  if (cambios === 0) return { texto: "Sin cambios", puedeGuardar: false };
  const partes = [marcadas.length === 1 ? "1 área" : `${marcadas.length} áreas`];
  if (personasPorArea) {
    const personas = marcadas.reduce((total, area) => total + (personasPorArea[area] ?? 0), 0);
    partes.push(personas === 1 ? "1 persona" : `${personas} personas`);
  }
  partes.push(cambios === 1 ? "1 cambio" : `${cambios} cambios`);
  return { texto: partes.join(" · "), puedeGuardar: true };
};

/** «N personas activas» de un área; sin el dato, nada. */
export const textoPersonasActivas = (personas: number | undefined): string | null =>
  personas === undefined ? null : personas === 1 ? "1 persona activa" : `${personas} personas activas`;

/**
 * «Quitar zonal del formulario» (D3 = A): una sola acción con las reglas de siempre. Sin uso, se
 * elimina; con uso, se desactiva (deja de ofrecerse y se puede volver a activar).
 */
export const quitarZonalElimina = (zonal: { puedeEliminar: boolean }): boolean => zonal.puedeEliminar;

/** El `title` del contador de una zonal sin puntos activos (2026-12-01). */
export const TITULO_SIN_PUNTOS = "Sin puntos activos: no aparece en el registro";

/** Las zonales que se listan con el filtro de estado y la búsqueda (por zonal o por punto). */
export const zonalesListadas = (
  zonales: ZonalAdmin[],
  puntos: PuntoEncuentro[],
  busqueda: string,
  filtro: FiltroEstado,
): ZonalAdmin[] => {
  const coinciden = clave(busqueda) ? zonalesQueCoinciden(zonales, puntos, busqueda) : null;
  return zonales.filter((zonal) => {
    if (coinciden && !coinciden.has(zonal.id)) return false;
    if (filtro === "activos") return zonal.activo;
    if (filtro === "inactivos") return !zonal.activo || zonal.puntos > zonal.puntosActivos;
    return true;
  });
};

/** El código del formulario pedido, buscado por código o por id; `null` si no es de la lista. */
export const formularioPedido = (
  pedido: string | null,
  formularios: { id: number; codigo: string }[],
): string | null => {
  if (!pedido) return null;
  const encontrado = formularios.find(
    (uno) => uno.codigo.toUpperCase() === pedido.toUpperCase() || String(uno.id) === pedido,
  );
  return encontrado?.codigo ?? null;
};

/** Motivo por omisión cuando el servidor no dice por qué un valor no se puede eliminar. */
export const MOTIVO_NO_ELIMINAR = "Ya se usó en un cuadro: solo se puede desactivar.";

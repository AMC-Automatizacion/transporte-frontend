/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Trámite por identificador (formulario 8)
 * Archivo: tramitePorIdentificador.util.ts
 * Responsabilidad: Reglas puras de las filas de trámite de cada zona: una por unidad de CANTIDAD,
 *   con su trámite de Inspección o, sin él, memorando u oficio y motivo obligatorios. Lo que falta,
 *   los trámites ya usados en otra fila y el cuerpo que espera el servidor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-10
 *
 * Plan `transporte-backend/docs/PLAN-f8-tramite-por-identificador.md` (D1–D5 = A). Es el espejo de
 * `decidirTramites` del servidor (`operativos/domain/tramite-por-identificador.ts`): un trámite va
 * en un solo id del registro (D3) y, con trámite, el memorando y el motivo no viajan.
 */

/** Topes de las columnas del servidor. */
export const MAX_MEMORANDO_OFICIO = 60;
export const MAX_MOTIVO_SIN_TRAMITE = 250;

export const PLACEHOLDER_MEMORANDO = "Ej. GADDMQ-AMC-DMIP-2026-0123-M";

/** Una fila: el id de esa posición, tal como se captura. */
export type FilaTramite = {
  /** Solo al editar: el operativo que ya existe en esa posición. */
  operativoId?: number;
  /** Solo al editar: su identificador, para mostrarlo. */
  identificador?: string;
  codigoTramite: string | null;
  memorandoOficio: string;
  motivoSinTramite: string;
};

export const filaSinTramite = (): FilaTramite => ({
  codigoTramite: null,
  memorandoOficio: "",
  motivoSinTramite: "",
});

/** Las filas de una zona: tantas como su cantidad, completando con filas vacías. */
export const filasDeZona = (zona: {
  cantidad: number;
  tramites?: readonly FilaTramite[];
}): FilaTramite[] => {
  const guardadas = zona.tramites ?? [];
  return Array.from(
    { length: zona.cantidad },
    (_, indice) => guardadas[indice] ?? filaSinTramite(),
  );
};

/** ¿La fila tiene algo escrito o elegido? Quitarla pide confirmar. */
export const filaConDatos = (fila: FilaTramite): boolean =>
  Boolean(
    fila.codigoTramite ||
      fila.memorandoOficio.trim() ||
      fila.motivoSinTramite.trim(),
  );

/** Con trámite, o sin él con memorando y motivo. */
export const filaCompleta = (fila: FilaTramite): boolean =>
  Boolean(fila.codigoTramite) ||
  (fila.memorandoOficio.trim() !== "" && fila.motivoSinTramite.trim() !== "");

/** Las filas que se perderían al bajar la cantidad y tienen datos. */
export const filasQueSePierden = (
  zona: { cantidad: number; tramites?: readonly FilaTramite[] },
  nuevaCantidad: number,
): FilaTramite[] =>
  nuevaCantidad >= zona.cantidad
    ? []
    : filasDeZona(zona).slice(nuevaCantidad).filter(filaConDatos);

/** «IG-002-11-DIC-2026»: el prefijo, el número y la fecha de la jornada (AAAA-MM-DD). */
const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
export const identificadorCompleto = (
  prefijo: string,
  numero: number,
  fecha: string | null,
): string => {
  const base = `${prefijo}-${String(numero).padStart(3, "0")}`;
  if (!fecha) return base;
  const [anio, mes, dia] = fecha.split("-");
  return `${base}-${dia}-${MESES[Number(mes) - 1]}-${anio}`;
};

/**
 * El id de cada fila, zona por zona. Lo guardado se respeta; lo nuevo toma la vista previa (desde
 * `siguiente`, avanzando como el servidor) o, sin ella, «Zona N · fila M».
 */
export const idsDeFilas = (
  zonas: readonly { cantidad: number; tramites?: readonly FilaTramite[] }[],
  vista: { prefijo: string; siguiente: number } | null,
  fecha: string | null,
): string[][] => {
  let numero = vista?.siguiente ?? 0;
  return zonas.map((zona, indiceZona) =>
    filasDeZona(zona).map((fila, indiceFila) => {
      if (fila.identificador) return fila.identificador;
      if (!vista) return `Zona ${indiceZona + 1} · fila ${indiceFila + 1}`;
      const id = identificadorCompleto(vista.prefijo, numero, fecha);
      numero += 1;
      return id;
    }),
  );
};

/** Corto para la barra: «IG-002» de «IG-002-11-DIC-2026». */
export const idCorto = (id: string): string =>
  id.replace(/-\d{2}-[A-Z]{3}-\d{4}$/, "");

/**
 * Lo que falta en las filas, como UNA entrada de la barra: «falta memorando/motivo en IG-002,
 * IG-004». Vacío si todas están completas.
 */
export const faltantesDeTramite = (
  zonas: readonly { cantidad: number; tramites?: readonly FilaTramite[] }[],
  ids: readonly (readonly string[])[],
): string[] => {
  const incompletas = zonas.flatMap((zona, indiceZona) =>
    filasDeZona(zona).flatMap((fila, indiceFila) =>
      filaCompleta(fila)
        ? []
        : [idCorto(ids[indiceZona]?.[indiceFila] ?? `Zona ${indiceZona + 1}`)],
    ),
  );
  return incompletas.length === 0
    ? []
    : [`falta memorando/motivo en ${listaCorta(incompletas)}`];
};

/** «IG-001, IG-002, IG-003 y 2 más»: hasta tres ids y el resto contado (ventana, 2026-12-10). */
const MAX_IDS_EN_BARRA = 3;
const listaCorta = (ids: readonly string[]): string =>
  ids.length <= MAX_IDS_EN_BARRA
    ? ids.join(", ")
    : `${ids.slice(0, MAX_IDS_EN_BARRA).join(", ")} y ${ids.length - MAX_IDS_EN_BARRA} más`;

/** «N de M completos» de una zona. */
export const resumenDeFilas = (
  filas: readonly FilaTramite[],
): { completos: number; total: number } => ({
  completos: filas.filter(filaCompleta).length,
  total: filas.length,
});

/**
 * «Copiar la primera fila a las vacías»: el memorando y el motivo de la primera fila sin trámite
 * que tiene los dos van SOLO a las celdas vacías de las filas sin trámite. Lo escrito no se pisa.
 */
export const copiarPrimeraAVacias = (filas: readonly FilaTramite[]): FilaTramite[] => {
  const modelo = filas.find(
    (fila) => !fila.codigoTramite && fila.memorandoOficio.trim() && fila.motivoSinTramite.trim(),
  );
  if (!modelo) return [...filas];
  return filas.map((fila) =>
    fila.codigoTramite
      ? fila
      : {
          ...fila,
          memorandoOficio: fila.memorandoOficio.trim() ? fila.memorandoOficio : modelo.memorandoOficio,
          motivoSinTramite: fila.motivoSinTramite.trim() ? fila.motivoSinTramite : modelo.motivoSinTramite,
        },
  );
};

/** ¿El texto pegado son varias filas de Excel? Una sola línea se pega como siempre. */
export const esPegadoDeVariasFilas = (texto: string): boolean => /\r?\n/.test(texto.trim());

/**
 * Pegar desde Excel en una celda de Memorando: cada línea llena una fila hacia abajo desde
 * `desde`; columna 1 = memorando, columna 2 (tras tabulador) = motivo (sin ella, el motivo queda
 * como estaba). Las filas con trámite se saltan sin gastar línea (D1 = A) y lo que sobra se
 * descarta. Recorta a los máximos del servidor.
 */
export const pegarDesdeExcel = (
  filas: readonly FilaTramite[],
  desde: number,
  texto: string,
): FilaTramite[] => {
  const lineas = texto.trim().split(/\r?\n/);
  const resultado = [...filas];
  let linea = 0;
  for (let indice = desde; indice < resultado.length && linea < lineas.length; indice += 1) {
    const fila = resultado[indice];
    if (!fila || fila.codigoTramite) continue;
    const [memorando = "", motivo] = (lineas[linea] ?? "").split("\t");
    resultado[indice] = {
      ...fila,
      memorandoOficio: memorando.trim().slice(0, MAX_MEMORANDO_OFICIO),
      motivoSinTramite:
        motivo === undefined ? fila.motivoSinTramite : motivo.trim().slice(0, MAX_MOTIVO_SIN_TRAMITE),
    };
    linea += 1;
  }
  return resultado;
};

/** Los trámites ya elegidos y en qué id (D3): en las otras filas se ven apagados. */
export const tramitesUsados = (
  zonas: readonly { cantidad: number; tramites?: readonly FilaTramite[] }[],
  ids: readonly (readonly string[])[],
): Map<string, { zona: number; fila: number; id: string }> => {
  const usados = new Map<string, { zona: number; fila: number; id: string }>();
  zonas.forEach((zona, indiceZona) =>
    filasDeZona(zona).forEach((fila, indiceFila) => {
      if (fila.codigoTramite && !usados.has(fila.codigoTramite)) {
        usados.set(fila.codigoTramite, {
          zona: indiceZona,
          fila: indiceFila,
          id: ids[indiceZona]?.[indiceFila] ?? "",
        });
      }
    }),
  );
  return usados;
};

/** El cuerpo de las filas: con trámite solo el código; sin él, memorando y motivo. */
export const tramitesParaEnviar = (zona: {
  cantidad: number;
  tramites?: readonly FilaTramite[];
}): {
  operativoId?: number;
  codigoTramite?: string;
  memorandoOficio?: string;
  motivoSinTramite?: string;
}[] =>
  filasDeZona(zona).map((fila) => {
    const base = fila.operativoId ? { operativoId: fila.operativoId } : {};
    return fila.codigoTramite
      ? { ...base, codigoTramite: fila.codigoTramite }
      : {
          ...base,
          memorandoOficio: fila.memorandoOficio.trim(),
          motivoSinTramite: fila.motivoSinTramite.trim(),
        };
  });

/** «Sin trámite - memorando - motivo», bajo el identificador en Jornada y Matriz. */
export const lineaSinTramite = (
  sinTramite: { memorando: string; motivo: string } | null | undefined,
): string | null =>
  sinTramite ? `Sin trámite - ${sinTramite.memorando} - ${sinTramite.motivo}` : null;

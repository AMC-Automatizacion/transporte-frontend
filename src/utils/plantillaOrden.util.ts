/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · plantilla configurable
 * Archivo: plantillaOrden.util.ts
 * Responsabilidad: Reglas puras del editor de la plantilla: columnas del Apartado Cuarto, la
 *                  configuración del armado, sus avisos y la lista de cambios antes de guardar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-11
 *
 * ESPEJO de `documentos/domain/configuracion-plantilla.ts` del servidor, que es la autoridad: el
 * catálogo y el orden de las columnas, la configuración por omisión (el PDF de antes) y el tope de
 * columnas con letra normal. Aquí solo se anticipa para el editor; el servidor valida al guardar.
 */

import type {
  Apartado,
  ColumnaApartado4,
  ConfiguracionPlantilla,
  DatosGeneralesPlantilla,
} from "../interfaces/Documento.ts";

/** Las columnas del Apartado Cuarto, en el orden fijo, con su nombre corto en el PDF. */
export const COLUMNAS_APARTADO4: readonly { id: ColumnaApartado4; nombre: string }[] = [
  { id: "ids", nombre: "IDs" },
  { id: "fecha", nombre: "Fecha" },
  { id: "zonal", nombre: "Zonal" },
  { id: "control", nombre: "Control" },
  { id: "punto", nombre: "Punto" },
  { id: "funcionario", nombre: "Funcionario" },
  { id: "telefono", nombre: "Teléfono" },
  { id: "conductor", nombre: "Conductor" },
  { id: "placa", nombre: "Placa" },
  { id: "institucion", nombre: "Institución" },
];

/** Con más columnas que esto, la tabla sale con letra de 7,5 pt. */
export const COLUMNAS_CON_LETRA_NORMAL = 7;

export const MOTIVO_COLUMNA_MINIMA = "El Apartado Cuarto necesita al menos una columna.";
export const MOTIVO_TABLA_CONTROL_APAGADA = "Active «Imprimir tabla de control» para editar.";

/** El texto viejo del Apartado Primero que `{{funcionarios}}` reemplaza. */
const VERIFICAR_APARTADO_4 = /Verificar apartado 4\.?/i;

/** La configuración que reproduce el PDF de antes. */
export const CONFIGURACION_POR_DEFECTO: ConfiguracionPlantilla = {
  mostrarEncabezado: true,
  mostrarTablaControl: true,
  columnasApartado4: ["fecha", "zonal", "funcionario", "telefono", "institucion"],
  idsTablaInferior: true,
};

/**
 * La configuración que llega del servidor, lista para el editor: sin la marca interna `legada` (el
 * servidor no la acepta al guardar) y con las columnas en el orden fijo.
 */
export function configuracionDeEditor(
  valor: (ConfiguracionPlantilla & { legada?: boolean }) | undefined,
): ConfiguracionPlantilla {
  const base = valor ?? CONFIGURACION_POR_DEFECTO;
  const columnas = COLUMNAS_APARTADO4.map((c) => c.id).filter((id) =>
    base.columnasApartado4.includes(id),
  );
  return {
    mostrarEncabezado: base.mostrarEncabezado,
    mostrarTablaControl: base.mostrarTablaControl,
    columnasApartado4:
      columnas.length > 0 ? columnas : [...CONFIGURACION_POR_DEFECTO.columnasApartado4],
    idsTablaInferior: base.idsTablaInferior,
  };
}

/** Marca o desmarca una columna, en el orden fijo. La última marcada no se desmarca. */
export function alternarColumna(
  columnas: readonly ColumnaApartado4[],
  columna: ColumnaApartado4,
): ColumnaApartado4[] {
  const marcada = columnas.includes(columna);
  if (marcada && columnas.length === 1) return [...columnas];
  const nuevas = marcada ? columnas.filter((c) => c !== columna) : [...columnas, columna];
  return COLUMNAS_APARTADO4.map((c) => c.id).filter((id) => nuevas.includes(id));
}

/** Por qué no se puede desmarcar esta columna, o `null`. */
export const motivoNoDesmarcar = (
  columnas: readonly ColumnaApartado4[],
  columna: ColumnaApartado4,
): string | null =>
  columnas.length === 1 && columnas[0] === columna ? MOTIVO_COLUMNA_MINIMA : null;

/** ¿La tabla saldrá con la letra reducida? */
export const conLetraDensa = (columnas: readonly ColumnaApartado4[]): boolean =>
  columnas.length > COLUMNAS_CON_LETRA_NORMAL;

/** ¿El IDs de arriba repite la columna IDS de la tabla inferior? */
export const idsRepetidos = (configuracion: ConfiguracionPlantilla): boolean =>
  configuracion.columnasApartado4.includes("ids") && configuracion.idsTablaInferior;

/**
 * ¿Algún apartado sigue diciendo «Verificar apartado 4» cuando el Apartado Cuarto ya no imprime la
 * columna Funcionario? Entonces ese texto remite a algo que no está.
 */
export const verificarApartado4SinSentido = (
  apartados: readonly Apartado[],
  configuracion: ConfiguracionPlantilla,
): boolean =>
  !configuracion.columnasApartado4.includes("funcionario") &&
  apartados.some((a) => VERIFICAR_APARTADO_4.test(a.contenido));

/** Reemplaza «Verificar apartado 4» por `{{funcionarios}}` en todos los apartados. */
export const usarFuncionarios = (apartados: readonly Apartado[]): Apartado[] =>
  apartados.map((a) =>
    VERIFICAR_APARTADO_4.test(a.contenido)
      ? {
          ...a,
          contenido: a.contenido.replace(
            new RegExp(VERIFICAR_APARTADO_4, "gi"),
            "{{funcionarios}}",
          ),
        }
      : a,
  );

const encendido = (valor: boolean): string => (valor ? "encendido" : "apagado");
const nombreColumna = (id: ColumnaApartado4): string =>
  COLUMNAS_APARTADO4.find((c) => c.id === id)?.nombre ?? id;

/** La lista de cambios que se confirma antes de guardar una versión nueva, en palabras. */
export function cambiosDePlantilla(
  antes: {
    apartados: Apartado[];
    datosGenerales: DatosGeneralesPlantilla;
    configuracion: ConfiguracionPlantilla;
  },
  ahora: {
    apartados: Apartado[];
    datosGenerales: DatosGeneralesPlantilla;
    configuracion: ConfiguracionPlantilla;
  },
): string[] {
  const cambios: string[] = [];
  const c0 = antes.configuracion;
  const c1 = ahora.configuracion;
  if (c0.mostrarEncabezado !== c1.mostrarEncabezado) {
    cambios.push(`Encabezado (PARA y ASUNTO): ${encendido(c1.mostrarEncabezado)}`);
  }
  if (c0.mostrarTablaControl !== c1.mostrarTablaControl) {
    cambios.push(`Tabla de control: ${encendido(c1.mostrarTablaControl)}`);
  }
  const agregadas = c1.columnasApartado4.filter((c) => !c0.columnasApartado4.includes(c));
  const quitadas = c0.columnasApartado4.filter((c) => !c1.columnasApartado4.includes(c));
  if (agregadas.length > 0 || quitadas.length > 0) {
    const partes = [
      ...agregadas.map((c) => `+ ${nombreColumna(c)}`),
      ...quitadas.map((c) => `− ${nombreColumna(c)}`),
    ];
    cambios.push(`Columnas del Apartado Cuarto: ${partes.join(", ")}`);
  }
  if (c0.idsTablaInferior !== c1.idsTablaInferior) {
    cambios.push(
      `Columna IDS de la tabla inferior: ${c1.idsTablaInferior ? "se imprime" : "se quita"}`,
    );
  }
  const titulos = (lista: Apartado[]) => lista.map((a) => a.id);
  for (const apartado of ahora.apartados) {
    const previo = antes.apartados.find((a) => a.id === apartado.id);
    if (!previo) {
      cambios.push(`${apartado.titulo || "Apartado nuevo"}: agregado`);
    } else if (JSON.stringify(previo) !== JSON.stringify(apartado)) {
      cambios.push(`${apartado.titulo || previo.titulo}: modificado`);
    }
  }
  for (const previo of antes.apartados) {
    if (!titulos(ahora.apartados).includes(previo.id)) {
      cambios.push(`${previo.titulo}: eliminado`);
    }
  }
  if (
    JSON.stringify(
      titulos(antes.apartados).filter((id) => titulos(ahora.apartados).includes(id)),
    ) !==
    JSON.stringify(titulos(ahora.apartados).filter((id) => titulos(antes.apartados).includes(id)))
  ) {
    cambios.push("Orden de los apartados: cambiado");
  }
  if (JSON.stringify(antes.datosGenerales) !== JSON.stringify(ahora.datosGenerales)) {
    cambios.push("Datos generales o tabla de control: modificados");
  }
  return cambios;
}

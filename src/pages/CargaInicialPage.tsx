/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Carga inicial de la DAF
 * Archivo: CargaInicialPage.tsx
 * Responsabilidad: Pantalla M-39. Cargar UNA VEZ los datos iniciales de la DAF desde un .xlsx.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SE USA UNA SOLA VEZ. Conductores, vehículos, garajes y turnos del mes ya existen en hojas de la
 * DAF; teclearlos a mano es copiar lo que ya está escrito. Esta pantalla los sube en tres pasos:
 *   1. elegir QUÉ se carga (y el mes, para los turnos) y el archivo;
 *   2. «Previsualizar»: el servidor valida fila por fila y NO escribe nada; se ve el formato que
 *      espera y cada fila válida o con sus errores, tal cual los redacta (regla 7);
 *   3. «Aplicar N filas válidas»: solo las válidas, y el resultado —creados, actualizados,
 *      omitidos— en palabras.
 *
 * Permiso `carga-inicial:administrar` (hoy solo ADMINISTRADOR), el mismo en la ruta y en el menú
 * (regla 4). La importación del HORARIO salió de «Turnos del mes»: vive aquí, como «Turnos del mes».
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `HeaderPage`, dos `DataPanel` (archivo y previsualización)
 * y la previsualización en `Table`, con una columna por dato del archivo.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { ColumnDef } from "@tanstack/react-table";
import { useState, type FC } from "react";

import Button from "../components/ui/Button.tsx";
import DataPanel from "../components/ui/DataPanel.tsx";
import Field from "../components/ui/Field.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import Input from "../components/ui/Input.tsx";
import Select from "../components/ui/Select.tsx";
import StatusBadge from "../components/ui/StatusBadge.tsx";
import Table from "../components/ui/Table.tsx";
import type {
  FilaCargaInicial,
  PreviaCargaInicial,
  ResultadoCargaInicial,
  TipoCargaInicial,
} from "../interfaces/CargaInicial.ts";
import { CargaInicialService } from "../services/cargaInicial.service.ts";
import { mensaje } from "../utils/mensaje.ts";

const TIPOS: { valor: TipoCargaInicial; nombre: string }[] = [
  { valor: "conductores", nombre: "Conductores" },
  { valor: "vehiculos", nombre: "Vehículos" },
  { valor: "garajes", nombre: "Garajes" },
  { valor: "turnos", nombre: "Turnos del mes" },
];

/** El mes siguiente (`AAAA-MM`): los turnos se cargan antes de que empiece. */
const mesSiguiente = (): string => {
  const hoy = new Date();
  const siguiente = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1);
  return `${siguiente.getFullYear()}-${String(siguiente.getMonth() + 1).padStart(2, "0")}`;
};

/** Una fila omitida al aplicar, en palabras: «Fila 4: cédula repetida». */
const textoOmitido = (omitido: ResultadoCargaInicial["omitidos"][number]): string =>
  typeof omitido === "string"
    ? omitido
    : `${omitido.fila !== undefined ? `Fila ${omitido.fila}: ` : ""}${omitido.motivo}`;

/** Un valor de la fila en texto: lo vacío se dice «—». */
const texto = (valor: unknown): string =>
  valor === null || valor === undefined || valor === ""
    ? "—"
    : typeof valor === "object"
      ? JSON.stringify(valor)
      : String(valor);

const CargaInicialPage: FC = () => {
  const [tipo, setTipo] = useState<TipoCargaInicial>("conductores");
  const [mes, setMes] = useState<string>(mesSiguiente);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<PreviaCargaInicial | null>(null);
  const [procesando, setProcesando] = useState<"previa" | "aplicar" | null>(null);

  const conMes = tipo === "turnos";
  const validas = previa?.filas.filter((fila) => fila.valido) ?? [];

  /** Cambiar qué se carga, el mes o el archivo deja de valer la vista previa anterior. */
  const reiniciar = () => {
    setPrevia(null);
  };

  const previsualizar = async () => {
    if (!archivo) return;
    setProcesando("previa");
    reiniciar();
    try {
      setPrevia(
        await CargaInicialService.previsualizar(tipo, archivo, conMes ? mes : undefined),
      );
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo leer el archivo" });
    } finally {
      setProcesando(null);
    }
  };

  const aplicar = async () => {
    if (validas.length === 0) return;
    setProcesando("aplicar");
    try {
      const resultado = await CargaInicialService.aplicar(
        tipo,
        validas,
        conMes ? mes : undefined,
      );
      setPrevia(null);
      // Un HITO (M7): modal de éxito; las filas omitidas, con su motivo, en «Ver detalle».
      void mensaje.exito({
        titulo: "Carga inicial terminada",
        mensaje: `${resultado.creados} creados · ${resultado.actualizados} actualizados · ${resultado.omitidos.length} omitidos.`,
        detalle:
          resultado.omitidos.length > 0
            ? resultado.omitidos.map(textoOmitido).join("\n")
            : undefined,
        textoPrincipal: "Aceptar",
      });
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo aplicar la carga" });
    } finally {
      setProcesando(null);
    }
  };

  const columnasDatos = previa
    ? [...new Set(previa.filas.flatMap((fila) => Object.keys(fila.datos)))]
    : [];

  const columnas: ColumnDef<FilaCargaInicial>[] = [
    {
      id: "fila",
      header: "Fila",
      meta: { tipoCelda: "numero" },
      cell: ({ row }) => row.original.fila,
    },
    {
      id: "estado",
      header: "Estado",
      // Regla 6: el estado en palabras; el color acompaña.
      cell: ({ row }) => <StatusBadge estado={row.original.valido ? "Válida" : "Con errores"} />,
    },
    ...columnasDatos.map(
      (columna): ColumnDef<FilaCargaInicial> => ({
        id: `dato-${columna}`,
        header: columna,
        cell: ({ row }) => texto(row.original.datos[columna]),
        meta: { claseCelda: "align-top" },
      }),
    ),
    {
      id: "errores",
      header: "Errores",
      cell: ({ row }) =>
        row.original.errores.length === 0 ? (
          "—"
        ) : (
          <ul className="flex flex-col gap-0.5 text-error">
            {row.original.errores.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        ),
      meta: { claseCelda: "align-top" },
    },
  ];

  return (
    <section className="app-page-shell">
      <HeaderPage
        kicker="Administración"
        titulo="Carga inicial"
        subtitulo="Se usa una sola vez para cargar los datos iniciales de la DAF."
      />

      <DataPanel
        titulo="Archivo de carga"
        nota="Previsualizar no escribe nada: el servidor revisa cada fila y dice cuáles son válidas. Solo se aplican esas."
      >
        <div className="flex flex-wrap items-end gap-3">
          <Field etiqueta="Qué se carga" htmlFor="carga-tipo">
            <Select
              id="carga-tipo"
              value={tipo}
              disabled={procesando !== null}
              onChange={(evento) => {
                setTipo(evento.target.value as TipoCargaInicial);
                reiniciar();
              }}
            >
              {TIPOS.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>
                  {opcion.nombre}
                </option>
              ))}
            </Select>
          </Field>
          {conMes && (
            <Field etiqueta="Mes" htmlFor="carga-mes">
              <Input
                id="carga-mes"
                type="month"
                value={mes}
                disabled={procesando !== null}
                onChange={(evento) => {
                  setMes(evento.target.value);
                  reiniciar();
                }}
              />
            </Field>
          )}
          <Field etiqueta="Archivo (.xlsx)" htmlFor="carga-archivo">
            <input
              id="carga-archivo"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="file-input"
              disabled={procesando !== null}
              onChange={(evento) => {
                setArchivo(evento.target.files?.[0] ?? null);
                reiniciar();
              }}
            />
          </Field>
          {/* Con una vista previa a la vista, la acción principal pasa a «Aplicar». */}
          <Button
            variante={previa ? "outline" : "primary"}
            cargando={procesando === "previa"}
            deshabilitado={procesando !== null}
            motivoDeshabilitado={
              !archivo
                ? "Elija primero el archivo .xlsx."
                : conMes && !mes
                  ? "Elija el mes."
                  : null
            }
            onClick={() => void previsualizar()}
          >
            {procesando === "previa" ? "Leyendo el archivo…" : "Previsualizar"}
          </Button>
        </div>
      </DataPanel>

      {previa && (
        <DataPanel
          titulo="Previsualización"
          contador={
            <span role="status">
              {previa.resumen.validas}{" "}
              {previa.resumen.validas === 1 ? "fila válida" : "filas válidas"} ·{" "}
              {previa.resumen.invalidas}{" "}
              {previa.resumen.invalidas === 1 ? "fila con errores" : "filas con errores"}
            </span>
          }
          acciones={
            <Button
              variante="primary"
              cargando={procesando === "aplicar"}
              deshabilitado={procesando !== null}
              motivoDeshabilitado={validas.length === 0 ? "No hay filas válidas que aplicar." : null}
              onClick={() => void aplicar()}
            >
              {procesando === "aplicar"
                ? "Aplicando…"
                : `Aplicar ${validas.length} ${validas.length === 1 ? "fila válida" : "filas válidas"}`}
            </Button>
          }
        >
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1 text-sm">
              <span className="font-semibold">Formato esperado</span>
              <span className="text-xs text-ayuda">
                {Array.isArray(previa.formatoEsperado)
                  ? `Columnas: ${previa.formatoEsperado.join(", ")}`
                  : previa.formatoEsperado}
              </span>
            </div>
            <Table
              etiqueta="Previsualización de la carga"
              columnas={columnas}
              datos={previa.filas}
              idFila={(fila) => String(fila.fila)}
              vacio={{ titulo: "El archivo no tiene filas" }}
              paginacion={{ tamano: 25, etiqueta: "filas" }}
              acotada
            />
          </div>
        </DataPanel>
      )}
    </section>
  );
};

export default CargaInicialPage;

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de flota
 * Archivo: TablaVehiculos.tsx
 * Responsabilidad: La vista «Lista» de la pestaña «Vehículos» de «Flota y garajes»: placa,
 *                  vehículo, asientos, kilometraje, matrícula y SOAT, conductor habitual, «Hoy» y
 *                  acciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-20
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * PROTOTIPO DE FLOTA (2026-11-24, docs/PLAN-flota-garajes-prototipo.md, V1–V9). Las filas llegan
 * filtradas por la página; aquí se pintan, se filtran por columna y se paginan.
 *   · Sin distintivos repetidos por fila: un vehículo sin fechas o sin conductor habitual dice «—»
 *     en su celda; el banner de la página y los chips naranjas lo resumen.
 *   · «Vehículo»: tipo, marca, modelo y año (`textoVehiculo`); «Falta año» en naranja.
 *   · «Matrícula · SOAT»: «08/2027 · 01/2027» o «—». Vencido o por vencer suma su distintivo con
 *     el texto del servidor (regla 6).
 *   · «Hoy»: UNA columna con Asignado (azul), Disponible (verde), En taller (naranja, motivo en el
 *     tooltip) o De baja, según el selector «Disponibilidad del». Activo / De baja solo en los chips.
 *   · «Revisar» en el kilometraje con el motivo del servidor (`revisionKm`) en el tooltip.
 *   · Acciones con icono: Editar · 🔧 Enviar a taller (apagada sin `flota:mantenimiento`) · Dar de
 *     baja; de baja: Editar · Reactivar.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Table` con la fila de filtros (placa, vehículo,
 * conductor habitual y «Hoy») y la paginación que la página lleva en la URL; acciones cuadradas de
 * `ui/RowActions` con su tooltip, como la pantalla de ejemplo del DS.
 *
 * UN VEHÍCULO SIN CONDUCTOR HABITUAL NO SE PROPONE AUTOMÁTICAMENTE al planificar el día; la regla
 * no cambia, solo cómo se señala.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useMemo, type FC } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import Badge from "../ui/Badge.tsx";
import RowActions, { type AccionFila } from "../ui/RowActions.tsx";
import Table, { type PaginacionControlada } from "../ui/Table.tsx";
import Tooltip from "../ui/Tooltip.tsx";
import EstadoRegistroFlota from "./EstadoRegistroFlota.tsx";
import type { DisponibilidadDeVehiculo } from "../../interfaces/Flota.ts";
import type { Conductor, Vehiculo } from "../../interfaces/Transporte.ts";
import {
  conductoresHabitualesDe,
  documentosPorVencer,
  formatoKilometraje,
  mesAnio,
  normalizarPlaca,
  textoDisponibilidad,
  textoDocumentos,
  motivoParaEliminar,
  textoRevisionKm,
  textoVehiculo,
  varianteDocumentos,
} from "../../utils/flota.util.ts";

/** El motivo de «Enviar a taller» apagado, sin el permiso `flota:mantenimiento`. */
export const SIN_PERMISO_MANTENIMIENTO = "No tiene permiso para programar mantenimiento.";

type TablaVehiculosProps = {
  vehiculos: Vehiculo[];
  /** El maestro entero de conductores, para saber quién lleva cada placa. */
  conductores: Conductor[];
  procesando: boolean;
  /** Barras de carga en lugar de las filas. */
  cargando?: boolean;
  /** El id de la fila recién guardada (se resalta durante `MS_RESALTADO`). */
  resaltado: number | null;
  mensajeVacio: string;
  /** La página y el tamaño, que la página lleva en la URL; sin ella, todas las filas. */
  paginacion?: PaginacionControlada;
  /** La disponibilidad de cada vehículo en la fecha elegida; sin dato, la celda dice «—». */
  disponibilidad: ReadonlyMap<number, DisponibilidadDeVehiculo>;
  /** Con `flota:mantenimiento`; sin él, «Enviar a taller» se ve apagado con su motivo. */
  puedeProgramar: boolean;
  onProgramar: (vehiculo: Vehiculo) => void;
  onEditar: (vehiculo: Vehiculo) => void;
  onDarDeBaja: (vehiculo: Vehiculo) => void;
  /** Borrado definitivo (2026-11-25); apagado si el vehículo tiene historial. */
  onEliminar?: (vehiculo: Vehiculo) => void;
  onReactivar: (vehiculo: Vehiculo) => void;
};

const Vacio: FC = () => <span className="text-app-muted">—</span>;

/** «08/2027 · 01/2027», «08/2027 · —» o `null` si no tiene ninguna. */
const fechasDocumentos = (vehiculo: Vehiculo): string | null => {
  const { matriculaVencimiento: matricula, soatVencimiento: soat } = vehiculo;
  if (!matricula && !soat) return null;
  return `${matricula ? mesAnio(matricula) : "—"} · ${soat ? mesAnio(soat) : "—"}`;
};

/**
 * La celda «Hoy»: un distintivo con palabra (regla 6), en los colores de la pantalla de ejemplo del
 * DS (Disponible verde, Asignado azul, En taller naranja).
 */
const CeldaHoy: FC<{ vehiculo: Vehiculo; fila: DisponibilidadDeVehiculo | undefined }> = ({
  vehiculo,
  fila,
}) => {
  const texto = textoDisponibilidad(fila, vehiculo.activo);
  if (texto === "—") return <Vacio />;
  // De baja: con cuándo y quién en el tooltip (`textoDeBaja`), como la antigua columna Estado.
  if (texto === "De baja") return <EstadoRegistroFlota enUso={false} textoEnUso="Activo" registro={vehiculo} />;
  if (fila?.disponibilidad === "EN_TALLER") {
    const motivo = fila.enTaller?.motivo ?? "Sin motivo registrado";
    return (
      <Tooltip texto={motivo}>
        <span tabIndex={0} className="inline-flex">
          <Badge variante="warning">
            {texto}
            <span className="sr-only">: {motivo}</span>
          </Badge>
        </span>
      </Tooltip>
    );
  }
  return <Badge variante={texto === "Asignado" ? "info" : "success"}>{texto}</Badge>;
};

/** El texto de «Hoy» por el que se filtra: «En taller» sin la fecha de vuelta. */
const textoFiltroHoy = (texto: string): string => (texto.startsWith("En taller") ? "En taller" : texto);

const TablaVehiculos: FC<TablaVehiculosProps> = ({
  vehiculos,
  conductores,
  procesando,
  cargando = false,
  resaltado,
  mensajeVacio,
  paginacion,
  disponibilidad,
  puedeProgramar,
  onProgramar,
  onEditar,
  onDarDeBaja,
  onEliminar,
  onReactivar,
}) => {
  const columnas = useMemo((): ColumnDef<Vehiculo>[] => {
    const accionesDe = (vehiculo: Vehiculo): AccionFila[] => {
      const placa = normalizarPlaca(vehiculo.placa);
      const acciones: AccionFila[] = [
        { icono: "editar", etiqueta: "Editar", nombreAccesible: `Editar ${placa}`, onClick: () => onEditar(vehiculo) },
      ];
      if (vehiculo.activo) {
        acciones.push(
          {
            icono: "mantenimiento",
            // Con texto se lee «Taller» (2026-12-02): cabe en 1366; el nombre accesible lo dice entero.
            etiqueta: "Taller",
            nombreAccesible: `Enviar a taller ${placa}`,
            motivo: puedeProgramar ? null : SIN_PERMISO_MANTENIMIENTO,
            onClick: () => onProgramar(vehiculo),
          },
          {
            icono: "desactivar",
            etiqueta: "Dar de baja",
            nombreAccesible: `Dar de baja ${placa}`,
            tono: "peligro",
            onClick: () => onDarDeBaja(vehiculo),
          },
        );
      } else {
        acciones.push({
          icono: "activar",
          etiqueta: "Reactivar",
          nombreAccesible: `Reactivar ${placa}`,
          tono: "exito",
          onClick: () => onReactivar(vehiculo),
        });
      }
      if (onEliminar) {
        acciones.push({
          icono: "eliminar",
          etiqueta: "Eliminar",
          nombreAccesible: `Eliminar ${placa}`,
          peligro: true,
          motivo: motivoParaEliminar(vehiculo),
          onClick: () => onEliminar(vehiculo),
        });
      }
      return acciones;
    };

    return [
      {
        id: "placa",
        header: "Placa",
        accessorFn: (vehiculo) => normalizarPlaca(vehiculo.placa),
        meta: { tipoCelda: "id", filtro: { tipo: "texto" }, claseCelda: "whitespace-nowrap" },
        cell: ({ row }) => <span className="app-id">{normalizarPlaca(row.original.placa)}</span>,
      },
      {
        id: "vehiculo",
        header: "Vehículo",
        accessorFn: (vehiculo) => textoVehiculo(vehiculo).texto,
        meta: { filtro: { tipo: "texto" } },
        cell: ({ row }) => {
          const { texto, faltaAnio } = textoVehiculo(row.original);
          return (
            <div className="flex flex-col leading-tight">
              <span>{texto}</span>
              {faltaAnio && <span className="text-xs text-aviso-texto">Falta año</span>}
            </div>
          );
        },
      },
      {
        id: "asientos",
        header: "Asientos",
        meta: { tipoCelda: "numero" },
        cell: ({ row }) => row.original.asientos ?? "—",
      },
      {
        id: "kilometraje",
        header: "Kilometraje",
        meta: { claseCelda: "whitespace-nowrap" },
        cell: ({ row }) => {
          const vehiculo = row.original;
          const revision = vehiculo.revisionKm ?? null;
          if (vehiculo.kilometraje == null) return <Vacio />;
          return (
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              {formatoKilometraje(vehiculo.kilometraje)}
              {revision && (
                <Tooltip texto={textoRevisionKm(revision)}>
                  <span tabIndex={0} className="inline-flex">
                    <Badge variante="warning">
                      Revisar
                      <span className="sr-only">: {textoRevisionKm(revision)}</span>
                    </Badge>
                  </span>
                </Tooltip>
              )}
            </span>
          );
        },
      },
      {
        id: "documentos",
        header: "Matrícula · SOAT",
        cell: ({ row }) => {
          const vehiculo = row.original;
          const fechas = fechasDocumentos(vehiculo);
          if (!fechas) return <Vacio />;
          return (
            <div className="flex flex-col items-start gap-0.5 leading-tight">
              <span className="whitespace-nowrap">{fechas}</span>
              {vehiculo.documentos && documentosPorVencer(vehiculo) && (
                <Badge variante={varianteDocumentos(vehiculo.documentos.estado)}>
                  {textoDocumentos(vehiculo.documentos)}
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        id: "conductor",
        header: "Conductor habitual",
        accessorFn: (vehiculo) =>
          conductoresHabitualesDe(vehiculo.id, conductores)
            .map((conductor) => conductor.nombreCompleto)
            .join(" "),
        meta: { filtro: { tipo: "texto" } },
        cell: ({ row }) => {
          const habituales = conductoresHabitualesDe(row.original.id, conductores);
          if (habituales.length === 0) return <Vacio />;
          return (
            <ul className="flex flex-col">
              {habituales.map((conductor) => (
                <li key={conductor.id}>{conductor.nombreCompleto}</li>
              ))}
            </ul>
          );
        },
      },
      {
        id: "hoy",
        header: "Hoy",
        accessorFn: (vehiculo) =>
          textoFiltroHoy(textoDisponibilidad(disponibilidad.get(vehiculo.id), vehiculo.activo)),
        meta: { filtro: { tipo: "opciones" }, claseCelda: "whitespace-nowrap" },
        cell: ({ row }) => <CeldaHoy vehiculo={row.original} fila={disponibilidad.get(row.original.id)} />,
      },
      {
        id: "acciones",
        header: "Acciones",
        meta: { claseCelda: "whitespace-nowrap", claseCabecera: "text-right" },
        cell: ({ row }) => (
          /* Nueve columnas: con texto desde 1440 px; a 1366, iconos con tooltip y sin scroll (2026-12-02). */
          <RowActions
            acciones={accionesDe(row.original)}
            procesando={procesando}
            conTexto
            anchoConTexto={1440}
            className="justify-end"
          />
        ),
      },
    ];
  }, [conductores, disponibilidad, procesando, puedeProgramar, onProgramar, onEditar, onDarDeBaja, onEliminar, onReactivar]);

  return (
    <Table
      etiqueta="Vehículos"
      columnas={columnas}
      datos={vehiculos}
      idFila={(vehiculo) => String(vehiculo.id)}
      filtros
      cargando={cargando}
      vacio={{ icono: "flota", titulo: mensajeVacio }}
      paginacionControlada={paginacion}
      atributosFila={(vehiculo) => ({ "data-resaltado": vehiculo.id === resaltado || undefined })}
      claseFila={(vehiculo) => (vehiculo.id === resaltado ? "bg-exito-fondo" : undefined)}
    />
  );
};

export default TablaVehiculos;

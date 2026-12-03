/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de flota
 * Archivo: TablaConductores.tsx
 * Responsabilidad: La pestaña «Conductores» de «Flota y garajes»: conductor, identificación con el
 *                  teléfono, licencia, vehículo habitual, sector con el turno base y el turno fijo,
 *                  estado y acciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-20
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REDISEÑO DEL 2026-10-14. De once columnas a siete: la cédula y la licencia bajan bajo el
 * nombre, y el parqueadero, bajo el vehículo. Las filas llegan filtradas por la página.
 *
 * LO QUE FALTA SE DICE EN LA CELDA DONDE FALTA, con el efecto en el `title` (regla 6):
 *   · «⚠ Sin vehículo» — sin habitual, o con uno dado de baja: la DAF no puede proponerle placa.
 *   · «⚠ Sin jornada» — sin jornada laboral (2026-10-23) no se le asigna transporte.
 *   · «Sin patrón» — la propuesta del mes no tiene qué seguir.
 * Son los tres `faltantes` del servidor; el indicador «Conductores con datos incompletos» los
 * cuenta.
 *
 * AJUSTES FINALES (2026-10-15): la cédula sale de debajo del nombre a su propia columna
 * «Identificación», «Contacto» pasa a «Teléfono» y bajo el nombre queda solo «Licencia X».
 * «De baja» dice en su tooltip cuándo y quién (`EstadoRegistroFlota`).
 *
 * AUSENCIAS (2026-10-16): en «Estado», el distintivo «Ausente dd/mm–dd/mm» (en curso) o
 * «Ausencia dd/mm–dd/mm» (próxima).
 *
 * PROTOTIPO DE FLOTA (2026-11-24, F1–F4): columna «Licencia» con el tipo y «vence mm/aaaa», o
 * «Falta fecha de vencimiento» en naranja; «Patrón» pasa a «Turno fijo» (D1: el mismo patrón, «—»
 * si no tiene).
 *
 * TURNO BASE (2026-11-25, solo presentación): la columna pasa a «Sector · turno» y, en lugar de la
 * jornada laboral, dice «Turno base: Día» —el mismo término de Turnos de conductores, que la página
 * lee de la matriz del mes— o «—». «⚠ Sin jornada» se conserva cuando falta la jornada.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Table` con la fila de filtros (conductor,
 * identificación, licencia, vehículo, sector y estado), la paginación de la página y las acciones
 * cuadradas de `ui/RowActions` (Editar · Turnos · Dar de baja o Reactivar · Eliminar). La cédula y
 * la placa van con `app-id`; el teléfono, desde el 2026-11-27, en cifras tabulares del tamaño de las
 * demás celdas (`tipoCelda: "numero"`), sin el chip pequeño.
 *
 * ACCIONES CON TEXTO Y PANEL DE TURNOS (2026-12-02, plan `PLAN-flota-acciones-texto-panel-turnos.md`):
 * las acciones van con icono y rótulo en una fila (`RowActions conTexto`); «Eliminar» apagado dice el
 * motivo del servidor (`motivoParaEliminar`). Para dejarles sitio salen las columnas «Teléfono» y
 * «Turno fijo»: el teléfono va bajo la cédula («Tel. …» o «Sin teléfono» en aviso) y el turno fijo
 * bajo el sector («Turno base: Día · sin turno fijo»). «Turnos» abre el panel lateral de la página.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useMemo, type FC } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import FichasPatron from "./FichasPatron.tsx";
import EstadoRegistroFlota from "./EstadoRegistroFlota.tsx";
import Iconos from "../common/Iconos.tsx";
import Badge from "../ui/Badge.tsx";
import { CeldaPersona } from "../ui/Celda.tsx";
import RowActions, { type AccionFila } from "../ui/RowActions.tsx";
import Table, { type PaginacionControlada } from "../ui/Table.tsx";
import type { AusenciaDeLaFlota } from "../../interfaces/Flota.ts";
import type { Conductor, Vehiculo } from "../../interfaces/Transporte.ts";
import { fechaCorta } from "../../utils/ausencias.util.ts";
import { NOMBRE_ESTADO_DISPONIBILIDAD } from "../../utils/personal.util.ts";
import {
  descripcionVisible,
  mesAnio,
  motivoParaEliminar,
  NOMBRE_SECTOR,
  normalizarPlaca,
  tieneVehiculoUtil,
} from "../../utils/flota.util.ts";
import { useJornadasLaborales } from "../../hooks/useJornadasLaborales.ts";
import { nombreDeJornada } from "../../utils/jornadaLaboral.util.ts";

const AYUDA_SIN_JORNADA = "Sin jornada laboral no se le asigna transporte.";
const AYUDA_SIN_VEHICULO = "Sin vehículo habitual activo, la DAF no puede proponerle placa.";

type TablaConductoresProps = {
  conductores: Conductor[];
  /** La flota, para saber el tipo del vehículo habitual: la descripción que solo lo repite no se pinta. */
  vehiculos?: Vehiculo[];
  procesando: boolean;
  /** Barras de carga en lugar de las filas. */
  cargando?: boolean;
  resaltado: number | null;
  mensajeVacio: string;
  /** La página y el tamaño, que la página lleva en la URL; sin ella, todas las filas. */
  paginacion?: PaginacionControlada;
  onEditar: (conductor: Conductor) => void;
  onDarDeBaja: (conductor: Conductor) => void;
  /** Borrado definitivo (2026-11-25); apagado si el conductor tiene historial. */
  onEliminar?: (conductor: Conductor) => void;
  onReactivar: (conductor: Conductor) => void;
  /**
   * La ausencia a mostrar de cada conductor (en curso o próxima), por `conductorId` (2026-10-16).
   * Sale de UNA consulta de la flota; sin ella no hay distintivo.
   */
  ausencias?: Record<number, AusenciaDeLaFlota>;
  /**
   * «Turnos»: abre el panel lateral con el mes del conductor (2026-12-02). Sin él (sin
   * `flota:administrar`), la acción no se ofrece.
   */
  onTurnos?: (conductor: Conductor) => void;
  /** El turno base de cada conductor en el mes («Día»), por id; sin dato, «—». */
  turnosBase?: ReadonlyMap<number, string>;
};

const TablaConductores: FC<TablaConductoresProps> = ({
  conductores,
  vehiculos = [],
  procesando,
  cargando = false,
  resaltado,
  mensajeVacio,
  paginacion,
  onEditar,
  onDarDeBaja,
  onEliminar,
  onReactivar,
  ausencias,
  onTurnos,
  turnosBase,
}) => {
  // La jornada laboral (2026-10-23): el conductor guarda el id y aquí se pinta el nombre.
  const { jornadas } = useJornadasLaborales();

  const columnas = useMemo((): ColumnDef<Conductor>[] => {
    const accionesDe = (conductor: Conductor): AccionFila[] => {
      const nombre = conductor.nombreCompleto;
      const acciones: AccionFila[] = [
        { icono: "editar", etiqueta: "Editar", nombreAccesible: `Editar ${nombre}`, onClick: () => onEditar(conductor) },
      ];
      if (onTurnos) {
        acciones.push({
          icono: "ausencias",
          etiqueta: "Turnos",
          nombreAccesible: `Turnos de ${nombre}`,
          motivo: conductor.activo ? null : "Un conductor de baja no tiene turnos: reactívelo primero.",
          onClick: () => onTurnos(conductor),
        });
      }
      acciones.push(
        conductor.activo
          ? {
              icono: "desactivar",
              etiqueta: "Dar de baja",
              nombreAccesible: `Dar de baja ${nombre}`,
              tono: "peligro",
              onClick: () => onDarDeBaja(conductor),
            }
          : {
              icono: "activar",
              etiqueta: "Reactivar",
              nombreAccesible: `Reactivar ${nombre}`,
              tono: "exito",
              onClick: () => onReactivar(conductor),
            },
      );
      if (onEliminar) {
        acciones.push({
          icono: "eliminar",
          etiqueta: "Eliminar",
          nombreAccesible: `Eliminar ${nombre}`,
          peligro: true,
          motivo: motivoParaEliminar(conductor),
          onClick: () => onEliminar(conductor),
        });
      }
      return acciones;
    };

    return [
      {
        id: "conductor",
        header: "Conductor",
        accessorFn: (conductor) => conductor.nombreCompleto,
        meta: { filtro: { tipo: "texto" } },
        cell: ({ row }) => (
          <CeldaPersona nombre={row.original.nombreCompleto}>
            <span className={`font-semibold ${row.original.activo ? "text-app-strong" : "text-app-muted"}`}>
              {row.original.nombreCompleto}
            </span>
          </CeldaPersona>
        ),
      },
      {
        id: "identificacion",
        header: "Identificación",
        accessorFn: (conductor) => conductor.cedula,
        meta: { tipoCelda: "id", filtro: { tipo: "texto" }, claseCelda: "whitespace-nowrap" },
        cell: ({ row }) => (
          <div className="flex flex-col items-start gap-0.5 leading-tight">
            <span className="app-id">{row.original.cedula}</span>
            {row.original.telefono?.trim() ? (
              <span className="text-xs tabular-nums text-app-muted">Tel. {row.original.telefono}</span>
            ) : (
              <span className="text-xs text-aviso-texto">Sin teléfono</span>
            )}
          </div>
        ),
      },
      {
        id: "licencia",
        header: "Licencia",
        accessorFn: (conductor) =>
          conductor.licenciaTipo ? `Tipo ${conductor.licenciaTipo}` : "Sin licencia",
        meta: { filtro: { tipo: "opciones" } },
        cell: ({ row }) => {
          const conductor = row.original;
          return (
            <div className="flex flex-col leading-tight">
              <span>{conductor.licenciaTipo ? `Tipo ${conductor.licenciaTipo}` : "Sin licencia"}</span>
              {conductor.licenciaVencimiento ? (
                <span className="text-xs text-app-muted">vence {mesAnio(conductor.licenciaVencimiento)}</span>
              ) : (
                <span className="text-xs text-aviso-texto">Falta fecha de vencimiento</span>
              )}
            </div>
          );
        },
      },
      {
        id: "vehiculo",
        header: "Vehículo habitual",
        accessorFn: (conductor) =>
          conductor.vehiculoHabitual && tieneVehiculoUtil(conductor)
            ? normalizarPlaca(conductor.vehiculoHabitual.placa)
            : "Sin vehículo",
        meta: { filtro: { tipo: "texto" } },
        cell: ({ row }) => {
          const conductor = row.original;
          const habitual = conductor.vehiculoHabitual;
          const descripcionHabitual = habitual
            ? descripcionVisible({
                descripcion: habitual.descripcion,
                tipo: vehiculos.find((uno) => uno.id === habitual.id)?.tipo ?? null,
              })
            : null;
          return (
            <div className="flex flex-col items-start gap-0.5 leading-tight">
              {habitual && tieneVehiculoUtil(conductor) ? (
                <>
                  <span className="app-id">{normalizarPlaca(habitual.placa)}</span>
                  {descripcionHabitual && (
                    <span className="text-xs leading-tight text-app-muted">{descripcionHabitual}</span>
                  )}
                </>
              ) : (
                <Badge variante="warning" title={AYUDA_SIN_VEHICULO}>
                  ⚠ Sin vehículo
                  <span className="sr-only">: {AYUDA_SIN_VEHICULO}</span>
                </Badge>
              )}
              {conductor.parqueaderoAutorizado && (
                <Badge variante="outline">
                  <Iconos nombre="parqueadero" /> Parqueadero autorizado
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        id: "sector",
        header: "Sector · turno",
        accessorFn: (conductor) => (conductor.sector ? NOMBRE_SECTOR[conductor.sector] : "Sin sector"),
        meta: { filtro: { tipo: "opciones" } },
        cell: ({ row }) => {
          const conductor = row.original;
          const base = turnosBase?.get(conductor.id);
          return (
            <div className="flex flex-col items-start gap-0.5 leading-tight">
              <span>{conductor.sector ? NOMBRE_SECTOR[conductor.sector] : "Sin sector"}</span>
              <span className="text-xs leading-tight text-app-muted">
                {`Turno base: ${base ?? "—"} · `}
                {conductor.patronRotacion?.trim() ? (
                  <span className="inline-flex items-center gap-1">
                    Turno fijo: <FichasPatron patron={conductor.patronRotacion} />
                  </span>
                ) : (
                  "sin turno fijo"
                )}
              </span>
              {!nombreDeJornada(conductor.jornadaLaboralId, jornadas) && (
                <Badge variante="warning" title={AYUDA_SIN_JORNADA}>
                  ⚠ Sin jornada
                  <span className="sr-only">: {AYUDA_SIN_JORNADA}</span>
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        id: "estado",
        header: "Estado",
        accessorFn: (conductor) => (conductor.activo ? "Activo" : "De baja"),
        meta: { filtro: { tipo: "opciones" } },
        cell: ({ row }) => {
          const conductor = row.original;
          const ausencia = ausencias?.[conductor.id];
          return (
            <>
              <EstadoRegistroFlota enUso={conductor.activo} textoEnUso="Activo" registro={conductor} />
              {/* Regla 6: el texto dice si está ausente hoy o si lo estará, y las fechas. */}
              {ausencia && (
                <span className="mt-1 block">
                  <Badge variante="warning" title={NOMBRE_ESTADO_DISPONIBILIDAD[ausencia.estado]}>
                    {`${ausencia.momento === "PROXIMA" ? "Ausencia" : "Ausente"} ${fechaCorta(ausencia.desde)}–${fechaCorta(ausencia.hasta)}`}
                  </Badge>
                </span>
              )}
            </>
          );
        },
      },
      {
        id: "acciones",
        header: "Acciones",
        meta: { claseCelda: "whitespace-nowrap", claseCabecera: "text-right" },
        cell: ({ row }) => (
          <RowActions acciones={accionesDe(row.original)} procesando={procesando} conTexto className="justify-end" />
        ),
      },
    ];
  }, [vehiculos, procesando, onEditar, onDarDeBaja, onEliminar, onReactivar, ausencias, onTurnos, turnosBase, jornadas]);

  return (
    <Table
      etiqueta="Conductores"
      columnas={columnas}
      datos={conductores}
      idFila={(conductor) => String(conductor.id)}
      filtros
      cargando={cargando}
      vacio={{ icono: "personal", titulo: mensajeVacio }}
      paginacionControlada={paginacion}
      atributosFila={(conductor) => ({ "data-resaltado": conductor.id === resaltado || undefined })}
      claseFila={(conductor) => (conductor.id === resaltado ? "bg-exito-fondo" : undefined)}
    />
  );
};

export default TablaConductores;

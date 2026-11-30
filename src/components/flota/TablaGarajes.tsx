/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: TablaGarajes.tsx
 * Responsabilidad: La pestaña «Garajes autorizados»: garaje, dirección, zonal, capacidad, uso
 *                  reciente, estado y acciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A `PanelUbicaciones` (2026-10-14): sin combo de zonal en la fila ni alta en línea, y
 * una sola baja (D2: «vigente» = activo y autorizado).
 *
 * PROTOTIPO DE FLOTA (2026-11-24, G1–G5):
 *   · «Dirección» y «Capacidad» («X de N hoy»: X = vehículos con destino aquí HOY, del servidor).
 *   · «Uso reciente»: chips «PMA-7895 · hoy» (azul), «· programado mañana» (verde) y «· hace N d»
 *     (gris), del más reciente, como mucho tres y «+N». La ventana (45 días) la aplica el servidor.
 *   · Sin zonal: «⚠ Sin zonal · no se sugerirá» y el botón «Asignar zonal», que abre el cajón con
 *     la zonal enfocada. La regla no cambia: solo los garajes con zonal se sugieren.
 *   · Un nombre que parece de prueba (D6) dice «Parece un registro de prueba» en naranja.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Table` con la fila de filtros de texto (garaje,
 * dirección y zonal: ningún combo en la tabla, D2), la paginación de la página y las acciones
 * cuadradas de `ui/RowActions`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useMemo, type FC } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import EstadoRegistroFlota from "./EstadoRegistroFlota.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import RowActions, { type AccionFila } from "../ui/RowActions.tsx";
import Table, { type PaginacionControlada } from "../ui/Table.tsx";
import type { UbicacionFlota } from "../../interfaces/Transporte.ts";
import {
  esGarajeVigente,
  normalizarPlaca,
  MOTIVO_NO_ELIMINABLE,
  pareceDePrueba,
  textoUsoGaraje,
  USOS_VISIBLES,
} from "../../utils/flota.util.ts";

const AYUDA_SIN_ZONAL = "Al planificar el día solo se sugieren los garajes con zonal.";

type TablaGarajesProps = {
  garajes: UbicacionFlota[];
  /** Hoy en Quito, para «hoy», «programado mañana» y «hace N d». */
  hoy: string;
  procesando: boolean;
  /** Barras de carga en lugar de las filas. */
  cargando?: boolean;
  resaltado: number | null;
  mensajeVacio: string;
  /** La página y el tamaño, que la página lleva en la URL; sin ella, todas las filas. */
  paginacion?: PaginacionControlada;
  onEditar: (garaje: UbicacionFlota) => void;
  /** «Asignar zonal»: el mismo cajón, con el selector de zonal enfocado. */
  onAsignarZonal: (garaje: UbicacionFlota) => void;
  onDarDeBaja: (garaje: UbicacionFlota) => void;
  /** Borrado definitivo (2026-11-25); apagado si el garaje tiene usos registrados. */
  onEliminar?: (garaje: UbicacionFlota) => void;
  onReactivar: (garaje: UbicacionFlota) => void;
};

const Vacio: FC = () => <span className="text-app-muted">—</span>;

/** La familia del chip de uso: hoy azul, programado verde, pasado gris (con palabra, regla 6). */
const varianteUso = (fecha: string, hoy: string) =>
  fecha === hoy ? "info" : fecha > hoy ? "success" : "ghost";

/** La dirección sin «, Quito» al final. */
const direccionVisible = (garaje: UbicacionFlota): string =>
  garaje.direccion?.trim().replace(/,\s*Quito$/i, "") ?? "";

const TablaGarajes: FC<TablaGarajesProps> = ({
  garajes,
  hoy,
  procesando,
  cargando = false,
  resaltado,
  mensajeVacio,
  paginacion,
  onEditar,
  onAsignarZonal,
  onDarDeBaja,
  onEliminar,
  onReactivar,
}) => {
  const columnas = useMemo((): ColumnDef<UbicacionFlota>[] => {
    const accionesDe = (garaje: UbicacionFlota): AccionFila[] => {
      const nombre = garaje.nombre;
      const acciones: AccionFila[] = [
        { icono: "editar", etiqueta: "Editar", nombreAccesible: `Editar ${nombre}`, onClick: () => onEditar(garaje) },
        esGarajeVigente(garaje)
          ? {
              icono: "desactivar",
              etiqueta: "Dar de baja",
              nombreAccesible: `Dar de baja ${nombre}`,
              tono: "peligro",
              onClick: () => onDarDeBaja(garaje),
            }
          : {
              icono: "activar",
              etiqueta: "Reactivar",
              nombreAccesible: `Reactivar ${nombre}`,
              tono: "exito",
              onClick: () => onReactivar(garaje),
            },
      ];
      if (onEliminar) {
        acciones.push({
          icono: "eliminar",
          etiqueta: "Eliminar",
          nombreAccesible: `Eliminar ${nombre}`,
          peligro: true,
          motivo: garaje.eliminable === false ? MOTIVO_NO_ELIMINABLE : null,
          onClick: () => onEliminar(garaje),
        });
      }
      return acciones;
    };

    return [
      {
        id: "garaje",
        header: "Garaje",
        accessorFn: (garaje) => garaje.nombre,
        meta: { filtro: { tipo: "texto" } },
        cell: ({ row }) => {
          const garaje = row.original;
          return (
            <div className="flex flex-col leading-tight">
              <span className={`font-semibold ${esGarajeVigente(garaje) ? "text-app-strong" : "text-app-muted"}`}>
                {garaje.nombre}
              </span>
              {pareceDePrueba(garaje.nombre) && (
                <span className="text-xs text-aviso-texto">Parece un registro de prueba</span>
              )}
            </div>
          );
        },
      },
      {
        id: "direccion",
        header: "Dirección",
        accessorFn: direccionVisible,
        meta: { filtro: { tipo: "texto" } },
        cell: ({ row }) => direccionVisible(row.original) || <Vacio />,
      },
      {
        id: "zonal",
        header: "Zonal",
        accessorFn: (garaje) => garaje.zonal?.nombre ?? "Sin zonal",
        meta: { filtro: { tipo: "texto" } },
        cell: ({ row }) => {
          const garaje = row.original;
          if (garaje.zonal) return garaje.zonal.nombre;
          return (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variante="warning" title={AYUDA_SIN_ZONAL}>
                ⚠ Sin zonal · no se sugerirá
                <span className="sr-only">: {AYUDA_SIN_ZONAL}</span>
              </Badge>
              {esGarajeVigente(garaje) && (
                <Button
                  variante="ghost"
                  tamano="sm"
                  onClick={() => onAsignarZonal(garaje)}
                  aria-label={`Asignar zonal a ${garaje.nombre}`}
                >
                  Asignar zonal
                </Button>
              )}
            </div>
          );
        },
      },
      {
        id: "capacidad",
        header: "Capacidad",
        meta: { tipoCelda: "numero", claseCelda: "whitespace-nowrap" },
        cell: ({ row }) =>
          row.original.capacidad ? `${row.original.ocupadosHoy ?? 0} de ${row.original.capacidad} hoy` : <Vacio />,
      },
      {
        id: "uso",
        header: "Uso reciente",
        cell: ({ row }) => {
          const garaje = row.original;
          const usos = garaje.usos ?? [];
          if (usos.length === 0) return <span className="text-app-muted">Sin uso reciente</span>;
          return (
            <ul className="flex flex-wrap gap-1" aria-label={`Uso reciente de ${garaje.nombre}`}>
              {usos.slice(0, USOS_VISIBLES).map((uso) => (
                <li key={uso.vehiculoId}>
                  <Badge variante={varianteUso(uso.ultimaFecha, hoy)}>
                    {`${normalizarPlaca(uso.placa)} · ${textoUsoGaraje(uso.ultimaFecha, hoy)}`}
                  </Badge>
                </li>
              ))}
              {usos.length > USOS_VISIBLES && (
                <li>
                  <Badge
                    variante="ghost"
                    title={usos
                      .slice(USOS_VISIBLES)
                      .map((uso) => `${normalizarPlaca(uso.placa)} · ${textoUsoGaraje(uso.ultimaFecha, hoy)}`)
                      .join(", ")}
                  >
                    +{usos.length - USOS_VISIBLES}
                  </Badge>
                </li>
              )}
            </ul>
          );
        },
      },
      {
        id: "estado",
        header: "Estado",
        cell: ({ row }) => (
          <EstadoRegistroFlota enUso={esGarajeVigente(row.original)} textoEnUso="Vigente" registro={row.original} />
        ),
      },
      {
        id: "acciones",
        header: "Acciones",
        meta: { claseCelda: "whitespace-nowrap", claseCabecera: "text-right" },
        cell: ({ row }) => (
          <RowActions acciones={accionesDe(row.original)} procesando={procesando} className="justify-end" />
        ),
      },
    ];
  }, [hoy, procesando, onEditar, onAsignarZonal, onDarDeBaja, onEliminar, onReactivar]);

  return (
    <Table
      etiqueta="Garajes autorizados"
      columnas={columnas}
      datos={garajes}
      idFila={(garaje) => String(garaje.id)}
      filtros
      cargando={cargando}
      vacio={{ icono: "parqueadero", titulo: mensajeVacio }}
      paginacionControlada={paginacion}
      atributosFila={(garaje) => ({ "data-resaltado": garaje.id === resaltado || undefined })}
      claseFila={(garaje) => (garaje.id === resaltado ? "bg-exito-fondo" : undefined)}
    />
  );
};

export default TablaGarajes;

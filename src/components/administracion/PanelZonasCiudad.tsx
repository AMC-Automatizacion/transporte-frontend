/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Zonas de la ciudad
 * Archivo: PanelZonasCiudad.tsx
 * Responsabilidad: Tabla de las zonas de la ciudad, la lista maestra de las zonales.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-05
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LAS ZONALES SALEN DE AQUÍ (2026-11-05). Cada zonal de un formulario, la ficha de personal, la
 * flota, los tramos y la matriz de traslados apuntan a una zona de esta lista. Es la primera
 * pestaña de Catálogos del cuadro: no es de ningún formulario, por eso con ella activa el selector
 * del formulario no se muestra. Mismo permiso: `catalogos:administrar`.
 *
 * Solo la tabla: la página pone el panel, «+ Nueva zona», la nota y el cajón, y el estado
 * vive en `useZonasCiudad`. «Uso» va en una línea («6 formularios · 64 puntos»); el detalle
 * —operativos, fichas, garajes y en qué formularios está activa— va al tooltip de Eliminar y
 * Desactivar cuando están apagados (2026-11-06).
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Table` con `StatusBadge` y `RowActions`.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * DOS NIVELES (2026-12-01, plan `PLAN-catalogos-dos-niveles.md` §7 y §9): «Uso» en dos líneas
 * («N formularios» y «N puntos de encuentro») y las acciones en una fila (`AccionesCatalogo`), con
 * las mismas reglas del servidor (`puedeDesactivar`, `puedeEliminar`).
 */

import type { ColumnDef } from "@tanstack/react-table";
import type { FC } from "react";

import StatusBadge from "../ui/StatusBadge.tsx";
import Table from "../ui/Table.tsx";
import type { ZonaCiudad } from "../../interfaces/ZonaCiudad.ts";
import {
  MOTIVO_DMQ,
  motivoDesactivarZona,
  motivoEliminarZona,
  nombreSector,
} from "../../utils/zonaCiudad.util.ts";
import AccionesCatalogo from "../catalogos/AccionesCatalogo.tsx";

type PanelZonasCiudadProps = {
  zonas: ZonaCiudad[];
  cargando: boolean;
  procesandoId: number | null;
  resaltadoId: number | null;
  onEditar: (zona: ZonaCiudad) => void;
  onDesactivar: (zona: ZonaCiudad) => void;
  onReactivar: (zona: ZonaCiudad) => void;
  onEliminar: (zona: ZonaCiudad) => void;
};

const PanelZonasCiudad: FC<PanelZonasCiudadProps> = ({
  zonas,
  cargando,
  procesandoId,
  resaltadoId,
  onEditar,
  onDesactivar,
  onReactivar,
  onEliminar,
}) => {
  const columnas: ColumnDef<ZonaCiudad>[] = [
    {
      id: "zona",
      header: "Zona",
      cell: ({ row }) => (
        <>
          <span className="block font-semibold">{row.original.nombre}</span>
          <span className="app-id block text-xs">{row.original.codigo}</span>
        </>
      ),
    },
    {
      id: "sector",
      header: "Sector",
      cell: ({ row }) => nombreSector(row.original.sector),
    },
    {
      id: "uso",
      header: "Uso",
      cell: ({ row }) => {
        const { formularios, puntos } = row.original.uso;
        return (
          <span className="flex flex-col whitespace-nowrap text-13" data-uso-zona>
            <span className={formularios ? "text-app-strong" : "text-app-muted"}>
              {formularios === 0 ? "Sin formularios" : `${formularios} ${formularios === 1 ? "formulario" : "formularios"}`}
            </span>
            <span className="text-xs text-app-muted">
              {puntos === 1 ? "1 punto de encuentro" : `${puntos} puntos de encuentro`}
            </span>
          </span>
        );
      },
    },
    {
      id: "estado",
      header: "Estado",
      // El estado lleva color y palabra (regla 6).
      cell: ({ row }) => <StatusBadge estado={row.original.activo ? "Activa" : "Inactiva"} />,
    },
    {
      id: "acciones",
      header: "Acciones",
      cell: ({ row }) => {
        const zona = row.original;
        const nombre = `la zona ${zona.nombre}`;
        return (
          <AccionesCatalogo
            nombre={nombre}
            activo={zona.activo}
            procesando={procesandoId === zona.id}
            motivoNoEditar={zona.esDmq ? MOTIVO_DMQ : null}
            motivoNoDesactivar={motivoDesactivarZona(zona)}
            motivoNoEliminar={motivoEliminarZona(zona)}
            onEditar={() => onEditar(zona)}
            onDesactivar={() => onDesactivar(zona)}
            onActivar={() => onReactivar(zona)}
            onEliminar={() => onEliminar(zona)}
          />
        );
      },
      meta: { claseCelda: "w-px whitespace-nowrap", claseCabecera: "w-px text-right" },
    },
  ];

  return (
    <Table
      etiqueta="Zonas de la ciudad"
      columnas={columnas}
      datos={zonas}
      idFila={(zona) => String(zona.id)}
      cargando={cargando && zonas.length === 0}
      vacio={{ titulo: "No hay zonas de la ciudad registradas." }}
      paginacion={{ tamano: 10, etiqueta: "zonas" }}
      claseFila={(zona) => (resaltadoId === zona.id ? "bg-exito-fondo" : undefined)}
    />
  );
};

export default PanelZonasCiudad;

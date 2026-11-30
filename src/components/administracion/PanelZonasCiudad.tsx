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
 */

import type { ColumnDef } from "@tanstack/react-table";
import type { FC } from "react";

import RowActions from "../ui/RowActions.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import Table from "../ui/Table.tsx";
import type { ZonaCiudad } from "../../interfaces/ZonaCiudad.ts";
import {
  MOTIVO_DMQ,
  motivoDesactivarZona,
  motivoEliminarZona,
  nombreSector,
  textoUso,
} from "../../utils/zonaCiudad.util.ts";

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
      cell: ({ row }) => <span className="whitespace-nowrap text-xs">{textoUso(row.original.uso)}</span>,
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
          <RowActions
            className="justify-end"
            procesando={procesandoId === zona.id}
            acciones={[
              {
                icono: "editar",
                etiqueta: "Editar",
                nombreAccesible: `Editar ${nombre}`,
                motivo: zona.esDmq ? MOTIVO_DMQ : null,
                onClick: () => onEditar(zona),
              },
              zona.activo
                ? {
                    icono: "desactivar",
                    etiqueta: "Desactivar",
                    nombreAccesible: `Desactivar ${nombre}`,
                    tono: "peligro",
                    motivo: motivoDesactivarZona(zona),
                    onClick: () => onDesactivar(zona),
                  }
                : {
                    icono: "activar",
                    etiqueta: "Reactivar",
                    nombreAccesible: `Reactivar ${nombre}`,
                    tono: "exito",
                    onClick: () => onReactivar(zona),
                  },
              {
                icono: "eliminar",
                etiqueta: "Eliminar",
                nombreAccesible: `Eliminar ${nombre}`,
                peligro: true,
                motivo: motivoEliminarZona(zona),
                onClick: () => onEliminar(zona),
              },
            ]}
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

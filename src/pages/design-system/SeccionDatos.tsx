/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · catálogo
 * Archivo: SeccionDatos.tsx
 * Responsabilidad: La sección «Datos» del catálogo de `/dev/design-system`: cabecera de página,
 *                  panel con la tabla (normal, con filtros, con selección y barra de lote, vacía y
 *                  cargando), paginación y acciones de fila con el motivo de la apagada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Solo muestra los componentes de `components/ui/` con datos de ejemplo; no consulta al servidor.
 * La monta `pages/DesignSystemPage.tsx`.
 */

import type { ColumnDef } from "@tanstack/react-table";
import { useState, type FC } from "react";

import Button from "../../components/ui/Button.tsx";
import ChipPlazo from "../../components/ui/ChipPlazo.tsx";
import DataPanel from "../../components/ui/DataPanel.tsx";
import FilterBar, { FiltroSelect } from "../../components/ui/FilterBar.tsx";
import HeaderPage from "../../components/ui/HeaderPage.tsx";
import Pagination from "../../components/ui/Pagination.tsx";
import RowActions from "../../components/ui/RowActions.tsx";
import SegmentedControl from "../../components/ui/SegmentedControl.tsx";
import StatusBadge from "../../components/ui/StatusBadge.tsx";
import Table from "../../components/ui/Table.tsx";

type VehiculoEjemplo = { placa: string; modelo: string; garaje: string; estado: string };

const VEHICULOS: VehiculoEjemplo[] = [
  { placa: "PBA-1235", modelo: "Toyota Hilux", garaje: "Centro", estado: "Disponible" },
  { placa: "PBB-2210", modelo: "Chevrolet D-Max", garaje: "Norte", estado: "Asignado hoy" },
  { placa: "PBC-0098", modelo: "Nissan Frontier", garaje: "Sur", estado: "Taller" },
  { placa: "PBD-7741", modelo: "Toyota Hilux", garaje: "Centro", estado: "Disponible" },
  { placa: "PBE-3302", modelo: "Mazda BT-50", garaje: "Norte", estado: "Disponible" },
  { placa: "PBF-5120", modelo: "Kia Sportage", garaje: "Sur", estado: "Asignado hoy" },
  { placa: "PBG-6643", modelo: "Hyundai Tucson", garaje: "Centro", estado: "Taller" },
];

/** Las acciones de una fila: «Eliminar» se apaga, con su motivo, si el vehículo está asignado. */
const accionesDe = (vehiculo: VehiculoEjemplo) => (
  <RowActions
    acciones={[
      { icono: "editar", etiqueta: "Editar", nombreAccesible: `Editar ${vehiculo.placa}`, onClick: () => undefined },
      { icono: "verTurnos", etiqueta: "Turnos", nombreAccesible: `Turnos ${vehiculo.placa}`, onClick: () => undefined },
      {
        icono: "eliminar",
        etiqueta: "Eliminar",
        nombreAccesible: `Eliminar ${vehiculo.placa}`,
        peligro: true,
        motivo: vehiculo.estado === "Asignado hoy" ? "No se puede eliminar: asignado hoy" : null,
        onClick: () => undefined,
      },
    ]}
  />
);

const COLUMNAS: ColumnDef<VehiculoEjemplo>[] = [
  {
    accessorKey: "placa",
    header: "Placa",
    cell: (celda) => <span className="app-id">{celda.getValue<string>()}</span>,
    meta: { filtro: { tipo: "texto" } },
  },
  { accessorKey: "modelo", header: "Vehículo", meta: { filtro: { tipo: "texto" } } },
  {
    accessorKey: "garaje",
    header: "Garaje",
    cell: (celda) => `Garaje ${celda.getValue<string>()}`,
    meta: { filtro: { tipo: "opciones" } },
  },
  {
    accessorKey: "estado",
    header: "Estado",
    cell: (celda) => <StatusBadge estado={celda.getValue<string>()} />,
    meta: { filtro: { tipo: "opciones" } },
  },
  {
    id: "acciones",
    header: "Acciones",
    cell: (celda) => accionesDe(celda.row.original),
    meta: { claseCelda: "text-right", claseCabecera: "text-right" },
  },
];

const SeccionDatos: FC = () => {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [seleccionadas, setSeleccionadas] = useState<string[]>([]);
  const [pagina, setPagina] = useState(0);
  const [tamano, setTamano] = useState(10);
  const visibles = VEHICULOS.filter(
    (vehiculo) =>
      `${vehiculo.placa} ${vehiculo.modelo}`.toLowerCase().includes(busqueda.toLowerCase()) &&
      (estado === "" || vehiculo.estado === estado),
  );

  return (
    <section aria-labelledby="ds-seccion-datos" className="flex flex-col gap-6">
      <h2 id="ds-seccion-datos" className="text-base font-bold text-secondary">
        Datos · cabecera, panel, tabla, paginación y acciones de fila
      </h2>

      <HeaderPage
        kicker="Operativos"
        titulo="Registro de operativo"
        subtitulo="Complete los datos y envíe a aprobación antes del cierre."
        acciones={
          <>
            <ChipPlazo estado="porCerrar" texto="Cierra 1:49 PM · quedan 2 h 28 min" />
            <Button variante="outline" icono="descargar">
              Exportar
            </Button>
            <Button variante="primary" icono="agregar">
              Nuevo
            </Button>
          </>
        }
      />

      <DataPanel
        titulo="Listado de vehículos"
        contador={visibles.length}
        buscador={{ valor: busqueda, onCambio: setBusqueda, placeholder: "Buscar placa o modelo…" }}
        filtros={
          <FilterBar hayFiltros={estado !== "" || busqueda !== ""} onLimpiar={() => { setEstado(""); setBusqueda(""); }}>
            <SegmentedControl
              id="catalogo-estado"
              etiqueta="Estado"
              etiquetaOculta
              opciones={[
                { valor: "", nombre: "Todos" },
                { valor: "Disponible", nombre: "Disponibles" },
                { valor: "Taller", nombre: "En taller" },
              ]}
              valor={estado}
              onCambiar={setEstado}
            />
            <FiltroSelect etiqueta="Zonal" value="" onChange={() => undefined}>
              <option value="">Todas las zonales</option>
            </FiltroSelect>
          </FilterBar>
        }
        nota="Normal: búsqueda en la cabecera, filtros en UNA fila (FilterBar) y paginación siempre completa."
      >
        <Table
          columnas={COLUMNAS}
          datos={visibles}
          idFila={(vehiculo) => vehiculo.placa}
          etiqueta="Listado de vehículos"
          paginacion={{ tamano: 5, etiqueta: "vehículos" }}
        />
      </DataPanel>

      <DataPanel titulo="Con filtros y selección" nota="La fila de filtros va bajo los títulos; la barra de lote aparece al seleccionar.">
        <Table
          columnas={COLUMNAS}
          datos={VEHICULOS}
          idFila={(vehiculo) => vehiculo.placa}
          etiqueta="Vehículos con filtros"
          filtros
          seleccion={{
            seleccionadas,
            onCambio: setSeleccionadas,
            nombreFila: (vehiculo) => vehiculo.placa,
            acciones: (
              <Button variante="outline" tamano="sm">
                Marcar «Sale»
              </Button>
            ),
          }}
        />
      </DataPanel>

      <div className="grid gap-6 lg:grid-cols-2">
        <DataPanel titulo="Vacía">
          <Table
            columnas={COLUMNAS}
            datos={[]}
            idFila={(vehiculo) => vehiculo.placa}
            vacio={{ titulo: "No hay vehículos", texto: "Registre el primero con «Nuevo»." }}
          />
        </DataPanel>
        <DataPanel titulo="Cargando">
          <Table columnas={COLUMNAS} datos={VEHICULOS} idFila={(vehiculo) => vehiculo.placa} cargando />
        </DataPanel>
      </div>

      <DataPanel titulo="Paginación suelta">
        <Pagination
          pagina={pagina}
          tamano={tamano}
          total={137}
          onPagina={setPagina}
          onTamano={setTamano}
          etiqueta="registros"
          etiquetaNavegacion="Paginación suelta"
        />
      </DataPanel>
    </section>
  );
};

export default SeccionDatos;

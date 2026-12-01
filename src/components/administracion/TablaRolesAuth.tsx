/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Homologación de roles
 * Archivo: TablaRolesAuth.tsx
 * Responsabilidad: Mostrar la correspondencia entre los roles de Auth y los del módulo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-19
 *
 * SE MUESTRA EL IDENTIFICADOR, Y ES LO QUE MÁS IMPORTA. El nombre de Auth se puede
 * editar desde su pantalla de administración; el número no cambia. Quien compare esta
 * tabla con la de Auth debe hacerlo por el identificador, no por el rótulo, y para eso
 * tiene que verlo.
 *
 * EL ESTADO LLEVA COLOR **Y** PALABRA, regla 6 de CLAUDE.md: en un sistema llamado
 * cuadro de colores, ninguna información puede depender solo del color.
 *
 * PLANTILLA VISUAL (2026-10-24): el cambio de estado se lee «Desactivar» (antes «Retirar»): misma
 * acción, mismo `onDesactivar`.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Table` con `StatusBadge` y `RowActions`. La página la
 * lleva `usePaginaLocal` y se pinta con `ui/Pagination`, porque al guardar salta a la página de la
 * fila resaltada (la paginación interna de `Table` no sabe hacerlo).
 */

import type { ColumnDef } from "@tanstack/react-table";
import type { FC } from "react";

import Pagination from "../ui/Pagination.tsx";
import RowActions from "../ui/RowActions.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import Table from "../ui/Table.tsx";
import { usePaginaLocal } from "../../hooks/usePaginaLocal.ts";
import type { RolAuth } from "../../interfaces/RolAuth.ts";
import type { RolDepartamental } from "../../config/env.ts";

type TablaRolesAuthProps = {
  /**
   * Nombre legible de un rol. **Llega como propiedad y no se consulta aquí**: esta tabla
   * es presentacional, y quien habla con el servidor es la página. Sale del catálogo de
   * roles, no de un mapa escrito en el navegador.
   */
  nombreDe: (rol: RolDepartamental) => string;
  roles: RolAuth[];
  cargando: boolean;
  procesando: boolean;
  onEditar: (rol: RolAuth) => void;
  onDesactivar: (rol: RolAuth) => void;
  /** Id de Auth recién guardado: su fila se resalta unos segundos, junto al aviso breve. */
  resaltadoId?: number | null;
};

const TablaRolesAuth: FC<TablaRolesAuthProps> = ({
  roles,
  cargando,
  procesando,
  onEditar,
  onDesactivar,
  nombreDe,
  resaltadoId = null,
}) => {
  const pagina = usePaginaLocal(roles, resaltadoId, (rol) => rol.idAuth);

  const columnas: ColumnDef<RolAuth>[] = [
    {
      id: "idAuth",
      header: "Id en Auth",
      meta: { tipoCelda: "id" },
      cell: ({ row }) => <span className="app-id">{row.original.idAuth}</span>,
    },
    {
      id: "nombreAuth",
      header: "Nombre en Auth",
      cell: ({ row }) => row.original.nombreAuth,
    },
    {
      id: "rol",
      header: "Rol del cuadro",
      cell: ({ row }) => <span className="font-semibold">{nombreDe(row.original.rol)}</span>,
    },
    {
      id: "estado",
      header: "Estado",
      cell: ({ row }) => <StatusBadge estado={row.original.activo ? "Vigente" : "Desactivada"} />,
    },
    {
      id: "acciones",
      header: "Acciones",
      cell: ({ row }) => {
        const rol = row.original;
        const nombre = `el rol ${rol.idAuth}`;
        return (
          <RowActions
            className="justify-end"
            procesando={procesando}
            acciones={[
              {
                icono: "editar",
                etiqueta: "Editar",
                nombreAccesible: `Editar ${nombre}`,
                onClick: () => onEditar(rol),
              },
              ...(rol.activo
                ? [
                    {
                      icono: "desactivar" as const,
                      etiqueta: "Desactivar",
                      nombreAccesible: `Desactivar ${nombre}`,
                      tono: "peligro" as const,
                      onClick: () => onDesactivar(rol),
                    },
                  ]
                : []),
            ]}
          />
        );
      },
      meta: { claseCelda: "w-px whitespace-nowrap", claseCabecera: "w-px text-right" },
    },
  ];

  return (
    <div className="flex flex-col gap-2.5">
      <Table
        etiqueta="Correspondencias con Auth central"
        columnas={columnas}
        datos={pagina.filas}
        idFila={(rol) => String(rol.idAuth)}
        cargando={cargando && roles.length === 0}
        vacio={{
          titulo: "No hay ninguna correspondencia registrada.",
          texto: "Sin ella, nadie puede entrar desde Auth central.",
        }}
        claseFila={(rol) =>
          rol.idAuth === resaltadoId ? "bg-exito-fondo" : rol.activo ? undefined : "text-ayuda"
        }
      />
      <Pagination
        pagina={pagina.pagina}
        tamano={pagina.tamano}
        total={pagina.total}
        onPagina={pagina.irA}
        onTamano={pagina.cambiarTamano}
        ocultarSinRegistros
        etiqueta="correspondencias"
      />
    </div>
  );
};

export default TablaRolesAuth;

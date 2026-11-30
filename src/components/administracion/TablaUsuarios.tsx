/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Cuentas del módulo
 * Archivo: TablaUsuarios.tsx
 * Responsabilidad: Mostrar las cuentas del Cuadro de Colores y lo que les falta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-19
 *
 * DOS AUSENCIAS SE SEÑALAN EN LA PROPIA FILA, porque las dos impiden trabajar y ninguna
 * da error al crear la cuenta:
 *
 *   · SIN USUARIO DE AUTH, esa persona **no puede entrar**. La cuenta existe, está
 *     activa, y aun así el canje no la encuentra.
 *   · SIN FICHA DE PERSONAL, no recibe órdenes de servicio: P-06 le responde que su
 *     usuario no tiene ficha asociada. Le pasó a `ffnavarrete`, y el fallo no se vio al
 *     darle de alta sino al intentar descargar una orden.
 *
 * Se escriben con palabra y no con un guion: «—» las haría parecer datos que alguien
 * olvidó cargar y que el siguiente administrador «completaría» sin saber qué pone.
 *
 * EL ESTADO LLEVA COLOR **Y** PALABRA, regla 6 de CLAUDE.md.
 *
 * PLANTILLA VISUAL (2026-10-24): «Reactivar», antes «Activar» (misma acción), y el correo en
 * `text-app-muted`, sin atenuar más.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Table` con `StatusBadge`, `Badge` y `RowActions`. La
 * página la lleva `usePaginaLocal` (salta a la de la cuenta resaltada) y se pinta con
 * `ui/Pagination`.
 */

import type { ColumnDef } from "@tanstack/react-table";
import type { FC } from "react";

import Badge from "../ui/Badge.tsx";
import Pagination from "../ui/Pagination.tsx";
import RowActions from "../ui/RowActions.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import Table from "../ui/Table.tsx";
import { usePaginaLocal } from "../../hooks/usePaginaLocal.ts";
import type { UsuarioCuadro } from "../../interfaces/UsuarioCuadro.ts";
import type { RolDepartamental } from "../../config/env.ts";
import { llenaYAprueba, textoLlenaYAprueba } from "../../utils/rolesAuth.util.ts";

type TablaUsuariosProps = {
  /**
   * Nombre legible de un rol. **Llega como propiedad y no se consulta aquí**: esta tabla
   * es presentacional, y quien habla con el servidor es la página. Sale del catálogo de
   * roles, no de un mapa escrito en el navegador.
   */
  nombreDe: (rol: RolDepartamental) => string;
  /**
   * El departamento que aprueba un rol de Aprobador (2026-11-13), del mismo catálogo. Sirve para
   * el aviso «Llena y aprueba». Sin él, no se avisa.
   */
  departamentoQueAprueba?: (rol: RolDepartamental) => RolDepartamental | null;
  usuarios: UsuarioCuadro[];
  cargando: boolean;
  procesando: boolean;
  onEditar: (usuario: UsuarioCuadro) => void;
  onDesactivar: (usuario: UsuarioCuadro) => void;
  /** Vuelve a activar una cuenta desactivada (estándar de botones: ↺ Activar en la fila). */
  onActivar: (usuario: UsuarioCuadro) => void;
  /** Cuenta recién guardada o activada: abre su página. */
  resaltadoId?: number | null;
};

const TablaUsuarios: FC<TablaUsuariosProps> = ({
  usuarios,
  cargando,
  procesando,
  onEditar,
  onDesactivar,
  onActivar,
  resaltadoId = null,
  nombreDe,
  departamentoQueAprueba = () => null,
}) => {
  const pagina = usePaginaLocal(usuarios, resaltadoId, (usuario) => usuario.id);

  const columnas: ColumnDef<UsuarioCuadro>[] = [
    {
      id: "nombre",
      header: "Nombre",
      cell: ({ row }) => <span className="font-semibold">{row.original.nombre}</span>,
    },
    {
      id: "correo",
      header: "Correo",
      cell: ({ row }) => <span className="text-xs text-app-muted">{row.original.correo}</span>,
    },
    {
      id: "roles",
      header: "Roles",
      cell: ({ row }) => {
        const usuario = row.original;
        // Separación de funciones (2026-11-12): llena y aprueba la misma jornada.
        const conflicto = llenaYAprueba(usuario.roles, departamentoQueAprueba);
        return (
          <>
            {/* Uno por etiqueta: con varios, una lista separada por comas se lee mal y no deja
                ver de un vistazo cuántos tiene. */}
            <div className="flex flex-wrap gap-1">
              {usuario.roles.map((rol) => (
                <Badge key={rol} variante="outline">
                  {nombreDe(rol)}
                </Badge>
              ))}
            </div>
            {conflicto.length > 0 && (
              <Badge
                variante="warning"
                className="mt-1"
                title={textoLlenaYAprueba(conflicto.map(nombreDe).join(", "))}
              >
                ⚠ Llena y aprueba {conflicto.map(nombreDe).join(", ")}
              </Badge>
            )}
          </>
        );
      },
    },
    {
      id: "usuarioAuth",
      header: "Usuario de Auth",
      cell: ({ row }) =>
        row.original.identificadorAd ? (
          <span className="app-id">{row.original.identificadorAd}</span>
        ) : (
          <Badge variante="warning">Sin usuario: no puede entrar</Badge>
        ),
    },
    {
      id: "ficha",
      header: "Ficha de personal",
      cell: ({ row }) =>
        row.original.funcionario ? (
          row.original.funcionario.nombreCompleto
        ) : (
          <Badge variante="ghost">Sin ficha: no recibe órdenes</Badge>
        ),
    },
    {
      id: "estado",
      header: "Estado",
      cell: ({ row }) => <StatusBadge estado={row.original.activo ? "Activa" : "Desactivada"} />,
    },
    {
      id: "acciones",
      header: "Acciones",
      cell: ({ row }) => {
        const usuario = row.original;
        return (
          <RowActions
            className="justify-end"
            procesando={procesando}
            acciones={[
              {
                icono: "editar",
                etiqueta: "Editar",
                nombreAccesible: `Editar ${usuario.nombre}`,
                onClick: () => onEditar(usuario),
              },
              usuario.activo
                ? {
                    icono: "desactivar",
                    etiqueta: "Desactivar",
                    nombreAccesible: `Desactivar ${usuario.nombre}`,
                    tono: "peligro",
                    onClick: () => onDesactivar(usuario),
                  }
                : {
                    icono: "activar",
                    etiqueta: "Reactivar",
                    nombreAccesible: `Reactivar ${usuario.nombre}`,
                    tono: "exito",
                    onClick: () => onActivar(usuario),
                  },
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
        etiqueta="Cuentas del cuadro"
        columnas={columnas}
        datos={pagina.filas}
        idFila={(usuario) => String(usuario.id)}
        cargando={cargando && usuarios.length === 0}
        vacio={{
          titulo: "No hay ninguna cuenta registrada.",
          texto: "Sin cuentas, nadie puede entrar al módulo.",
        }}
        claseFila={(usuario) =>
          usuario.id === resaltadoId ? "bg-exito-fondo" : usuario.activo ? undefined : "text-ayuda"
        }
      />
      <Pagination
        pagina={pagina.pagina}
        tamano={pagina.tamano}
        total={pagina.total}
        onPagina={pagina.irA}
        onTamano={pagina.cambiarTamano}
        ocultarSinRegistros
        etiqueta="cuentas"
      />
    </div>
  );
};

export default TablaUsuarios;

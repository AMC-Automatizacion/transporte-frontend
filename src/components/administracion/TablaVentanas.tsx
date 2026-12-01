/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas y parámetros
 * Archivo: TablaVentanas.tsx
 * Responsabilidad: Mostrar las seis ventanas de carga, su franja del día y su estado en vivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * «SIN RESTRICCIÓN HORARIA» NO ES LO MISMO QUE «SIN DATOS».
 *
 * Una ventana desactivada, o con la hora de apertura nula, **no está incompleta**: dice
 * que ese rol no tiene esa restricción. Escribir «—» en esas celdas las haría parecer datos que
 * alguien olvidó cargar, y el siguiente administrador «los completaría» cerrando una ventana que
 * nadie pidió cerrar.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * NO HAY BOTÓN DE AGREGAR NI DE ELIMINAR, y no falta ninguno: hay exactamente una ventana
 * por rol y el contrato no expone `POST` ni `DELETE`.
 *
 * REDISEÑO (2026-10-24, prototipo CARGA1). Cada fila dice:
 *   · el tipo con su horario («Desde 00H00 hasta 15H00»);
 *   · la franja permitida en una barra de 24 h, con la marca de «ahora»;
 *   · el estado EN VIVO («Abierta · cierra 15H00 (en 50 min)»), de `estadoVentana.util.ts`;
 *   · el mensaje; si trae una hora escrita a mano que no es la de la ventana, el aviso ámbar «El
 *     mensaje no coincide con el horario» y «Usar mensaje sugerido», que abre el cajón con el
 *     texto ya puesto (no guarda solo).
 *
 * DESIGN SYSTEM (2026-11-26, fase 3): `ui/Table` con `RowActions`, el vacío de `EmptyState` y las
 * barras de carga de `Skeleton`. Las horas que arma esta pantalla van en 12 h (`formatHora12`); las
 * que arman `estadoVentana.util` y `mensajeVentana.util` (el detalle del tipo, el estado y el
 * mensaje que lee el funcionario) siguen como las escriben esas utilidades.
 */

import { useMemo, type FC } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import RowActions from "../ui/RowActions.tsx";
import Table from "../ui/Table.tsx";
import type { VarianteBadge } from "../ui/estados.ts";
import BarraFranja24h from "./BarraFranja24h.tsx";

import type {
  TipoVentana,
  VentanaCarga,
} from "../../interfaces/Administracion.ts";
import {
  detectarHoraInconsistente,
  mensajeSugerido,
  resolverMensajeVentana,
} from "../../utils/mensajeVentana.util.ts";
import {
  detalleDeHorario,
  estadoEnVivo,
  franjasDelDia,
  partesEstado,
  type EstadoEnVivo,
} from "../../utils/estadoVentana.util.ts";
import { formatHora12 } from "../../utils/horario.util.ts";
import { minutosEnZona } from "../../utils/ventanaCarga.util.ts";
import type { RolDepartamental } from "../../config/env.ts";

type TablaVentanasProps = {
  /** Nombre legible de un rol: sale del catálogo del servidor, no de un mapa del navegador. */
  nombreDe: (rol: RolDepartamental) => string;
  ventanas: VentanaCarga[];
  cargando: boolean;
  procesando: boolean;
  /** Abre el cajón; `mensajeInicial` llega con «Usar mensaje sugerido». */
  onEditar: (ventana: VentanaCarga, mensajeInicial?: string) => void;
  /** La fila recién guardada, resaltada en verde unos segundos (2026-10-07). */
  resaltado?: RolDepartamental | null;
  /** El reloj de la página: se refresca cada minuto. */
  ahora: Date;
};

/** El tipo en una palabra, como en el prototipo. */
const TIPO_CORTO: Record<TipoVentana, string> = {
  DIARIO: "Diario",
  LABORABLE: "Laborables",
  SIN_RESTRICCION: "Sin restricción",
  SEMANAL: "Semanal",
  INTERVALO: "Intervalo",
};

const VARIANTE_ESTADO: Record<EstadoEnVivo["tipo"], VarianteBadge> = {
  ABIERTA: "success",
  CERRADA: "warning",
  SIN_RESTRICCION: "ghost",
  POR_DIAS: "ghost",
};

const sinRestriccion = (ventana: VentanaCarga): boolean =>
  !ventana.activo || ventana.tipo === "SIN_RESTRICCION";

/** «HH:mm» de unos minutos del día. */
const comoHoraDelDia = (minutos: number): string =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

/**
 * El estado ahora (2026-10-24), sin cortes de línea dentro de cada parte; si no cabe, el detalle
 * «(en 5 h 3 min)» baja a una segunda línea DENTRO de la etiqueta, nunca fuera de su borde. «Sin
 * restricción» es siempre la misma etiqueta gris.
 */
const EtiquetaEstadoVentana: FC<{ estado: EstadoEnVivo }> = ({ estado }) => {
  const { principal, detalle } = partesEstado(estado);
  return (
    <Badge
      variante={VARIANTE_ESTADO[estado.tipo]}
      className="h-auto max-w-full flex-wrap justify-start gap-x-1 gap-y-0 py-0.5"
    >
      <span className="whitespace-nowrap">{principal}</span>
      {detalle && (
        <span className="whitespace-nowrap font-normal">{detalle}</span>
      )}
    </Badge>
  );
};

/** El mensaje como lo leerá el funcionario. */
const mensajeDe = (ventana: VentanaCarga): string =>
  ventana.mensajeResuelto ??
  resolverMensajeVentana(
    ventana.mensajeCierre,
    ventana.horaApertura,
    ventana.horaCierre,
  );

/** La celda del mensaje: el texto, o el aviso de que no coincide con el horario. */
const CeldaMensaje: FC<{
  ventana: VentanaCarga;
  procesando: boolean;
  onSugerido: (mensaje: string) => void;
}> = ({ ventana, procesando, onSugerido }) => {
  if (sinRestriccion(ventana)) {
    return <span className="text-ayuda">No se muestra mensaje.</span>;
  }
  const inconsistente = detectarHoraInconsistente(
    ventana.mensajeCierre,
    ventana.horaApertura,
    ventana.horaCierre,
  );
  if (!inconsistente) return <span>{mensajeDe(ventana)}</span>;

  // Sin cierre, la ventana llega al fin del día: la medianoche en 12 h.
  const hasta = formatHora12(ventana.horaCierre ?? "00:00");
  const horario = ventana.horaApertura
    ? `de ${formatHora12(ventana.horaApertura)} a ${hasta}`
    : `hasta ${hasta}`;
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge variante="warning">⚠ El mensaje no coincide con el horario</Badge>
      <span className="text-xs text-ayuda">
        Dice «{inconsistente.texto}» y el horario es {horario}.
      </span>
      <Button
        variante="ghost"
        tamano="sm"
        deshabilitado={procesando}
        onClick={() => onSugerido(mensajeSugerido(ventana.rol, ventana.tipo))}
      >
        Usar mensaje sugerido
      </Button>
    </div>
  );
};

const TablaVentanas: FC<TablaVentanasProps> = ({
  ventanas,
  cargando,
  procesando,
  onEditar,
  nombreDe,
  resaltado = null,
  ahora,
}) => {
  const columnas = useMemo<ColumnDef<VentanaCarga>[]>(
    () => [
      {
        id: "rol",
        header: "Rol",
        meta: { claseCelda: "align-top font-semibold" },
        cell: ({ row }) => nombreDe(row.original.rol),
      },
      {
        id: "tipo",
        header: "Tipo",
        meta: { claseCelda: "align-top" },
        cell: ({ row }) => (
          <>
            <span className="block">
              {sinRestriccion(row.original)
                ? "Sin restricción"
                : TIPO_CORTO[row.original.tipo]}
            </span>
            <span className="block text-xs text-ayuda">
              {detalleDeHorario(row.original)}
            </span>
          </>
        ),
      },
      {
        id: "franja",
        header: "Franja permitida (24 h)",
        meta: { claseCelda: "align-top" },
        cell: ({ row }) => {
          const minutos = minutosEnZona(row.original.zonaHoraria, ahora);
          return (
            <BarraFranja24h
              franjas={franjasDelDia(row.original)}
              todoElDia={sinRestriccion(row.original)}
              ahora={minutos}
              descripcion={`${detalleDeHorario(row.original)}; ahora ${formatHora12(comoHoraDelDia(minutos))}`}
            />
          );
        },
      },
      {
        id: "estado",
        header: "Estado ahora",
        meta: { claseCelda: "align-top" },
        cell: ({ row }) => (
          <EtiquetaEstadoVentana estado={estadoEnVivo(row.original, ahora)} />
        ),
      },
      {
        id: "mensaje",
        header: "Mensaje al cerrar",
        meta: { claseCelda: "align-top" },
        cell: ({ row }) => (
          <CeldaMensaje
            ventana={row.original}
            procesando={procesando}
            onSugerido={(mensaje) => onEditar(row.original, mensaje)}
          />
        ),
      },
      {
        id: "acciones",
        header: "Acciones",
        meta: { claseCelda: "w-px align-top", claseCabecera: "w-px text-right" },
        cell: ({ row }) => (
          <RowActions
            procesando={procesando}
            acciones={[
              {
                icono: "editar",
                etiqueta: "Editar",
                nombreAccesible: `Editar la ventana de ${nombreDe(row.original.rol)}`,
                onClick: () => onEditar(row.original),
              },
            ]}
          />
        ),
      },
    ],
    [ahora, nombreDe, onEditar, procesando],
  );

  return (
    <Table
      etiqueta="Ventanas de carga"
      columnas={columnas}
      datos={ventanas}
      idFila={(ventana) => ventana.rol}
      cargando={cargando && ventanas.length === 0}
      vacio={{ titulo: "No hay ventanas de carga registradas." }}
      paginacion={{ tamano: 10, etiqueta: "ventanas" }}
      claseFila={(ventana) =>
        ventana.rol === resaltado ? "bg-exito-fondo" : undefined
      }
    />
  );
};

export default TablaVentanas;

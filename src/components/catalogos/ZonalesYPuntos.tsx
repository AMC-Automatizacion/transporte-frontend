/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: ZonalesYPuntos.tsx
 * Responsabilidad: La pestaña «Puntos de encuentro» en lista + detalle: a la izquierda las zonales
 *   del formulario con «activos/total»; a la derecha la zonal elegida, sus acciones y la tabla de
 *   sus puntos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-catalogos-dos-niveles.md` §4 (D3 = A). Reemplaza a
 * `AcordeonZonales`: cada zonal ya no repite «+ Punto · Desactivar · Eliminar» ni el aviso naranja.
 * Una zonal sin puntos activos no aparece en el registro: su contador va en warning (con el `title`
 * que lo dice) y el detalle lo avisa con «Agregar punto». Los conteos son los del servidor
 * (`puntos`, `puntosActivos`); la zonal elegida la lleva la página.
 */

import type { FC } from "react";

import TablaValoresCatalogo from "./TablaValoresCatalogo.tsx";
import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import type { PuntoEncuentro, ZonalAdmin } from "../../interfaces/Formulario.ts";
import {
  clave,
  estaActivo,
  pasaEstado,
  TITULO_SIN_PUNTOS,
  zonalesListadas,
  type FiltroEstado,
} from "../../utils/catalogos.util.ts";
import { nombreSector } from "../../utils/zonaCiudad.util.ts";

type ZonalesYPuntosProps = {
  zonales: ZonalAdmin[];
  puntos: PuntoEncuentro[];
  busqueda: string;
  filtro: FiltroEstado;
  seleccionadaId: number | null;
  onSeleccionar: (zonalId: number) => void;
  resaltadoPuntoId: number | null;
  procesando: boolean;
  onAgregarZonales: () => void;
  onAgregarPunto: (zonalId: number) => void;
  onQuitarZonal: (zonal: ZonalAdmin) => void;
  onActivarZonal: (zonal: ZonalAdmin) => void;
  onEditarPunto: (punto: PuntoEncuentro) => void;
  onDesactivarPunto: (punto: PuntoEncuentro) => void;
  onActivarPunto: (punto: PuntoEncuentro) => void;
  onEliminarPunto: (punto: PuntoEncuentro) => void;
};

const ZonalesYPuntos: FC<ZonalesYPuntosProps> = ({
  zonales,
  puntos,
  busqueda,
  filtro,
  seleccionadaId,
  onSeleccionar,
  resaltadoPuntoId,
  procesando,
  onAgregarZonales,
  onAgregarPunto,
  onQuitarZonal,
  onActivarZonal,
  onEditarPunto,
  onDesactivarPunto,
  onActivarPunto,
  onEliminarPunto,
}) => {
  if (zonales.length === 0) {
    return (
      <EmptyState
        titulo="Este formulario aún no tiene zonales"
        texto="Agregue las zonas de la ciudad donde trabaja y después sus puntos de encuentro."
        accion={{ texto: "+ Agregar zonales", onClick: onAgregarZonales }}
      />
    );
  }

  const listadas = zonalesListadas(zonales, puntos, busqueda, filtro);
  const elegida = listadas.find((zonal) => zonal.id === seleccionadaId) ?? listadas[0] ?? null;
  const termino = clave(busqueda);
  const puntosDeLaZonal = elegida
    ? puntos.filter(
        (punto) =>
          punto.zonalId === elegida.id &&
          pasaEstado(estaActivo(punto), filtro) &&
          (termino === "" ||
            clave(elegida.nombre).includes(termino) ||
            clave(punto.nombre).includes(termino)),
      )
    : [];

  return (
    <div className="ds-catalogo-zonales">
      <ul className="ds-catalogo-lista-zonales" aria-label="Zonales del formulario">
        {listadas.length === 0 && (
          <li className="px-2 py-3 text-13 text-app-muted">Ninguna zonal con este filtro.</li>
        )}
        {listadas.map((zonal) => {
          const sinActivos = zonal.activo && zonal.puntosActivos === 0;
          return (
            <li key={zonal.id}>
              <button
                type="button"
                className="ds-catalogo-zonal"
                aria-current={elegida?.id === zonal.id ? "true" : undefined}
                data-zonal={zonal.id}
                onClick={() => onSeleccionar(zonal.id)}
              >
                <span className="flex min-w-0 flex-col text-left">
                  <span className="text-13 font-semibold text-app-strong">{zonal.nombre}</span>
                  <span className="text-xs text-app-muted">
                    {nombreSector(zonal.sector)}
                    {!zonal.activo && " · inactiva"}
                  </span>
                </span>
                <span
                  className="ds-catalogo-contador"
                  data-sin-activos={sinActivos || undefined}
                  title={sinActivos ? TITULO_SIN_PUNTOS : `${zonal.puntosActivos} de ${zonal.puntos} puntos activos`}
                  data-contador-zonal
                >
                  {zonal.puntosActivos}/{zonal.puntos}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {elegida && (
        <section className="flex min-w-0 flex-col gap-3" aria-label={`Zonal ${elegida.nombre}`} data-detalle-zonal={elegida.id}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col">
              <h3 className="flex flex-wrap items-center gap-2 text-base font-bold text-secondary">
                {elegida.nombre}
                {!elegida.activo && <Badge variante="ghost">Inactiva</Badge>}
              </h3>
              <span className="text-13 text-app-muted">
                {nombreSector(elegida.sector)} · {elegida.puntosActivos} de {elegida.puntos} puntos activos
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {elegida.activo ? (
                <>
                  <Button variante="soft" tamano="sm" deshabilitado={procesando} onClick={() => onAgregarPunto(elegida.id)}>
                    + Punto en esta zonal
                  </Button>
                  <Button
                    variante="ghost"
                    tamano="sm"
                    className="text-error"
                    deshabilitado={procesando}
                    tooltip={
                      elegida.puedeEliminar
                        ? "Nunca se usó: se quita del formulario"
                        : "Ya se usó: deja de ofrecerse y se puede volver a activar"
                    }
                    onClick={() => onQuitarZonal(elegida)}
                  >
                    Quitar zonal del formulario
                  </Button>
                </>
              ) : (
                <Button variante="soft" tamano="sm" deshabilitado={procesando} onClick={() => onActivarZonal(elegida)}>
                  Activar zonal
                </Button>
              )}
            </div>
          </div>

          {elegida.activo && elegida.puntosActivos === 0 && (
            <Alert
              variante="warning"
              accion={
                <Button variante="outline" tamano="sm" onClick={() => onAgregarPunto(elegida.id)}>
                  Agregar punto
                </Button>
              }
            >
              <span data-alerta-sin-puntos>
                Esta zonal no tiene puntos activos: no aparece en el registro de este formulario.
              </span>
            </Alert>
          )}

          <TablaValoresCatalogo<PuntoEncuentro>
            etiqueta={`Puntos de encuentro de ${elegida.nombre}`}
            etiquetaPaginacion="puntos"
            filas={puntosDeLaZonal}
            columnas={[{ titulo: "Punto de encuentro", valor: (punto) => punto.nombre, fuerte: true }]}
            nombreDe={(punto) => punto.nombre}
            mensajeVacio={
              termino
                ? `Ningún punto de ${elegida.nombre} coincide con «${busqueda.trim()}».`
                : "Esta zonal no tiene puntos con este filtro."
            }
            resaltadoId={resaltadoPuntoId}
            procesando={procesando}
            onEditar={onEditarPunto}
            onDesactivar={onDesactivarPunto}
            onActivar={onActivarPunto}
            onEliminar={onEliminarPunto}
          />
        </section>
      )}
    </div>
  );
};

export default ZonalesYPuntos;

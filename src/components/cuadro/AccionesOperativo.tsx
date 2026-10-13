/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Mis operativos
 * Archivo: AccionesOperativo.tsx
 * Responsabilidad: Pintar el grupo de acciones de una fila, el mismo en todas las filas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-13
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * TRES CASILLEROS FIJOS, ALINEADOS A LA DERECHA: principal, «+ Adicional» y «⋮».
 *
 * Antes cada fila pintaba solo los botones que le tocaban, y la columna cambiaba de ancho y de
 * orden de una fila a otra. Ahora el grupo mide siempre lo mismo (`app-acciones-operativo`) y
 * cada botón ocupa su casillero aunque no aplique:
 *
 *  - PRINCIPAL: «Editar», «Ver» (cuadro cerrado o pasado) o «Personal» (quien APORTA a un
 *    formulario ajeno: su nombre accesible sigue siendo «Agregar Personal»). Vacío en las filas de
 *    una patrulla que no son su cabeza: la patrulla se edita una vez.
 *  - «+ ADICIONAL»: deshabilitado con su motivo en el `title` cuando no aplica, para que el «⋮» no
 *    se corra. Vacío solo cuando la fila es de consulta (cuadro cerrado o pasado).
 *  - «⋮ MÁS ACCIONES»: Ver detalle · separador · Eliminar en rojo. Eliminar sale de la fila: un
 *    borrado real no se pulsa por error junto a «Editar». Apagado, sigue en el menú con su motivo.
 *
 * «Duplicar» no está: hoy no existe esa función en el registro, y un menú no promete lo que la
 * aplicación no hace.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC, MouseEvent } from "react";

import Iconos, { type NombreIcono } from "../common/Iconos.tsx";
import SubMenuDropdown from "../common/SubMenuDropdown.tsx";

/** El botón principal de la fila. */
export type AccionPrincipal = {
  tipo: "editar" | "ver" | "personal";
  onClick: () => void;
  deshabilitado?: boolean;
  /** Por qué está apagado, o qué hace en esta fila: va al `title`. */
  motivo?: string;
};

/** Una acción que puede no estar disponible: con `motivo`, se ve apagada y lo explica. */
export type AccionCondicionada = {
  onClick: () => void;
  motivo: string | null;
};

type AccionesOperativoProps = {
  identificador: string;
  /** `null`: el casillero queda vacío (fila de patrulla que no es la cabeza). */
  principal: AccionPrincipal | null;
  /** `null`: el casillero queda vacío (fila de consulta). */
  adicional: AccionCondicionada | null;
  onVerDetalle: () => void;
  /**
   * Opciones extra del menú, antes del separador. La usa la patrulla cuando quien la registró
   * también aporta a ella: «Agregar personal» no cabe en el casillero principal, que ya es «Editar».
   */
  masAcciones?: { etiqueta: string; onClick: () => void }[];
  eliminar: AccionCondicionada;
  procesando?: boolean;
};

const PRINCIPAL: Record<
  AccionPrincipal["tipo"],
  { texto: string; icono: NombreIcono; nombre?: string }
> = {
  editar: { texto: "Editar", icono: "editar" },
  ver: { texto: "Ver", icono: "ver" },
  // El texto visible es corto para caber en el casillero; el nombre accesible lo contiene.
  personal: { texto: "Personal", icono: "personal", nombre: "Agregar Personal" },
};

const CLASE_BOTON = "btn app-accion-fila";

const AccionesOperativo: FC<AccionesOperativoProps> = ({
  identificador,
  principal,
  adicional,
  onVerDetalle,
  masAcciones = [],
  eliminar,
  procesando = false,
}) => {
  const rotulo = principal ? PRINCIPAL[principal.tipo] : null;
  const eliminarApagado = eliminar.motivo !== null || procesando;

  return (
    <div className="app-acciones-operativo" data-acciones-operativo>
      <span className="app-acciones-casillero w-[4.75rem]">
        {principal && rotulo && (
          <button
            type="button"
            className={`${CLASE_BOTON} app-accion-secundaria w-full`}
            onClick={principal.onClick}
            disabled={principal.deshabilitado || procesando}
            title={principal.motivo}
            aria-label={rotulo.nombre}
          >
            <Iconos nombre={rotulo.icono} />
            {rotulo.texto}
          </button>
        )}
      </span>

      <span className="app-acciones-casillero w-[6.25rem]">
        {adicional && (
          <button
            type="button"
            className={`${CLASE_BOTON} app-accion-adicional w-full`}
            // Apagado con `aria-disabled`: el `title` con el motivo sigue leyéndose (un botón
            // `disabled` no recibe el puntero).
            aria-disabled={adicional.motivo !== null || procesando || undefined}
            title={
              adicional.motivo ??
              `Registrar un operativo adicional a partir de ${identificador}`
            }
            onClick={() => {
              if (adicional.motivo === null && !procesando) adicional.onClick();
            }}
          >
            <Iconos nombre="agregar" />
            Adicional
          </button>
        )}
      </span>

      <SubMenuDropdown<"menu">
        botonProps={{
          estilos: `${CLASE_BOTON} app-accion-secundaria app-accion-icono`,
          icono: "subMenu",
          deshabilitado: false,
          label: "Más acciones",
        }}
        items={["menu"]}
        renderItem={() => (
          <>
            <li>
              <button type="button" onClick={onVerDetalle}>
                <Iconos nombre="ver" />
                Ver detalle
              </button>
            </li>
            {masAcciones.map((accion) => (
              <li key={accion.etiqueta}>
                <button type="button" onClick={accion.onClick} disabled={procesando}>
                  {accion.etiqueta}
                </button>
              </li>
            ))}
            <li role="separator" className="my-1 h-px bg-base-300 p-0" />
            <li>
              <button
                type="button"
                className={
                  eliminarApagado ? "cursor-not-allowed text-app-disabled" : "text-error"
                }
                aria-disabled={eliminarApagado || undefined}
                title={eliminar.motivo ?? undefined}
                onClick={(evento: MouseEvent<HTMLButtonElement>) => {
                  if (eliminarApagado) {
                    // Apagado: el menú sigue abierto para que el motivo se lea.
                    evento.stopPropagation();
                    return;
                  }
                  eliminar.onClick();
                }}
              >
                <Iconos nombre="eliminar" />
                Eliminar
              </button>
            </li>
          </>
        )}
      />
    </div>
  );
};

export default AccionesOperativo;

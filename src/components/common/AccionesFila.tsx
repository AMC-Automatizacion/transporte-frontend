/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Acciones de fila
 * Archivo: AccionesFila.tsx
 * Responsabilidad: «Editar» visible y, en un «⋮» o como botones a la vista, «Dar de baja» o
 *                  «Reactivar», para las tablas de maestros.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL PATRÓN YA EXISTÍA, ESCRITO EN CADA TABLA (Formularios, Personal): la acción frecuente
 * —«Editar»— como botón con palabra, y la rara —la baja— dentro del menú, para que no se pulse
 * por accidente (regla 13). «Flota y garajes» lo necesita tres veces y aquí queda una sola copia.
 *
 * «Dar de baja» va en rojo (`text-error`, legible por el plugin de tipografía); «Reactivar», en
 * el color normal. El menú es `SubMenuDropdown`: portal, teclado y foco de vuelta al disparador.
 * Cada control lleva el nombre del registro en su nombre accesible.
 *
 * MODO «BOTONES» (2026-10-15, «Flota y garajes»): sin «⋮», las dos acciones de la fila a la vista.
 * «✎ Editar» con borde neutro; «⊘ Dar de baja» con borde y texto rojos, solo si está activo;
 * «↺ Reactivar» con borde verde y el texto de éxito del tema (`--app-text-exito`: `text-success`
 * da 1,84:1 en claro; al pasar el mouse, el del relleno), solo si está de baja. `btn-sm` (32 px), texto de 13 px, 6 px entre ellos y
 * sin partir el rótulo. La confirmación de la baja sigue siendo de quien llama. El modo «menu» es
 * el de siempre y queda por omisión.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC } from "react";

import Iconos from "./Iconos.tsx";
import SubMenuDropdown from "./SubMenuDropdown.tsx";

type AccionDelMenu = "baja" | "reactivar";

/** «menu»: Editar + «⋮» (por omisión). «botones»: Editar y la baja o la reactivación visibles. */
export type ModoAccionesFila = "menu" | "botones";

type AccionesFilaProps = {
  modo?: ModoAccionesFila;
  /** El nombre del registro para los lectores de pantalla: «PBA-1235», «Garaje Calderón». */
  nombre: string;
  /** Activo ofrece «Dar de baja»; dado de baja, «Reactivar». */
  activo: boolean;
  procesando: boolean;
  onEditar: () => void;
  onDarDeBaja: () => void;
  onReactivar: () => void;
};

const BOTON_VISIBLE = "btn btn-sm btn-outline whitespace-nowrap text-[0.8125rem]";

const AccionesFila: FC<AccionesFilaProps> = ({
  modo = "menu",
  nombre,
  activo,
  procesando,
  onEditar,
  onDarDeBaja,
  onReactivar,
}) => {
  const accion: AccionDelMenu = activo ? "baja" : "reactivar";
  if (modo === "botones") {
    return (
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          className={BOTON_VISIBLE}
          disabled={procesando}
          onClick={onEditar}
          aria-label={`Editar ${nombre}`}
        >
          <Iconos nombre="editar" />
          Editar
        </button>
        {activo ? (
          <button
            type="button"
            className={`${BOTON_VISIBLE} btn-error`}
            disabled={procesando}
            onClick={onDarDeBaja}
            aria-label={`Dar de baja ${nombre}`}
          >
            <Iconos nombre="desactivar" />
            Dar de baja
          </button>
        ) : (
          <button
            type="button"
            className={`${BOTON_VISIBLE} btn-success text-[var(--app-text-exito)] hover:text-success-content`}
            disabled={procesando}
            onClick={onReactivar}
            aria-label={`Reactivar ${nombre}`}
          >
            <Iconos nombre="activar" />
            Reactivar
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        className="btn btn-outline btn-xs"
        disabled={procesando}
        onClick={onEditar}
        aria-label={`Editar ${nombre}`}
      >
        <Iconos nombre="editar" />
        Editar
      </button>
      <SubMenuDropdown<AccionDelMenu>
        botonProps={{
          estilos: "btn btn-ghost btn-xs",
          icono: "subMenu",
          deshabilitado: procesando,
          label: `Más acciones de ${nombre}`,
        }}
        items={[accion]}
        renderItem={(items) =>
          items.map((una) => (
            <li key={una}>
              <button
                type="button"
                className={una === "baja" ? "text-error" : undefined}
                onClick={una === "baja" ? onDarDeBaja : onReactivar}
              >
                {una === "baja" ? "Dar de baja" : "Reactivar"}
              </button>
            </li>
          ))
        }
      />
    </div>
  );
};

export default AccionesFila;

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
 * ESTÁNDAR DE BOTONES (2026-10-15): los tres casilleros se pintan con `<Boton tamano="sm">` —el
 * principal en `secundario`, «+ Adicional» en `acento` (borde azul)— y el «⋮» es el `MenuFila`
 * de `AccionesFila`, el mismo de todas las tablas. Apagados con `aria-disabled`: el motivo se lee.
 *
 * «Duplicar» no está: hoy no existe esa función en el registro, y un menú no promete lo que la
 * aplicación no hace.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC } from "react";

import { MenuFila, type OpcionMenu } from "../common/AccionesFila.tsx";
import Boton from "../common/Boton.tsx";
import type { NombreIcono } from "../common/Iconos.tsx";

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
  const opciones: OpcionMenu[] = [
    { texto: "Ver detalle", icono: "ver", onClick: onVerDetalle },
    ...masAcciones.map((accion) => ({
      texto: accion.etiqueta,
      onClick: accion.onClick,
      motivo: procesando ? "Espere a que termine la operación en curso." : null,
    })),
    {
      texto: "Eliminar",
      peligro: true,
      separadorAntes: true,
      onClick: eliminar.onClick,
      motivo: eliminar.motivo ?? (procesando ? "Espere a que termine la operación en curso." : null),
    },
  ];

  return (
    <div className="app-acciones-operativo" data-acciones-operativo>
      <span className="app-acciones-casillero w-[4.75rem]">
        {principal && rotulo && (
          <Boton
            tamano="sm"
            icono={rotulo.icono}
            className="w-full"
            onClick={principal.onClick}
            deshabilitado={principal.deshabilitado || procesando}
            title={principal.motivo}
            aria-label={rotulo.nombre}
          >
            {rotulo.texto}
          </Boton>
        )}
      </span>

      <span className="app-acciones-casillero w-[6.25rem]">
        {adicional && (
          <Boton
            variante="acento"
            tamano="sm"
            icono="agregar"
            className="w-full"
            deshabilitado={procesando}
            motivoDeshabilitado={adicional.motivo}
            title={`Registrar un operativo adicional a partir de ${identificador}`}
            onClick={adicional.onClick}
          >
            Adicional
          </Boton>
        )}
      </span>

      <MenuFila nombre={identificador} etiqueta="Más acciones" opciones={opciones} />
    </div>
  );
};

export default AccionesOperativo;

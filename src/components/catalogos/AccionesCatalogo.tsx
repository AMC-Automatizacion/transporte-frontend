/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: AccionesCatalogo.tsx
 * Responsabilidad: Las acciones de una fila de catálogo en UNA fila: editar, Desactivar / Activar y
 *   eliminar, cada una con su tooltip.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-catalogos-dos-niveles.md` §9. Las usan puntos, tipos,
 * instituciones y zonas de la ciudad. «Eliminar» se habilita con la regla del servidor
 * (`puedeEliminar`, uso 0) y, apagado, dice por qué («No se puede eliminar: usado en N operativos»).
 * Las confirmaciones siguen en la página.
 */

import type { FC } from "react";

import Button from "../ui/Button.tsx";

type AccionesCatalogoProps = {
  /** Para los nombres accesibles: «Editar AMC Calderón». */
  nombre: string;
  activo: boolean;
  procesando?: boolean;
  /** Por qué no se elimina; `null` si se puede (`motivoParaNoEliminar`). */
  motivoNoEliminar: string | null;
  /** Por qué no se edita o no se desactiva (el DMQ, una zona en uso); `null` si se puede. */
  motivoNoEditar?: string | null;
  motivoNoDesactivar?: string | null;
  /** «Reactivar» en zonas; «Activar» por omisión. */
  textoActivar?: string;
  onEditar: () => void;
  onDesactivar: () => void;
  onActivar: () => void;
  onEliminar: () => void;
};

const AccionesCatalogo: FC<AccionesCatalogoProps> = ({
  nombre,
  activo,
  procesando = false,
  motivoNoEliminar,
  motivoNoEditar = null,
  motivoNoDesactivar = null,
  textoActivar = "Activar",
  onEditar,
  onDesactivar,
  onActivar,
  onEliminar,
}) => (
  <div className="flex items-center justify-end gap-1.5" data-acciones-catalogo>
    <Button
      variante="soft"
      tamano="sm"
      cuadrado
      icono="editar"
      etiqueta={`Editar ${nombre}`}
      tooltip="Editar"
      deshabilitado={procesando}
      motivoDeshabilitado={motivoNoEditar}
      onClick={onEditar}
    />
    {activo ? (
      <Button
        variante="soft"
        tamano="sm"
        aria-label={`Desactivar ${nombre}`}
        tooltip="Deja de ofrecerse en el registro"
        deshabilitado={procesando}
        motivoDeshabilitado={motivoNoDesactivar}
        onClick={onDesactivar}
      >
        Desactivar
      </Button>
    ) : (
      <Button
        variante="soft"
        tamano="sm"
        aria-label={`${textoActivar} ${nombre}`}
        tooltip="Vuelve a ofrecerse"
        deshabilitado={procesando}
        onClick={onActivar}
      >
        {textoActivar}
      </Button>
    )}
    <Button
      variante="softError"
      tamano="sm"
      cuadrado
      icono="eliminar"
      etiqueta={`Eliminar ${nombre}`}
      tooltip="Eliminar"
      deshabilitado={procesando}
      motivoDeshabilitado={motivoNoEliminar}
      onClick={onEliminar}
    />
  </div>
);

export default AccionesCatalogo;

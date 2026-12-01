/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Ventanas y parámetros
 * Archivo: BarraCambiosParametros.tsx
 * Responsabilidad: La barra fija inferior del guardado único: cuántos cambios hay, Descartar y
 *                  Guardar cambios.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-24
 *
 * Es la barra fija de abajo del DS (`ui/StepBar`, sección 20) sin pasos: a la izquierda el resumen
 * («2 cambios sin guardar»), a la derecha los botones de capa. Con 48 parámetros en secciones
 * plegables, un pie al final del panel quedaba fuera de la vista. Aparece solo si hay cambios.
 *
 * Con valores no admisibles, «Guardar cambios» se apaga y dice por qué («Revise N valores fuera
 * de rango»): no se manda al servidor algo que ya se sabe que rechazará.
 */

import type { FC } from "react";

import { BotonCapa } from "../ui/Modal.tsx";
import StepBar from "../ui/StepBar.tsx";

type BarraCambiosParametrosProps = {
  cambios: number;
  errores: number;
  guardando: boolean;
  onDescartar: () => void;
  onGuardar: () => void;
};

const BarraCambiosParametros: FC<BarraCambiosParametrosProps> = ({
  cambios,
  errores,
  guardando,
  onDescartar,
  onGuardar,
}) => {
  if (cambios === 0) return null;
  const motivo =
    errores > 0
      ? `Revise ${errores} ${errores === 1 ? "valor" : "valores"} fuera de rango`
      : null;
  return (
    <StepBar
      etiqueta="Cambios sin guardar"
      pasos={[]}
      resumen={
        <p className="text-sm font-semibold text-app-strong" aria-live="polite">
          {cambios} {cambios === 1 ? "cambio sin guardar" : "cambios sin guardar"}
          {motivo && (
            <span className="ds-field-error block font-normal">{motivo}</span>
          )}
        </p>
      }
      acciones={
        <>
          <BotonCapa
            accion="cancelar"
            deshabilitado={guardando}
            onClick={onDescartar}
          >
            Descartar
          </BotonCapa>
          <BotonCapa
            accion="guardar"
            cargando={guardando}
            motivoDeshabilitado={motivo}
            onClick={onGuardar}
          >
            Guardar cambios
          </BotonCapa>
        </>
      }
    />
  );
};

export default BarraCambiosParametros;

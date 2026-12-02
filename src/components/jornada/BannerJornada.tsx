/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del día (P-13)
 * Archivo: BannerJornada.tsx
 * Responsabilidad: Encabezar cada sección con su color y decir qué se puede hacer en ella.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES UNA COPIA DE `matriz/BannerFormulario.tsx`, MÁS UNA LÍNEA. Y no se comparten.
 *
 * La matriz es del Director y esto es del DMIT. Generalizar el banner de allí para que
 * sirviera aquí significaría que un cambio pedido por un perfil llega al otro sin que
 * nadie lo decida, y el que se llevaría la sorpresa es el que más se restringe.
 *
 * Lo que añade es **el acceso, escrito**: en esta pantalla unas secciones se pueden tocar
 * y otras no, y esa diferencia no puede quedar cifrada en la presencia o ausencia de un
 * botón al final de cada fila.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * EL COLOR VIENE DEL SERVIDOR Y SE APLICA CON `style` EN LÍNEA (regla 3). No existe —ni
 * debe existir— una clase por formulario: son nueve colores del Excel aprobado, es decir
 * un dato institucional.
 *
 * Y EL BANNER NO ES SOLO COLOR (regla 6): lleva número, nombre, responsable, conteo, el
 * nombre del color y ahora también el acceso, todo en texto.
 *
 * FRANJA DEL FORMULARIO (2026-12-01, plan `PLAN-jornada-dia-franja.md`): punto del color del
 * formulario + «N. Formulario · departamento · N operativos», sobre su color atenuado. Se retiró
 * «Verde azulado · personal editable»: si el departamento no edita la sección, un 🔒 con su texto.
 */

import { useContext, type FC } from "react";

import { RevisionJornada } from "./revisionJornada.ts";
import Badge from "../ui/Badge.tsx";

import type { SeccionJornada } from "../../interfaces/Jornada.ts";

type BannerJornadaProps = {
  seccion: SeccionJornada;
  /** Número de columnas de la tabla: el banner las ocupa todas. */
  columnas: number;
};

const BannerJornada: FC<BannerJornadaProps> = ({ seccion, columnas }) => {
  // El Aprobador no edita nada; quien solo lee la sección, tampoco.
  const revision = useContext(RevisionJornada);
  const editable = !revision?.esAprobador && seccion.acceso !== "LECTURA";
  const operativos = `${seccion.totalOperativos} ${seccion.totalOperativos === 1 ? "operativo" : "operativos"}`;
  return (
    <tr data-franja-formulario={seccion.codigo}>
      <td
        colSpan={columnas}
        className="px-3 py-2 text-13 font-semibold text-secondary"
        // El color lo manda el servidor (excepción D8): atenuado para que el texto se lea siempre.
        style={{ backgroundColor: `color-mix(in srgb, ${seccion.colorFondo} 45%, white)` }}
      >
        <span className="flex flex-wrap items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-badge border border-base-300"
            style={{ backgroundColor: seccion.colorFondo }}
          />
          <span>
            {seccion.numero}. {seccion.nombre}
          </span>
          <span className="font-medium text-app-muted">
            · {seccion.responsable} · {operativos}
          </span>
          {/*
            APROBACIÓN POR PERSONA (2026-11-19): el formulario lo llenan varios departamentos y cada
            uno aprueba a su gente. Si el departamento activo solo aporta, se dice también.
          */}
          {seccion.compartido && seccion.acceso === "APORTA" && (
            <Badge variante="info">APORTE DE PERSONAL</Badge>
          )}
          {seccion.compartido && <Badge variante="ghost">COMPARTIDO</Badge>}
          {!editable && (
            <span className="text-app-muted" data-solo-lectura>
              <span aria-hidden="true">🔒</span>
              <span className="sr-only">Solo lectura</span>
            </span>
          )}
        </span>
      </td>
    </tr>
  );
};

export default BannerJornada;

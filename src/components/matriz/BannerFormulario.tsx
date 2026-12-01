/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Matriz consolidada
 * Archivo: BannerFormulario.tsx
 * Responsabilidad: Encabezar cada sección con el color institucional de su formulario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL COLOR VIENE DEL SERVIDOR Y SE APLICA CON `style` EN LÍNEA. Regla 3 de CLAUDE.md.
 *
 * No existe —ni debe existir— una clase por formulario: son nueve colores del Excel
 * aprobado, es decir **un dato institucional**, y tenerlos en la hoja de estilos
 * significaría que cambiar el color de un formulario exige desplegar la interfaz.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * EL BANNER NO ES SOLO COLOR (regla 6, y caso 2 del plan). Lleva **número y nombre** en el
 * texto, y además `colorNombre` —«verde», «celeste»—, que es el nombre con el que el
 * Excel llama a ese color. Quien no distingue los nueve tonos, o lee con un lector de
 * pantalla, sigue sabiendo de qué formulario se trata: en un sistema llamado *cuadro de
 * colores* eso exige atención deliberada.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): el color del servidor sigue en `style` (excepción D8);
 * la aprobación de cada departamento es un `Badge` del DS.
 */

import type { FC } from "react";

import type { SeccionMatriz } from "../../interfaces/Documento.ts";
import Badge from "../ui/Badge.tsx";
import { colorDeTextoSobre } from "../../utils/banner.util.ts";

type BannerFormularioProps = {
  seccion: SeccionMatriz;
  /** Número de columnas de la tabla: el banner las ocupa todas. */
  columnas: number;
};

const BannerFormulario: FC<BannerFormularioProps> = ({ seccion, columnas }) => {
  /** Formulario compartido (4 y 6, 2026-11-19): la franja dice el estado de cada departamento. */
  const conVarias = (seccion.aprobaciones?.length ?? 0) > 1;
  return (
  <tr>
    <td
      colSpan={columnas}
      className="whitespace-normal px-3 py-2 text-xs font-semibold uppercase tracking-widest"
      style={{
        backgroundColor: seccion.colorFondo,
        color: colorDeTextoSobre(seccion.colorFondo),
      }}
    >
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span>
          {seccion.numero}. {seccion.nombre}
        </span>
        <span className="font-medium normal-case tracking-normal">
          {seccion.responsable} · {seccion.totalOperativos}{" "}
          {seccion.totalOperativos === 1 ? "operativo" : "operativos"}
          {seccion.colorNombre ? ` · ${seccion.colorNombre}` : ""}
          {/*
            La aprobación del departamento dueño (2026-11-12): «Aprobado por Pablo Osorio · 09:40». En
            un formulario compartido (2026-11-19) va la de cada departamento, debajo.
          */}
          {seccion.aprobacion && !conVarias ? ` · ${seccion.aprobacion.texto}` : ""}
        </span>
      </span>
      {conVarias && (
        <span
          className="mt-1 flex flex-wrap items-center gap-2 font-medium normal-case tracking-normal"
          aria-label="Aprobación por departamento"
        >
          {seccion.aprobaciones?.map((aprobacion) => (
            <span key={aprobacion.departamento} className="flex items-center gap-1">
              {aprobacion.departamentoNombre}
              <Badge variante={aprobacion.estado === "APROBADO" ? "success" : "info"}>
                {aprobacion.estado === "APROBADO" ? "✓ " : "⟳ "}
                {aprobacion.texto}
              </Badge>
            </span>
          ))}
        </span>
      )}
    </td>
  </tr>
  );
};

export default BannerFormulario;

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Matriz Consolidada · Design System v4
 * Archivo: pendientesMatriz.util.ts
 * Responsabilidad: La lista única de pendientes de la Matriz para `ui/JornadaStatusPanel`: jornada
 *   sin abrir, departamentos sin aprobar, formularios sin ingresar, alerta logística y flota.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA LAS FRANJAS DE ANCHO COMPLETO (DS v4, sección 26). La Dirección no envía ni aprueba
 * jornadas: nada de esto «bloquea su envío», así que lo que espera a un departamento o a la DAF va en
 * «Dependen de otros» y lo demás en «Informativo». Pura: la página solo la pinta.
 *
 * LA DAF ESPERA LA JORNADA APROBADA (2026-12-09): el servidor ya no cuenta las alertas logísticas
 * mientras falte un departamento; aquí tampoco se listan sin `jornadaAprobada`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { PendientePanel } from "../components/ui/JornadaStatusPanel.tsx";
import type { Matriz } from "../interfaces/Documento.ts";
import { isJornadaAprobada } from "./jornadaAprobada.util.ts";

export type EntradaPendientesMatriz = {
  /** No hay cuadro abierto para la fecha. */
  sinJornada: boolean;
  fecha: string;
  cabecera: Matriz["cabecera"] | null;
};

const plural = (cantidad: number, uno: string, varios: string): string => (cantidad === 1 ? uno : varios);

const pendiente = (parcial: Omit<PendientePanel, "accion" | "observada">): PendientePanel => ({
  ...parcial,
  accion: null,
  observada: false,
});

/** Los pendientes de la Matriz, en el orden en que se leen. */
export const pendientesDeMatriz = ({ sinJornada, fecha, cabecera }: EntradaPendientesMatriz): PendientePanel[] => {
  if (sinJornada) {
    return [
      pendiente({
        id: "sin-jornada",
        gravedad: "depende_de_otros",
        mensaje: "Sin jornada abierta",
        detalle: `No hay una jornada abierta para el ${fecha}. El administrador debe abrir el cuadro del día.`,
        contador: 0,
      }),
    ];
  }
  if (!cabecera) return [];
  const lista: PendientePanel[] = [];

  const sinAprobar = (cabecera.aprobaciones ?? []).filter((departamento) => departamento.estado !== "APROBADO");
  if (sinAprobar.length > 0) {
    lista.push(
      pendiente({
        id: "departamentos-sin-aprobar",
        gravedad: "depende_de_otros",
        mensaje: plural(sinAprobar.length, "Departamento sin aprobar su parte", "Departamentos sin aprobar su parte"),
        detalle: sinAprobar.map((departamento) => `${departamento.departamentoNombre}: ${departamento.texto}`).join(" · "),
        contador: sinAprobar.length,
      }),
    );
  }

  if (cabecera.formulariosSinCarga > 0) {
    lista.push(
      pendiente({
        id: "formularios-sin-carga",
        gravedad: "depende_de_otros",
        mensaje: plural(cabecera.formulariosSinCarga, "Formulario no ingresado", "Formularios no ingresados"),
        detalle: "Cada uno deja constancia en su sección, con el departamento responsable y la hora de cierre de su ventana.",
        contador: cabecera.formulariosSinCarga,
      }),
    );
  }

  if (isJornadaAprobada(cabecera) && cabecera.totalAlertas > 0) {
    lista.push(
      pendiente({
        id: "alerta-logistica",
        gravedad: "depende_de_otros",
        mensaje: "Operativos con alerta logística",
        detalle: "La DAF aún no asigna conductor o placa. Las celdas en amarillo dicen el motivo.",
        contador: cabecera.totalAlertas,
      }),
    );
  }

  if (cabecera.flota?.hayAdvertencia) {
    lista.push(
      pendiente({
        id: "flota",
        gravedad: "info",
        mensaje: "La flota declarada no alcanza",
        detalle: `Se requieren ${cabecera.flota.requeridos} vehículos y hay ${cabecera.flota.declarados} declarados.`,
        contador: cabecera.flota.requeridos,
      }),
    );
  }
  return lista;
};

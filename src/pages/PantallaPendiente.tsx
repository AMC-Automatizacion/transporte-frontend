/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Marcador de pantalla pendiente
 * Archivo: PantallaPendiente.tsx
 * Responsabilidad: Ocupar la ruta de una pantalla que todavía no se ha construido.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * TEMPORAL, Y CADA MÓDULO DE M-22 A M-29 RETIRA UNA REFERENCIA.
 *
 * Las nueve rutas existen desde M-21 porque **la navegación por rol hay que poder
 * probarla**: sin rutas, entrar por URL a una vista ajena no redirige a ninguna parte, y
 * el caso 2 del plan no se puede verificar. Con este marcador, la protección funciona
 * hoy y cada pantalla real ocupa su sitio cuando llega.
 *
 * No es una pantalla «en construcción» decorativa: dice **qué módulo la trae**, para que
 * quien la encuentre sepa si falta trabajo o si se equivocó de enlace.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC } from "react";

type PantallaPendienteProps = {
  titulo: string;
  modulo: string;
};

const PantallaPendiente: FC<PantallaPendienteProps> = ({ titulo, modulo }) => (
  <section className="flex flex-col gap-4">
    <header className="flex flex-col gap-1">
      <h1 className="text-xl font-semibold text-base-content">{titulo}</h1>
      <p className="text-sm text-gray-500">
        Esta pantalla se construye en el módulo {modulo}.
      </p>
    </header>

    <div className="alert alert-info">
      <span>
        La base de la aplicación —servicios, interfaces y navegación— ya está
        disponible. El contenido de esta vista llega con {modulo}.
      </span>
    </div>
  </section>
);

export default PantallaPendiente;

/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Layout de ingreso
 * Archivo: LoginLayout.tsx
 * Responsabilidad: El marco institucional de la ruta `/` (logo de la AMC, franjas y silueta de la
 *                  ciudad) alrededor de `LoginPage`, que reenvía al portal de Auth central.
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 * Modificado: 2026-11-26 — entrega 3a del Design System de Ejecución: sin props sin uso y con las
 *   importaciones explícitas. Las imágenes viven en `styles/auth/auth.css`.
 */
import type { FC } from "react";

import LoginPage from "../pages/LoginPage.tsx";

const LoginLayout: FC = () => (
  <div className="flex min-h-screen flex-col bg-base-200">
    <div className="h-32 w-full">
      <div className="logo-amc mt-4 ml-4 h-2/3 w-92" />
    </div>
    <div className="barra-transversal my-1 h-2 w-full" />
    <div className="flex flex-1 items-center justify-center bg-secondary">
      <LoginPage />
    </div>
    <div className="barra-transversal my-1 h-2 w-full" />
    <div className="footer-login relative h-40 w-full">
      <div className="gif-metro absolute right-0 bottom-0 h-32 w-full" />
    </div>
  </div>
);

export default LoginLayout;

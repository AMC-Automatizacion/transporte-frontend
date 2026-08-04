/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Configuración de rutas
 * Archivo: routes.tsx
 * Responsabilidad: Declarar las rutas de la aplicación y su protección por rol.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-04
 */

import type { RouteObject } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import LoginLayout from "../layouts/LoginLayout";

/**
 * Las nueve pantallas cuelgan de /home, que es donde está montado MainLayout.
 * Se incorporan en la etapa E10 de docs/IMPLEMENTATION_GUIDE.md §12, cada una con
 * carga diferida y envuelta en RutaProtegida:
 *
 *   /home/cuadro/registro                   DMIP Operativos · DMIP Inspecciones · DMIT
 *   /home/cuadro/mis-operativos             Ídem
 *   /home/cuadro/transporte                 DAF
 *   /home/cuadro/matriz                     Director
 *   /home/cuadro/ordenes                    Director
 *   /home/mis-ordenes                       Funcionario
 *   /home/administracion/personal           Administrador
 *   /home/administracion/catalogos-cuadro   Administrador
 *   /home/administracion/ventanas           Administrador
 */
export const routes: RouteObject[] = [
  {
    path: "/",
    Component: LoginLayout,
    children: [],
  },
  {
    path: "/home",
    Component: MainLayout,
    children: [],
  },
];

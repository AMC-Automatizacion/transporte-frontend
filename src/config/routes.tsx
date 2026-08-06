/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Configuración de rutas
 * Archivo: routes.tsx
 * Responsabilidad: Declarar las rutas de la aplicación y su protección por rol.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * CARGA DIFERIDA EN TODAS LAS PANTALLAS. Requisito P-01 de `MODULE_REVIEW.md`.
 *
 * El paquete ya pesaba 334 kB **sin una sola pantalla**, y `react-pdf` —que llega con la
 * matriz y las órdenes— es de los más pesados del ecosistema. Declarar las nueve rutas
 * con `lazy` ahora cuesta este archivo; hacerlo después de acumularlas obliga a revisar
 * nueve pantallas ya escritas.
 *
 * Cada ruta lleva **su propio `Suspense`** y no uno solo en la raíz: con un límite común,
 * cambiar de pantalla vaciaría toda la zona de contenido, incluida la cabecera de la
 * jornada que ya estaba dibujada.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LA PROTECCIÓN ES DOBLE, Y LAS DOS CAPAS HACEN COSAS DISTINTAS:
 *
 *   · `RutaProtegida` impide **entrar por URL** a una vista ajena (caso 2 del plan).
 *   · La navegación muestra los ítems ajenos **atenuados** (PER-07), para que el usuario
 *     comprenda que existen y no le corresponden.
 *
 * Ninguna de las dos sustituye al servidor: la autorización real ocurre allí.
 */

import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, type RouteObject } from "react-router-dom";

import Loading from "../components/common/Loading";
import RutaProtegida from "../components/common/RutaProtegida";
import LoginLayout from "../layouts/LoginLayout";
import MainLayout from "../layouts/MainLayout";
import { rolUser } from "./env";

// Marcador temporal: cada módulo de M-22 a M-29 sustituye una de estas referencias por
// la pantalla real, sin tocar el resto de este archivo.
const PantallaPendiente = lazy(() => import("../pages/PantallaPendiente.tsx"));

// P-01 · registro de operativo. Primera pantalla real (M-22).
const CuadroRegistroPage = lazy(() => import("../pages/CuadroRegistroPage.tsx"));

const rolesDepartamentales = [
  rolUser.rolDmipOperativos,
  rolUser.rolDmipInspecciones,
  rolUser.rolDmitInstructor,
];

/** Las nueve pantallas, con los roles que pueden abrirlas. FASE5 §3.1. */
const pantallas = [
  {
    path: "cuadro/registro",
    titulo: "Registro de operativo",
    modulo: "M-22",
    roles: rolesDepartamentales,
  },
  {
    path: "cuadro/mis-operativos",
    titulo: "Mis operativos",
    modulo: "M-23",
    roles: rolesDepartamentales,
  },
  {
    path: "cuadro/transporte",
    titulo: "Asignación de transporte",
    modulo: "M-24",
    roles: [rolUser.rolDaf],
  },
  {
    path: "cuadro/matriz",
    titulo: "Matriz Consolidada del Día",
    modulo: "M-25",
    roles: [rolUser.rolDirector],
  },
  {
    path: "cuadro/ordenes",
    titulo: "Órdenes de servicio",
    modulo: "M-26",
    roles: [rolUser.rolDirector],
  },
  {
    path: "mis-ordenes",
    titulo: "Mis órdenes",
    modulo: "M-26",
    roles: [rolUser.rolFuncionario],
  },
  {
    path: "administracion/personal",
    titulo: "Personal y disponibilidad",
    modulo: "M-27",
    roles: [rolUser.rolAdministrador],
  },
  {
    path: "administracion/catalogos-cuadro",
    titulo: "Catálogos del cuadro",
    modulo: "M-28",
    roles: [rolUser.rolAdministrador],
  },
  {
    path: "administracion/ventanas",
    titulo: "Ventanas y parámetros",
    modulo: "M-29",
    roles: [rolUser.rolAdministrador],
  },
] as const;

/**
 * Envuelve la pantalla en su límite de carga y su guarda de rol.
 *
 * El orden importa: `RutaProtegida` **fuera** de `Suspense`. Al revés, la aplicación
 * descargaría el paquete de una pantalla para descubrir después que el rol no puede
 * verla, que es justo el trabajo que la carga diferida evita.
 */
const protegida = (roles: readonly number[], contenido: ReactNode): ReactNode => (
  <RutaProtegida rolesPermitidos={[...roles]}>
    <Suspense fallback={<Loading />}>{contenido}</Suspense>
  </RutaProtegida>
);

export const routes: RouteObject[] = [
  {
    path: "/",
    Component: LoginLayout,
    children: [],
  },
  {
    path: "/home",
    Component: MainLayout,
    children: [
      // P-01, ya construida. Se declara antes del recorrido de marcadores, que la omite.
      {
        path: "cuadro/registro",
        element: protegida(rolesDepartamentales, <CuadroRegistroPage />),
      },
      ...pantallas
        .filter((pantalla) => pantalla.path !== "cuadro/registro")
        .map((pantalla) => ({
          path: pantalla.path,
          element: protegida(
            pantalla.roles,
            <PantallaPendiente
              titulo={pantalla.titulo}
              modulo={pantalla.modulo}
            />,
          ),
        })),
      // Una ruta desconocida bajo /home vuelve al inicio del área, no a una página en
      // blanco. `RutaProtegida` ya redirige aquí cuando el rol no corresponde.
      { path: "*", element: <Navigate to="/home" replace /> },
    ],
  },
];

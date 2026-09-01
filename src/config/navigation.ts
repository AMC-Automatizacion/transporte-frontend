/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Navigation
 * Archivo: navigation.ts
 * Responsabilidad: Definir la estructura del menú lateral del módulo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-04
 */

import { rolUser, type RolDepartamental } from "./env";

export type NavigationItem = {
  id: string;
  label: string;
  path: string;
  icon?: string;
  children?: NavigationItem[];
  requiredRole?: string;
  requiredPermissions?: string[];
  /** Códigos de rol que pueden ver el ítem. Si no se define, lo ven todos. */
  allowedRoles?: RolDepartamental[];
  defaultOpen?: boolean;
};

// Departamentos que registran operativos en sus propios formularios.
const rolesDepartamentales = [
  rolUser.rolDmipOperativos,
  rolUser.rolDmipInspecciones,
  rolUser.rolDmitInstructor,
];

/**
 * PER-07: los ítems no autorizados se muestran atenuados y bloqueados, no ocultos,
 * para que el usuario comprenda que existen y no le corresponden.
 * Ver docs/FASE5-diseno-interfaz.md §3.2.
 */
export const shellNavigationItems: NavigationItem[] = [
  {
    id: "cuadro",
    label: "Cuadro de Colores",
    path: "cuadro",
    icon: "documentacion",
    defaultOpen: true,
    children: [
      {
        id: "cuadro-registro",
        label: "Registro de operativo",
        path: "cuadro/registro",
        icon: "documentacion",
        allowedRoles: rolesDepartamentales,
      },
      {
        id: "cuadro-mis-operativos",
        label: "Mis operativos",
        path: "cuadro/mis-operativos",
        icon: "documentacion",
        allowedRoles: rolesDepartamentales,
      },
      /*
        ═══════════════════════════════════════════════════════════════════════════
        AQUÍ HUBO UNA ENTRADA A «Personal y disponibilidad», Y SE RETIRÓ EL 2026-09-01.

        La puso PER-09 el 27-AGO para que los tres departamentos vieran a su gente junto
        a lo que hacen a diario. Compartía ruta con la de «Administración» y no producía
        duplicado, porque los `allowedRoles` de las dos eran disjuntos.

        El negocio decidió que P-07 la abra **solo `ADMINISTRADOR_DMIP`**, así que esta
        entrada se quedaba sin nadie a quien mostrarse. Se retira en lugar de dejarla con
        una lista vacía: una entrada que nunca se pinta es una que nadie recuerda por qué
        existe. La de «Administración» sigue abajo, y es la única.
        ═══════════════════════════════════════════════════════════════════════════
      */
      {
        id: "cuadro-jornada",
        label: "Jornada del Día",
        path: "cuadro/jornada",
        icon: "jornada",
        // Los tres desde el 2026-09-01. Ver la nota de la ruta en `routes.tsx`.
        allowedRoles: rolesDepartamentales,
      },
      {
        id: "cuadro-transporte",
        label: "Asignación de transporte",
        path: "cuadro/transporte",
        icon: "documentacion",
        allowedRoles: [rolUser.rolDaf],
      },
      {
        id: "cuadro-jornada-conductores",
        label: "Jornada de los conductores",
        path: "cuadro/jornada-conductores",
        icon: "documentacion",
        allowedRoles: [rolUser.rolDaf, rolUser.rolDirector],
      },
      {
        id: "cuadro-capacidad",
        label: "Capacidad de flota",
        path: "cuadro/capacidad",
        icon: "documentacion",
        allowedRoles: [rolUser.rolDaf],
      },
      {
        id: "cuadro-matriz",
        label: "Matriz Consolidada",
        path: "cuadro/matriz",
        icon: "estadisticas",
        allowedRoles: [rolUser.rolDirector],
      },
      {
        id: "cuadro-ordenes",
        label: "Órdenes de servicio",
        path: "cuadro/ordenes",
        icon: "documentacion",
        allowedRoles: [rolUser.rolDirector],
      },
    ],
  },
  {
    id: "mis-ordenes",
    label: "Mis órdenes",
    path: "mis-ordenes",
    icon: "documentacion",
    allowedRoles: [rolUser.rolFuncionario],
  },
  {
    id: "administracion",
    label: "Administración",
    path: "administracion",
    icon: "documentacion",
    defaultOpen: false,
    allowedRoles: [rolUser.rolAdministradorDmip],
    children: [
      {
        id: "administracion-personal",
        label: "Personal y disponibilidad",
        path: "administracion/personal",
        icon: "documentacion",
        // Los dos administradores con personal a cargo. Cada uno ve el suyo: lo acota el
        // servidor por dirección, no esta lista. Ver la nota en `routes.tsx`.
        allowedRoles: [
          rolUser.rolAdministradorDmip,
          rolUser.rolAdministradorDmit,
        ],
      },
      {
        id: "administracion-catalogos",
        label: "Catálogos del cuadro",
        path: "administracion/catalogos-cuadro",
        icon: "documentacion",
        allowedRoles: [rolUser.rolAdministradorDmip],
      },
      {
        id: "administracion-ventanas",
        label: "Ventanas y parámetros",
        path: "administracion/ventanas",
        icon: "documentacion",
        allowedRoles: [rolUser.rolAdministradorDmip],
      },
      {
        id: "administracion-roles-auth",
        label: "Roles de Auth central",
        path: "administracion/roles-auth",
        icon: "documentacion",
        allowedRoles: [rolUser.rolAdministradorDmip],
      },
      {
        id: "administracion-usuarios",
        label: "Cuentas del cuadro",
        path: "administracion/usuarios",
        icon: "documentacion",
        allowedRoles: [rolUser.rolAdministradorDmip],
      },
      {
        id: "administracion-flota",
        label: "Conductores y vehículos",
        path: "administracion/flota",
        icon: "documentacion",
        // Las dos de la flota, solo `ADMINISTRADOR_DAF`. Ver la nota en `routes.tsx`:
        // el menú y la ruta se comprueban por separado y tienen que decir lo mismo.
        allowedRoles: [rolUser.rolAdministradorDaf],
      },
      {
        id: "administracion-mantenimiento",
        label: "Mantenimiento de vehículos",
        path: "administracion/mantenimiento",
        icon: "documentacion",
        allowedRoles: [rolUser.rolAdministradorDaf],
      },
    ],
  },
];

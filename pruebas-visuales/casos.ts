/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capturas y test visual
 * Archivo: casos.ts
 * Responsabilidad: Las rutas (y las capas que se abren) que capturan y miden las pruebas visuales.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Lo comparten `rutas.spec.ts` (capturas) y `fuentes.spec.ts` (ningún texto bajo 12 px): Playwright
 * no deja que un archivo de prueba importe otro.
 */
import type { Page } from "@playwright/test";

export const FECHA = process.env.SIGOC_FECHA ?? "2026-11-27";

/** Hoy + N días, AAAA-MM-DD en hora local: la franja de la jornada del registro (2026-12-01). */
const enDias = (dias: number): string => {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
};

/**
 * Ruta, nombre de la captura y, si hace falta, cómo abrir un modal o cajón antes de capturar.
 * `completa` captura la página entera (no solo los 900 px visibles).
 */
export type Caso = { nombre: string; ruta: string; abrir?: (pagina: Page) => Promise<void>; completa?: boolean };

export const CASOS: Caso[] = [
  { nombre: "01-registro", ruta: "/home/cuadro/registro" },
  { nombre: "02-mis-operativos", ruta: "/home/cuadro/mis-operativos" },
  { nombre: "03-jornada", ruta: `/home/cuadro/jornada?fecha=${FECHA}` },
  { nombre: "04-matriz", ruta: `/home/cuadro/matriz?fecha=${FECHA}` },
  { nombre: "05-ordenes", ruta: `/home/cuadro/ordenes?fecha=${FECHA}` },
  { nombre: "06-planificar", ruta: `/home/cuadro/transporte?fecha=${FECHA}` },
  { nombre: "07-turnos", ruta: "/home/administracion/turnos-conductores" },
  { nombre: "08-flota", ruta: "/home/administracion/flota" },
  { nombre: "09-traslados", ruta: "/home/administracion/traslados" },
  { nombre: "10-personal", ruta: "/home/administracion/personal" },
  { nombre: "11-catalogos", ruta: "/home/administracion/catalogos-cuadro" },
  { nombre: "12-formularios", ruta: "/home/administracion/formularios-cuadro" },
  { nombre: "13-ventanas", ruta: "/home/administracion/ventanas" },
  { nombre: "14-roles-auth", ruta: "/home/administracion/roles-auth" },
  { nombre: "15-usuarios", ruta: "/home/administracion/usuarios" },
  { nombre: "16-carga-inicial", ruta: "/home/administracion/carga-inicial" },
  { nombre: "17-reportes", ruta: "/home/reportes" },
  { nombre: "18-no-existe", ruta: "/home/esta-ruta-no-existe" },
  {
    nombre: "19-flota-nuevo-vehiculo",
    ruta: "/home/administracion/flota?tab=vehiculos",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: /^Nuevo veh/ }).first().click();
    },
  },
  {
    nombre: "20-registro-reparto",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: /Ver reparto de carga/ }).first().click();
    },
  },
  { nombre: "21-flota-garajes", ruta: "/home/administracion/flota?tab=garajes" },
  {
    nombre: "22-flota-editar-garaje",
    ruta: "/home/administracion/flota?tab=garajes",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: /^Editar/ }).first().click();
    },
  },
  { nombre: "23-registro-completo", ruta: "/home/cuadro/registro", completa: true },
  { nombre: "24-jornada-completa", ruta: `/home/cuadro/jornada?fecha=${FECHA}`, completa: true },
  { nombre: "25-ordenes-completa", ruta: `/home/cuadro/ordenes?fecha=${FECHA}`, completa: true },
  { nombre: "26-turnos-completo", ruta: "/home/administracion/turnos-conductores", completa: true },
  { nombre: "27-personal-completo", ruta: "/home/administracion/personal", completa: true },
  // La franja de la jornada (2026-12-01): la verde es «01-registro» (mañana); naranja y roja.
  { nombre: "28-registro-anticipado", ruta: `/home/cuadro/registro?fecha=${enDias(3)}` },
  { nombre: "29-registro-hoy", ruta: `/home/cuadro/registro?fecha=${enDias(0)}` },
  // Ventana por jornada (2026-12-01): mañana pedida en la URL. Verde antes de la hora de cierre de
  // hoy; roja con «Mañana» y «Cerrado» después. «01-registro» (sin fecha) pasa entonces a la próxima
  // fecha abierta, con el aviso en la franja.
  { nombre: "33-registro-manana", ruta: `/home/cuadro/registro?fecha=${enDias(1)}` },
  // Catálogos en dos niveles (2026-12-01): «Zonas de la ciudad» y el cajón «Agregar zonales».
  { nombre: "30-catalogos-zonas", ruta: "/home/administracion/catalogos-cuadro?nivel=zonas" },
  {
    nombre: "31-catalogos-agregar-zonales",
    ruta: "/home/administracion/catalogos-cuadro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: "+ Agregar zonales" }).click();
    },
  },
  {
    nombre: "32-catalogos-areas",
    ruta: "/home/administracion/catalogos-cuadro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: "Cambiar" }).click();
    },
  },
  // Áreas en Formularios del cuadro (2026-12-01): el selector desde la tabla y el cajón de alta.
  {
    nombre: "34-formularios-areas",
    ruta: "/home/administracion/formularios-cuadro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: /^Cambiar las áreas de / }).first().click();
    },
  },
  {
    nombre: "35-formularios-alta",
    ruta: "/home/administracion/formularios-cuadro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: "+ Nuevo formulario" }).click();
    },
  },
  // Jornada del Día con la franja (2026-12-01) y su lista de alertas.
  {
    nombre: "36-jornada-alertas",
    ruta: `/home/cuadro/jornada?fecha=${FECHA}`,
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: /alertas?: ver la lista/ }).click();
    },
  },
  // «Nuevo conductor» desde Auth central (2026-12-01): el paso 1.
  {
    nombre: "37-flota-nuevo-conductor",
    ruta: "/home/administracion/flota?tab=conductores",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: "Nuevo conductor" }).click();
    },
  },
  // Selector de hora (2026-12-02): el popover del Fin abierto, sin la lista nativa de Chrome.
  {
    nombre: "38-registro-selector-hora",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      await pagina.getByLabel("Hora de fin", { exact: true }).click();
    },
  },
  // Panel de turnos (2026-12-02): «Turnos» del primer conductor abre el mes en un panel lateral.
  {
    nombre: "39-flota-panel-turnos",
    ruta: "/home/administracion/flota?tab=conductores",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: /^Turnos de / }).first().click();
      await pagina.getByRole("dialog").getByText("Turnos del conductor").waitFor();
    },
  },
  // «Vehículos de hoy» por conductor (2026-12-03): el modal en dos columnas del paso 1.
  {
    nombre: "40-vehiculos-hoy-rotacion",
    ruta: `/home/cuadro/transporte?fecha=${FECHA}`,
    abrir: async (pagina) => {
      const paso1 = pagina.getByRole("button", { name: /^1 Preparar/ });
      await paso1.waitFor();
      await paso1.click();
      await pagina.getByRole("button", { name: /^(Gestionar vehículos|Ver o corregir)$/ }).click();
      await pagina.getByRole("dialog", { name: "¿Qué vehículo lleva cada conductor?" }).waitFor();
    },
  },
  {
    // «Taller» abre «Programar mantenimiento» de Flota encima del modal (2026-12-03, decisión A).
    nombre: "41-taller-programar-mantenimiento",
    ruta: `/home/cuadro/transporte?fecha=${FECHA}`,
    abrir: async (pagina) => {
      const paso1 = pagina.getByRole("button", { name: /^1 Preparar/ });
      await paso1.waitFor();
      await paso1.click();
      await pagina.getByRole("button", { name: /^(Gestionar vehículos|Ver o corregir)$/ }).click();
      const modal = pagina.getByRole("dialog", { name: "¿Qué vehículo lleva cada conductor?" });
      await modal.waitFor();
      await modal.getByRole("group", { name: /^Estado de / }).first().getByRole("button", { name: "Taller" }).click();
      await pagina.getByRole("dialog", { name: "Programar mantenimiento" }).waitFor();
    },
  },
  {
    // Horario del operativo en 24 h (2026-12-03): el atajo nocturno y el selector de Fin abierto.
    nombre: "42-registro-horario-24h",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: "20H00 a 04H00" }).click();
      await pagina.getByLabel("Hora de fin", { exact: true }).click();
      await pagina.getByRole("listbox", { name: "Minutos" }).waitFor();
    },
  },
  {
    // Hora en 24 h con buscador (2026-12-04): «8» en Inicio muestra la lista filtrada.
    nombre: "43-registro-hora-buscador",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      await pagina.getByLabel("Hora de inicio", { exact: true }).fill("8");
      await pagina.getByRole("listbox", { name: "Horas que coinciden" }).waitFor();
    },
  },
  {
    // Punto de encuentro con buscador (2026-12-04): la primera zonal y la lista de sus puntos.
    nombre: "44-registro-punto-buscador",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      const zonales = pagina.getByRole("combobox", { name: /^Zonales/ });
      await zonales.click();
      await zonales.press("Enter");
      const punto = pagina.getByLabel(/Punto de encuentro/);
      await punto.click();
      await pagina.getByRole("listbox", { name: "Puntos de encuentro" }).waitFor();
    },
  },
  {
    // Limpiaparabrisas es el 2 y sugiere «Vehículo de otra institución» (2026-12-04): el selector abierto.
    nombre: "45-registro-formularios-orden",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: /^Formulario/ }).click();
      await pagina.getByRole("listbox", { name: "Formularios" }).waitFor();
    },
  },
  {
    nombre: "46-registro-limpiaparabrisas-sugerido",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: /^Formulario/ }).click();
      await pagina.getByRole("option", { name: /LIMPIAPARABRISAS/ }).click();
      await pagina.getByText("Sugerido: Vehículo de otra institución").waitFor();
    },
  },
  {
    // Registrar sin personal (2026-12-04): el 1 con horario, sin nadie: aviso y «Personal 0 · opcional».
    nombre: "47-registro-sin-personal",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: "08H00 a 16H00" }).click();
      await pagina.getByText("Sin personal: el operativo queda registrado").waitFor();
    },
  },
  {
    // Punto de encuentro por zonal (2026-12-04): dos zonales, un encabezado por zonal y solo el nombre.
    nombre: "48-registro-punto-por-zonal",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      const zonales = pagina.getByRole("combobox", { name: /^Zonales/ });
      await zonales.click();
      await zonales.press("Enter");
      await zonales.press("Enter");
      const punto = pagina.getByLabel(/Punto de encuentro/);
      await punto.click();
      await pagina.getByRole("listbox", { name: "Puntos de encuentro" }).waitFor();
    },
  },
  {
    // El 4 · Patrulla ECU Diurna sin personal (2026-12-08): un solo código, el personal es opcional.
    nombre: "49-registro-form4-sin-personal",
    ruta: "/home/cuadro/registro",
    abrir: async (pagina) => {
      await pagina.getByRole("button", { name: /^Formulario/ }).click();
      await pagina.getByRole("option", { name: /4\. PATRULLA ECU DIURNA/ }).click();
      await pagina.getByRole("button", { name: "08H00 a 16H00" }).click();
      await pagina.getByText("Sin personal: el operativo queda registrado").waitFor();
    },
  },
];

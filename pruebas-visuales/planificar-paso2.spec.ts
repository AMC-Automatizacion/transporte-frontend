/**
 * App: Cuadro de Colores
 * Módulo: Transporte DAF
 * Feature: Planificar el día · paso 2 en vista dividida · test visual
 * Archivo: planificar-paso2.spec.ts
 * Responsabilidad: Comprobar en 1366×768 y 1920×1080 que el paso 2 cabe en una pantalla (lista y
 *   línea de tiempo sin desplazar la página en 1920), que elegir un operativo marca su horario, que
 *   «Asignar» con un conductor libre lo saca de la lista y que el ocupado tiene «Asignar» apagado
 *   con su motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `transporte-backend/docs/PLAN-planificar-paso2-vista-dividida.md`, D8. La API de Transporte
 * se SIMULA con `page.route` (jornada, planificación, candidatos, propuesta, asignar y la ventana
 * abierta): el resultado no depende de la base local ni de la hora. La sesión la firma el contenedor
 * del backend, como en las demás pruebas visuales.
 *
 * Con `CAPTURAS_DIR=<carpeta>` guarda además una captura de cada tamaño.
 */
import { join } from "node:path";

import { expect, test, type Page, type Route } from "@playwright/test";

import { firmarSesionDePrueba } from "./sesion.ts";

const FECHA = "2026-11-28";
const DIRECTORIO = process.env.CAPTURAS_DIR;

const TAMANOS = [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

type Op = {
  id: number;
  identificador: string;
  formulario: string;
  horaInicio: string;
  horaFin: string;
  zonal: string;
  punto: string;
  personas: number;
};

const PENDIENTES: Op[] = [
  { id: 1, identificador: "IG-001-28-NOV-2026", formulario: "8 · Inspecciones técnicas y generales", horaInicio: "08:00", horaFin: "16:00", zonal: "Zonal Eugenio Espejo", punto: "AMC Eugenio Espejo", personas: 1 },
  { id: 2, identificador: "IGECU-001-28-NOV-2026", formulario: "5 · Patrulla ECU diurna", horaInicio: "08:00", horaFin: "16:00", zonal: "DMQ", punto: "AMC Matriz", personas: 2 },
  { id: 3, identificador: "IGNECU-001-28-NOV-2026", formulario: "6 · Patrulla ECU nocturna", horaInicio: "20:00", horaFin: "23:30", zonal: "DMQ", punto: "AMC Matriz", personas: 3 },
  { id: 4, identificador: "OC-001-28-NOV-2026", formulario: "7 · Operativos e intervenciones DMIT-DMIP", horaInicio: "08:00", horaFin: "16:00", zonal: "Zonal Calderón", punto: "AZ Calderón", personas: 4 },
  { id: 5, identificador: "OCF-001-28-NOV-2026", formulario: "1 · Operativos de control fijos", horaInicio: "16:00", horaFin: "18:00", zonal: "Zonal Calderón", punto: "Estación Río Coca", personas: 1 },
  { id: 6, identificador: "OCPMO-001-28-NOV-2026", formulario: "2 · Control de punto de mando operativo (PMO)", horaInicio: "08:00", horaFin: "16:00", zonal: "Zonal Calderón", punto: "PMO Centro Histórico", personas: 1 },
];

/** SOSA ocupado de 8 a 4 con OCL-001; ESCALERAS libre; TOAPANTA de noche. */
const CONDUCTORES = [
  { id: 10, nombre: "SOSA JOSE LUIS", turno: "DIA", vehiculoId: 100, placa: "PMA-3370" },
  { id: 11, nombre: "ESCALERAS KEVIN ANDRES", turno: "DIA", vehiculoId: 101, placa: "PMA-7895" },
  { id: 12, nombre: "TOAPANTA MARCO", turno: "NOCHE", vehiculoId: 102, placa: "PMA-9213" },
];

const tramo = (id: number, operativoId: number, identificador: string, conductorId: number, horaInicio: string, horaFin: string) => {
  const conductor = CONDUCTORES.find((c) => c.id === conductorId)!;
  return {
    id,
    operativoId,
    identificador,
    tipo: "COMPLETO",
    horaInicio,
    horaFin,
    cruzaMedianoche: false,
    conductorId,
    conductor: conductor.nombre,
    vehiculoId: conductor.vehiculoId,
    placa: conductor.placa,
    zonalOrigen: null,
    zonalDestino: null,
    compartidoConTramoId: null,
    descripcion: null,
  };
};

/** El estado que la API simulada devuelve; «asignar» lo cambia como lo haría el servidor. */
class Jornada {
  asignados = new Map<number, number>();

  operativo(op: Op) {
    const conductorId = this.asignados.get(op.id) ?? null;
    const conductor = CONDUCTORES.find((c) => c.id === conductorId) ?? null;
    return {
      id: op.id,
      identificador: op.identificador,
      formulario: op.formulario,
      horaInicio: op.horaInicio,
      horaFin: op.horaFin,
      zonal: op.zonal,
      zonalId: 1,
      punto: op.punto,
      tipoTransporte: "COMPLETO",
      esMacrooperativo: false,
      transporteLiberado: false,
      personas: op.personas,
      cubierto: conductor !== null,
      parcial: false,
      tramos: [],
      conductores: conductor ? [{ id: conductor.id, nombre: conductor.nombre }] : [],
      placas: conductor ? [conductor.placa] : [],
    };
  }

  resumen() {
    const cubiertosExtra = this.asignados.size;
    const operativos = [
      { ...this.operativo({ id: 90, identificador: "OCL-001-28-NOV-2026", formulario: "3 · Limpieza", horaInicio: "08:00", horaFin: "16:00", zonal: "Zonal Norte", punto: "AZ Norte", personas: 2 }), cubierto: true, conductores: [{ id: 10, nombre: "SOSA JOSE LUIS" }], placas: ["PMA-3370"] },
      ...PENDIENTES.map((op) => this.operativo(op)),
    ];
    return {
      fecha: FECHA,
      pasos: { pasoInicial: 2, completos: { 1: true, 2: true, 3: false, 4: false } },
      preparacion: { requisitos: [], listos: true, pendientes: 0, conductoresIncompletos: [] },
      ventana: { abierta: true, horaApertura: "06:00", horaCierre: "23:00", mensaje: "", zonaHoraria: "America/Guayaquil" },
      totales: {
        operativos: 7,
        cubiertos: 1 + cubiertosExtra,
        sinConductor: 6 - cubiertosExtra,
        propiosMedios: 0,
        conductoresEnUso: 1 + cubiertosExtra,
        libresEnUso: 0,
        vehiculosDisponibles: 19,
        vehiculosEnUso: 1,
        enTaller: 0,
        avisos: 0,
        conductoresConTurno: 3,
      },
      operativos,
      conductores: CONDUCTORES.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        turno: c.turno,
        activado: false,
        ausente: false,
        vehiculoId: c.vehiculoId,
        placa: c.placa,
        vehiculoIds: [c.vehiculoId],
        tramoIds: [],
        avisos: [],
        hojaRuta: null,
      })),
      vehiculos: { flota: 20, confirmada: true, confirmadaEn: null, lista: [] },
      finDelDia: [],
      garajes: [],
    };
  }

  planificacion() {
    const tramos = [tramo(500, 90, "OCL-001", 10, "08:00", "16:00")];
    for (const [operativoId, conductorId] of this.asignados) {
      const op = PENDIENTES.find((o) => o.id === operativoId)!;
      tramos.push(tramo(600 + operativoId, operativoId, op.identificador.split("-28")[0], conductorId, op.horaInicio, op.horaFin));
    }
    return {
      fecha: FECHA,
      inicioJornada: "05:00",
      ventanasTurno: {
        DIA: { inicio: 60, fin: 780 },
        NOCHE: { inicio: 780, fin: 1500 },
        ECU_NOCHE: { inicio: 900, fin: 1440 },
      },
      operativos: [],
      bloques: [],
      tramos,
      conductores: CONDUCTORES.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        sector: null,
        jornada: null,
        parqueaderoAutorizado: false,
        actaVigente: false,
        turno: c.turno,
        activado: false,
        ausente: false,
        ultimoFinAyer: null,
        vehiculoHabitualId: c.vehiculoId,
      })),
      vehiculos: [],
    };
  }

  /** Lo mismo que respondería `GET /transporte/candidatos/:id`. */
  candidatos(operativoId: number) {
    const op = PENDIENTES.find((o) => o.id === operativoId)!;
    const deDia = op.horaInicio >= "06:00" && op.horaFin <= "18:00";
    const ocupaSosa = op.horaInicio < "16:00" && op.horaFin > "08:00";
    return {
      operativo: { id: op.id, identificador: op.identificador, formulario: op.formulario, horaInicio: op.horaInicio, horaFin: op.horaFin, zonal: op.zonal, tipoTransporte: "COMPLETO", esMacrooperativo: false },
      actual: null,
      candidatos: CONDUCTORES.map((c) => {
        const ocupado = c.id === 10 && ocupaSosa;
        const fuera = (c.turno === "DIA") !== deDia;
        return {
          conductorId: c.id,
          nombre: c.nombre,
          turno: c.turno,
          vehiculoId: c.vehiculoId,
          placa: c.placa,
          categoria: ocupado ? "OCUPADO" : fuera ? "FUERA_TURNO" : "DISPONIBLE",
          motivo: ocupado ? "Ocupado 08H00–16H00 con OCL-001" : fuera ? "Fuera de su turno" : "Libre en ese horario",
          avisos: [],
          actual: false,
          asignable: !ocupado,
        };
      }),
    };
  }
}

async function simularApi(pagina: Page, jornada: Jornada): Promise<void> {
  await pagina.route(/\/api\/v1\//, async (ruta: Route) => {
    const peticion = ruta.request();
    const url = new URL(peticion.url());
    const camino = url.pathname.replace(/^.*\/api\/v1/, "");
    const metodo = peticion.method();
    const json = (cuerpo: unknown) => ruta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(cuerpo) });

    if (metodo === "GET" && camino === "/ventanas/estado") {
      const respuesta = await ruta.fetch();
      const cuerpo = (await respuesta.json()) as Record<string, unknown>;
      return ruta.fulfill({ response: respuesta, json: { ...cuerpo, abierta: true } });
    }
    if (metodo === "GET" && camino === `/transporte/jornada-daf/${FECHA}`) return json(jornada.resumen());
    if (metodo === "GET" && camino === `/transporte/planificacion/${FECHA}`) return json(jornada.planificacion());
    if (metodo === "GET" && camino.startsWith("/transporte/candidatos/")) {
      return json(jornada.candidatos(Number(camino.split("/").pop())));
    }
    if (metodo === "GET" && camino === `/transporte/huecos/${FECHA}`) {
      return json({ fecha: FECHA, inicioJornada: "05:00", minimoMin: 60, zonalDestino: null, conductores: [], vehiculos: [] });
    }
    if (metodo === "POST" && camino === "/transporte/optimizar") {
      const cuerpo = peticion.postDataJSON() as { simular?: boolean };
      if (cuerpo.simular) {
        return json({ simulacion: true, total: 6, cubiertosSinLibres: 0, cubiertosConLibres: 0, sugerencia: { aplica: false, pendientesSinLibres: 0, operativosExtra: 0, libres: [] } });
      }
      return json({ estrategia: "", cubiertos: 0, total: 0, avisos: 0, asignaciones: [], activaciones: [], compartidos: [], sinRecurso: [] });
    }
    if (metodo === "POST" && camino === "/transporte/tramos/asignar") {
      const cuerpo = peticion.postDataJSON() as { operativoIds: number[]; conductorId: number };
      for (const id of cuerpo.operativoIds) jornada.asignados.set(id, cuerpo.conductorId);
      return json({});
    }
    return ruta.fallback();
  });
}

test.beforeEach(async ({ context, baseURL }) => {
  const { nombre, valor } = firmarSesionDePrueba();
  const { hostname } = new URL(baseURL ?? "http://localhost:5180");
  await context.addCookies([{ name: nombre, value: valor, domain: hostname, path: "/" }]);
});

/** ¿Se desplaza la página? El armazón desplaza `<main>`, no el documento. */
const desplazamientoDePagina = (pagina: Page) =>
  pagina.evaluate(() => {
    const principal = document.querySelector("#contenido-principal") as HTMLElement;
    return {
      sobrante: principal.scrollHeight - principal.clientHeight,
      documento: document.documentElement.scrollHeight - window.innerHeight,
    };
  });

for (const tamano of TAMANOS) {
  test.describe(`Paso 2 en ${tamano.width}×${tamano.height}`, () => {
    test.use({ viewport: tamano });

    test("vista dividida: seleccionar marca el horario, el ocupado dice su motivo y «Asignar» saca de la lista", async ({ page }) => {
      const jornada = new Jornada();
      await simularApi(page, jornada);
      await page.goto(`/home/cuadro/transporte?fecha=${FECHA}`);

      const lista = page.locator("[data-lista-por-asignar]");
      const linea = page.getByTestId("contenedor-linea");
      await expect(page.getByTestId("por-asignar-1")).toBeVisible();
      await expect(linea).toBeVisible();

      // Las dos columnas a la vista; en 1920, sin desplazar la página.
      await expect(lista).toBeInViewport();
      await expect(linea).toBeInViewport();
      if (tamano.width >= 1920) {
        const { sobrante, documento } = await desplazamientoDePagina(page);
        expect(sobrante, "la página no debe desplazarse en vertical").toBeLessThanOrEqual(1);
        expect(documento).toBeLessThanOrEqual(1);
        await expect(page.locator("[data-pie-fijo]")).toBeInViewport();
      }
      // El eje: cada 2 h, o cada 6 h si la línea mide menos de 900 px.
      const ancho = await linea.evaluate((nodo) => nodo.getBoundingClientRect().width);
      await expect(linea).toHaveAttribute("data-horas-por-marca", ancho < 900 ? "6" : "2");

      // Seleccionar un operativo marca su horario en los carriles.
      const marca = page.getByTestId("marca-seleccion").first();
      await expect(marca).toBeVisible();
      const antes = await marca.boundingBox();
      await page.getByTestId("por-asignar-5").click();
      await expect(page.getByTestId("por-asignar-5")).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("[data-barra-asignando]")).toContainText("OCF-001-28-NOV-20264:00 PM – 6:00 PM");
      await expect.poll(async () => (await marca.boundingBox())?.x).not.toBe(antes?.x);

      // De 8 a 4, el conductor ocupado tiene «Asignar» apagado y dice el motivo.
      await page.getByTestId("por-asignar-1").click();
      const ocupado = page.getByTestId("fila-conductor-10");
      await expect(ocupado.getByText("Ocupado", { exact: true })).toBeVisible();
      await expect(page.getByTestId("motivo-conductor-10")).toHaveText("Ocupado con OCL-001 (8:00 AM – 4:00 PM)");
      await expect(ocupado.getByRole("button", { name: /^Asignar IG-001/ })).toHaveAttribute("aria-disabled", "true");

      if (DIRECTORIO) {
        await page.screenshot({ path: join(DIRECTORIO, `planificar-paso2-${tamano.width}.png`) });
      }

      // «Asignar» con el conductor libre: sale de la lista y baja el contador.
      const contador = page.locator("[data-dato='sin-conductor']");
      await expect(contador).toHaveText("6Sin conductor");
      const libre = page.getByTestId("fila-conductor-11");
      await expect(libre.getByText("Libre", { exact: true })).toBeVisible();
      const asignar = libre.getByRole("button", { name: /^Asignar IG-001/ });
      await expect(asignar).not.toHaveAttribute("aria-disabled", "true");
      await asignar.click();

      await expect(page.getByTestId("por-asignar-1")).toHaveCount(0);
      await expect(contador).toHaveText("5Sin conductor");
      await expect(page.getByRole("button", { name: "Continuar con 5 sin cubrir →" })).toBeVisible();
      await expect(libre.getByRole("button", { name: /IG-001/ })).toBeVisible();
      // Queda elegido el siguiente pendiente.
      await expect(page.locator("[data-lista-por-asignar] [aria-pressed='true']")).toHaveCount(1);
    });

    test("vista tabla: títulos y filtros a la vista, sin scroll interno", async ({ page }) => {
      const jornada = new Jornada();
      await simularApi(page, jornada);
      await page.goto(`/home/cuadro/transporte?fecha=${FECHA}&vista=tabla`);

      const tabla = page.getByRole("table", { name: "Operativos del día" });
      await expect(tabla).toBeVisible();
      if (DIRECTORIO) {
        await page.screenshot({ path: join(DIRECTORIO, `planificar-paso2-tabla-${tamano.width}.png`), fullPage: true });
      }
      for (const titulo of ["Operativo", "Horario", "Punto · zona", "Transporte", "Conductor", "Vehículo", "Acción"]) {
        await expect(tabla.getByRole("columnheader", { name: titulo, exact: true })).toBeVisible();
      }
      await expect(tabla.getByRole("combobox", { name: "Filtrar Conductor" })).toBeVisible();
      await expect(page.locator(".ds-paginacion")).toContainText("Mostrando");

      // Sin scroll interno: la columna mide lo que su contenido y la tabla crece con la página.
      const columna = page.locator("[data-columna-conductores]");
      const { alto, contenido } = await columna.evaluate((nodo) => ({
        alto: nodo.clientHeight,
        contenido: nodo.scrollHeight,
      }));
      expect(contenido - alto, "la columna no debe desplazarse por dentro").toBeLessThanOrEqual(1);

      // Aprobada por el usuario el 2026-11-30 (`Prototipo_Planificar_Ajustes_v2.html`).
      await expect(page).toHaveScreenshot(`planificar-paso2-tabla-${tamano.width}.png`);
    });
  });
}

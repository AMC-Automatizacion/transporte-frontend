/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: campana.spec.tsx
 * Responsabilidad: Fijar las decisiones del panel de la campana y sus utilidades.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * PANEL COMPACTO (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md` §4,
 * `docs/Prototipo_Notificaciones_Compacto.html`): «Requiere su atención» es la única sección con
 * tarjeta completa y etiqueta; «Hoy» son filas de una línea con «×N» y hora corta; «Anteriores» es un
 * acordeón cerrado que se abre sin cerrar el panel; «+N más en «Ver todas»»; el vacío «Está al día ·
 * No tiene notificaciones sin leer»; el clic entrega ESE aviso. La fecha va fija: `ahora` se pasa a
 * la lista y a las funciones puras. El tamaño del panel (400 px, alto máximo) es CSS y se comprueba
 * mirando: jsdom no lo calcula.
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import NotificationsPopover from "../ui/NotificationsPopover.tsx";
import type { AvisoCampana, PanelCampana } from "../../interfaces/Aprobacion.ts";
import {
  CHIP_ESTADO_AVISO,
  contextoDeFila,
  descontarLeidos,
  estadoDelAviso,
  etiquetaDeAtencion,
  lunesDeLaSemana,
  resumenAnteriores,
  rutaDelAviso,
  tiempoCorto,
  tiempoRelativo,
  tituloDeSemana,
} from "../../utils/campana.util.ts";

/** 20/11/2026 12:00 en Quito. */
const AHORA = new Date("2026-11-20T17:00:00.000Z");

const JORNADA_20 = "/cuadro/jornada?fecha=2026-11-20&departamento=DMIP_OPERATIVOS&historial=1";

/** Un aviso con los campos en su valor de «sin leer», de la jornada 20/11 de Operativos. */
const aviso = (datos: Partial<AvisoCampana> & Pick<AvisoCampana, "id" | "texto" | "creadaEn">): AvisoCampana => ({
  enlace: JORNADA_20,
  leida: false,
  leidaEn: null,
  motivoCierre: null,
  tipo: null,
  detalle: null,
  requiereAccion: false,
  fechaJornada: "2026-11-20",
  departamento: "DMIP_OPERATIVOS",
  departamentoCorto: "Operativos",
  eventos: 1,
  anteriores: [],
  ...datos,
});

const leida = { leida: true, leidaEn: "2026-11-20T16:50:00.000Z", motivoCierre: "LEIDA" } as const;

const DEVUELTA = aviso({
  id: 1,
  texto: "Navarrete devolvió la jornada",
  detalle: "DMIP · Unidad de Operativos · jornada 20/11 · «Favor revisar»",
  tipo: "DEVUELTO",
  requiereAccion: true,
  creadaEn: "2026-11-20T16:59:00.000Z",
});

const APROBADA_HOY = aviso({
  id: 2,
  texto: "Salazar aprobó su parte",
  detalle: "DMIT · Instrucción · jornada 20/11",
  tipo: "APROBADO",
  fechaJornada: "2026-11-20",
  departamento: "DMIT_INSTRUCTOR",
  departamentoCorto: "Instrucción",
  creadaEn: "2026-11-20T16:20:00.000Z",
});

const RETIRO_HOY = aviso({
  id: 3,
  texto: "Operativos retiró el envío",
  detalle: "DMIP · Unidad de Operativos · jornada 20/11",
  tipo: "RETIRO",
  eventos: 3,
  creadaEn: "2026-11-20T14:00:00.000Z",
  motivoCierre: "RESUELTA",
  leida: true,
  leidaEn: "2026-11-20T14:00:00.000Z",
});

const ANTERIOR = aviso({
  id: 4,
  texto: "Navarrete aprobó la jornada",
  tipo: "APROBADO",
  fechaJornada: "2026-11-19",
  eventos: 4,
  enlace: "/cuadro/jornada?fecha=2026-11-19&departamento=DMIP_OPERATIVOS&historial=1",
  creadaEn: "2026-11-19T15:00:00.000Z",
  ...leida,
});

const panel = (datos: Partial<PanelCampana> = {}): PanelCampana => ({
  atencion: [DEVUELTA],
  hoy: [APROBADA_HOY, RETIRO_HOY],
  anteriores: { total: 1, sinLeer: 0, items: [ANTERIOR] },
  masEnVerTodas: 0,
  sinLeer: 2,
  ...datos,
});

const VACIO: PanelCampana = {
  atencion: [],
  hoy: [],
  anteriores: { total: 0, sinLeer: 0, items: [] },
  masEnVerTodas: 0,
  sinLeer: 0,
};

const montar = (datos: PanelCampana, reportesListos: number | null = null) => {
  const onIr = vi.fn();
  const onMarcarLeidos = vi.fn();
  const onIrReportes = vi.fn();
  const onVerTodas = vi.fn();
  // El `onClick` del menú real (`SubMenuDropdown`) cierra el panel con cualquier clic que le llegue.
  const alCerrarMenu = vi.fn();
  const { container } = render(
    <ul onClick={alCerrarMenu}>
      <NotificationsPopover
        panel={datos}
        onIr={onIr}
        onMarcarLeidos={onMarcarLeidos}
        onVerTodas={onVerTodas}
        reportesListos={reportesListos}
        onIrReportes={onIrReportes}
        ahora={AHORA}
      />
    </ul>,
  );
  return { onIr, onMarcarLeidos, onIrReportes, onVerTodas, alCerrarMenu, container };
};

const seccion = (container: HTMLElement, id: string): HTMLElement =>
  container.querySelector(`[data-seccion-campana="${id}"]`)?.closest("li") as HTMLElement;

describe("NotificationsPopover · panel compacto (2026-11-23)", () => {
  it("encabezado en una fila y pestañas «Todas» / «Sin leer (N)» con el `sinLeer` del servidor", () => {
    const { container } = montar(panel({ sinLeer: 7 }));
    const encabezado = container.querySelector("[data-encabezado-campana]") as HTMLElement;
    expect(within(encabezado).getByRole("heading", { name: "Notificaciones" })).toBeInTheDocument();
    expect(within(encabezado).getByRole("button", { name: "Marcar todas como leídas" })).not.toHaveAttribute(
      "aria-disabled",
    );
    expect(screen.getByRole("button", { name: "Sin leer (7)" })).toHaveClass("h-6.5", "rounded-badge");
  });

  it("sin nada sin leer, «Marcar todas» sigue a la vista, apagado y con su motivo", () => {
    const { onMarcarLeidos, alCerrarMenu } = montar(panel({ sinLeer: 0 }));
    const marcar = screen.getByRole("button", { name: "Marcar todas como leídas" });
    expect(marcar).toHaveAttribute("aria-disabled", "true");
    expect(marcar).toHaveAttribute("title", "No tiene notificaciones sin leer");
    fireEvent.click(marcar);
    expect(onMarcarLeidos).not.toHaveBeenCalled();
    expect(alCerrarMenu).not.toHaveBeenCalled();
  });

  it("«Requiere su atención» es la única tarjeta completa: detalle con motivo, tiempo, etiqueta y punto", () => {
    const { container } = montar(panel());
    const atencion = seccion(container, "atencion");
    expect(within(atencion).getByText("Requiere su atención")).toBeInTheDocument();
    expect(within(atencion).getByText("(1)")).toBeInTheDocument();
    const tarjeta = atencion.querySelector("[data-tarjeta-atencion]") as HTMLElement;
    expect(tarjeta).toHaveTextContent(
      "DMIP · Unidad de Operativos · jornada 20/11 · «Favor revisar» · hace 1 min",
    );
    expect(within(tarjeta).getByText("Corregir y reenviar")).toBeInTheDocument();
    expect(tarjeta.querySelector("[data-sin-leer]")).not.toBeNull();
    expect(tarjeta.querySelector("[data-tipo-aviso]")).toHaveAttribute("data-tamano", "md");
    // Las demás secciones no llevan tarjeta.
    expect(container.querySelectorAll("[data-tarjeta-atencion]")).toHaveLength(1);
  });

  it("«Hoy» en filas de una línea: icono de 22 px, «dd/mm · depto», ×N y hora corta; el texto entero en el title", () => {
    const { container } = montar(panel());
    const hoy = seccion(container, "hoy");
    expect(within(hoy).getByText("(2)")).toBeInTheDocument();
    const filas = hoy.querySelectorAll("[data-fila-compacta]");
    expect(filas).toHaveLength(2);
    const [aprobada, retiro] = Array.from(filas) as HTMLElement[];
    expect(aprobada).toHaveTextContent("Salazar aprobó su parte · 20/11 · Instrucción");
    expect(aprobada).toHaveTextContent("40 min");
    expect(aprobada.querySelector("[data-eventos]")).toBeNull();
    expect(aprobada.querySelector("[data-tipo-aviso]")).toHaveAttribute("data-tamano", "sm");
    expect(within(retiro).getByText("×3")).toBeInTheDocument();
    expect(retiro).toHaveTextContent("3 h");
    expect(within(retiro).getByRole("button")).toHaveAttribute(
      "title",
      "Operativos retiró el envío · DMIP · Unidad de Operativos · jornada 20/11",
    );
    // Sin leer: fondo suave y punto; leída: sin fondo ni punto.
    expect(within(aprobada).getByRole("button")).toHaveClass("bg-primary/5");
    expect(aprobada.querySelector("[data-sin-leer]")).not.toBeNull();
    expect(within(retiro).getByRole("button")).not.toHaveClass("bg-primary/5");
    expect(retiro.querySelector("[data-sin-leer]")).toBeNull();
  });

  it("«Anteriores» es un acordeón cerrado; abrirlo muestra las filas sin cerrar el panel", () => {
    const { container, alCerrarMenu, onIr } = montar(panel());
    const acordeon = container.querySelector("[data-acordeon-anteriores]") as HTMLElement;
    expect(acordeon).toHaveAttribute("aria-expanded", "false");
    expect(acordeon).toHaveTextContent("Anteriores · 1 · todas resueltas o leídas");
    expect(acordeon.querySelectorAll("[data-tipo-aviso]")).toHaveLength(1);
    expect(screen.queryByText("Navarrete aprobó la jornada")).not.toBeInTheDocument();

    fireEvent.click(acordeon);
    expect(acordeon).toHaveAttribute("aria-expanded", "true");
    expect(alCerrarMenu).not.toHaveBeenCalled();
    expect(onIr).not.toHaveBeenCalled();
    const fila = screen.getByText("Navarrete aprobó la jornada").closest("[data-fila-compacta]") as HTMLElement;
    expect(fila).toHaveTextContent("19/11 · Operativos");
    expect(within(fila).getByText("×4")).toBeInTheDocument();
  });

  it("con avisos fuera del límite, «+N más en «Ver todas»» abre el cajón", () => {
    const { onVerTodas } = montar(panel({ masEnVerTodas: 10 }));
    fireEvent.click(screen.getByRole("button", { name: "+10 más en «Ver todas»" }));
    expect(onVerTodas).toHaveBeenCalledTimes(1);
  });

  it("la pestaña «Sin leer» deja solo lo no leído, sin cerrar el panel", () => {
    const { alCerrarMenu, container } = montar(panel());
    fireEvent.click(screen.getByRole("button", { name: "Sin leer (2)" }));
    expect(alCerrarMenu).not.toHaveBeenCalled();
    expect(screen.queryByText("Operativos retiró el envío")).not.toBeInTheDocument();
    expect(screen.getByText("Salazar aprobó su parte")).toBeInTheDocument();
    expect(container.querySelector("[data-acordeon-anteriores]")).toBeNull();
  });

  it("vacío: «Está al día · No tiene notificaciones sin leer»", () => {
    const { container } = montar(VACIO);
    const vacio = container.querySelector("[data-campana-vacia]") as HTMLElement;
    expect(vacio).toHaveTextContent("Está al día");
    expect(vacio).toHaveTextContent("No tiene notificaciones sin leer");
  });

  it("el clic en una tarjeta o una fila entrega ESE aviso; «Marcar todas» las marca", () => {
    const { onIr, onMarcarLeidos } = montar(panel());
    fireEvent.click(screen.getByText("Navarrete devolvió la jornada"));
    expect(onIr).toHaveBeenLastCalledWith(DEVUELTA);
    fireEvent.click(screen.getByText("Salazar aprobó su parte"));
    expect(onIr).toHaveBeenLastCalledWith(APROBADA_HOY);
    fireEvent.click(screen.getByRole("button", { name: "Marcar todas como leídas" }));
    expect(onMarcarLeidos).toHaveBeenCalledTimes(1);
  });

  it("los reportes listos son la primera fila de «Hoy», solo si hay alguno sin ver", () => {
    const { onIrReportes, container } = montar(panel(), 2);
    const hoy = seccion(container, "hoy");
    expect(within(hoy).getByText("(3)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reportes listos: 2 sin ver/ }));
    expect(onIrReportes).toHaveBeenCalledTimes(1);
  });

  it("sin reportes nuevos no hay fila de descargas vacía", () => {
    const { container } = montar(VACIO, 0);
    expect(container.querySelector("[data-aviso-reportes]")).toBeNull();
    expect(screen.queryByText(/Centro de descargas/)).not.toBeInTheDocument();
  });

  it("pie: «Últimos 7 días» y «Ver todas →» abre el cajón", () => {
    const { onVerTodas, container } = montar(panel());
    expect(container.querySelector("[data-pie-campana]")).toHaveTextContent("Últimos 7 días");
    fireEvent.click(screen.getByRole("button", { name: "Ver todas →" }));
    expect(onVerTodas).toHaveBeenCalledTimes(1);
  });
});

describe("campana.util", () => {
  it("tiempo relativo y corto: ahora, min, h, ayer y días", () => {
    const hace = (minutos: number) => new Date(AHORA.getTime() - minutos * 60_000).toISOString();
    expect(tiempoRelativo(hace(0), AHORA)).toBe("ahora");
    expect(tiempoRelativo(hace(5), AHORA)).toBe("hace 5 min");
    expect(tiempoRelativo(hace(180), AHORA)).toBe("hace 3 h");
    expect(tiempoRelativo(hace(1500), AHORA)).toBe("ayer");
    expect(tiempoRelativo(hace(4 * 1440), AHORA)).toBe("hace 4 días");
    expect(tiempoCorto(hace(40), AHORA)).toBe("40 min");
    expect(tiempoCorto(hace(180), AHORA)).toBe("3 h");
    expect(tiempoCorto(hace(1500), AHORA)).toBe("ayer");
    expect(tiempoCorto(hace(4 * 1440), AHORA)).toBe("4 d");
  });

  it("la fila dice la jornada corta y el departamento, sin vacíos", () => {
    expect(contextoDeFila(APROBADA_HOY)).toBe("20/11 · Instrucción");
    expect(contextoDeFila({ fechaJornada: "2026-11-19", departamentoCorto: null })).toBe("19/11");
    expect(contextoDeFila({ fechaJornada: null, departamentoCorto: null })).toBe("");
  });

  it("el aviso lleva a la jornada de su fecha con el Historial abierto", () => {
    expect(rutaDelAviso(DEVUELTA)).toBe(`/home${JORNADA_20}`);
    expect(rutaDelAviso({ enlace: null })).toBeNull();
  });

  it("etiqueta de «Requiere su atención»: corregir lo devuelto o reabierto; revisar el resto", () => {
    expect(etiquetaDeAtencion({ tipo: "DEVUELTO" })).toBe("Corregir y reenviar");
    expect(etiquetaDeAtencion({ tipo: "REABIERTO" })).toBe("Corregir y reenviar");
    expect(etiquetaDeAtencion({ tipo: "ENVIO" })).toBe("Pendiente de revisión");
    expect(etiquetaDeAtencion({ tipo: "CAMBIO" })).toBe("Pendiente de revisión");
  });

  it("resumen de «Anteriores»", () => {
    expect(resumenAnteriores(0)).toBe("todas resueltas o leídas");
    expect(resumenAnteriores(2)).toBe("2 sin leer");
  });

  it("título de la semana, con el mes una vez o los dos si cambia", () => {
    expect(tituloDeSemana({ numero: 47, desde: "2026-11-16", hasta: "2026-11-22" })).toBe(
      "Semana 47 · 16–22 nov",
    );
    expect(tituloDeSemana({ numero: 53, desde: "2026-12-28", hasta: "2027-01-03" })).toBe(
      "Semana 53 · 28 dic – 3 ene",
    );
  });

  it("el lunes de la semana se cuenta en hora de Quito", () => {
    // Lunes 23/11 a las 03:00 UTC sigue siendo domingo 22/11 en Quito.
    expect(lunesDeLaSemana(new Date("2026-11-23T03:00:00.000Z"))).toBe("2026-11-16");
    expect(lunesDeLaSemana(new Date("2026-11-23T15:00:00.000Z"))).toBe("2026-11-23");
  });

  it("estado del aviso: lo no leído manda; después el motivo del cierre", () => {
    expect(estadoDelAviso(DEVUELTA)).toBe("SIN_LEER");
    expect(estadoDelAviso(ANTERIOR)).toBe("LEIDA");
    expect(estadoDelAviso(RETIRO_HOY)).toBe("RESUELTA");
    expect(estadoDelAviso({ leida: true, motivoCierre: "OBSOLETA" })).toBe("OBSOLETA");
    expect(CHIP_ESTADO_AVISO.SIN_LEER.texto).toBe("Sin leer");
  });

  it("descontarLeidos: con id, la tarjeta leída sale de «atención» a «Hoy» y `sinLeer` baja en uno", () => {
    const despues = descontarLeidos(panel(), DEVUELTA.id, AHORA);
    expect(despues.atencion).toHaveLength(0);
    expect(despues.hoy[0]).toMatchObject({ id: DEVUELTA.id, leida: true, motivoCierre: "LEIDA" });
    expect(despues.sinLeer).toBe(1);
    // Uno ya leído no descuenta.
    expect(descontarLeidos(panel({ sinLeer: 0 }), RETIRO_HOY.id, AHORA).sinLeer).toBe(0);
  });

  it("descontarLeidos: sin id marca todos y deja `sinLeer` en 0", () => {
    const despues = descontarLeidos(panel(), undefined, AHORA);
    expect(despues.sinLeer).toBe(0);
    expect([...despues.atencion, ...despues.hoy].every((a) => a.leida)).toBe(true);
  });
});

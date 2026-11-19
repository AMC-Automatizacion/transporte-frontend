/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: campana.spec.tsx
 * Responsabilidad: Fijar que la campana pinta los avisos, marca los no leídos y lleva a su pantalla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Desde el 2026-11-19 (entrega unificada): pestañas «Todas» / «Sin leer (N)», grupos «Hoy», «Ayer» y
 * «Anteriores», icono por tipo, tiempo relativo, el clic entrega ESE aviso y los reportes listos
 * solo si hay alguno sin ver. La fecha va fija: `ahora` se pasa a la lista y a las funciones puras.
 *
 * CICLO DE VIDA (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md`):
 * «Sin leer (N)» con el `sinLeer` del servidor, «N anteriores de esta jornada» desplegable sin marcar
 * leído ni navegar, el chip «Resuelta», el pie «Últimos 7 días · N más antiguas» con «Ver todas →»,
 * los vacíos nuevos y las utilidades del ciclo (`descontarLeidos`, `estadoDelAviso`…).
 *
 * PROTOTIPO «NOTIFICACIONES · OPERATIVOS» (2026-11-19, plan
 * `transporte-backend/docs/PLAN-notificaciones-prototipo-operativos.md` §3): encabezado en una fila
 * con «Marcar todas» apagado (no oculto) sin sin leer, pestañas como pastillas en una fila, las
 * etiquetas «Pendiente de su revisión» / «Resuelta» / «Sin acción pendiente» (`etiquetaDelAviso`),
 * el peso del título y el punto según leída, el vacío «Está al día» en las dos pestañas y el pie sin
 * las más antiguas.
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ListaCampana from "./ListaCampana.tsx";
import type { AvisoCampana } from "../../interfaces/Aprobacion.ts";
import {
  avisosPorDia,
  CHIP_ESTADO_AVISO,
  descontarLeidos,
  diaDelAviso,
  estadoDelAviso,
  etiquetaDelAviso,
  fueraDelPanel,
  rutaDelAviso,
  textoAnteriores,
  tiempoRelativo,
} from "../../utils/campana.util.ts";

/** 20/11/2026 12:00 en Quito. */
const AHORA = new Date("2026-11-20T17:00:00.000Z");

const JORNADA_20 =
  "/cuadro/jornada?fecha=2026-11-20&departamento=DMIP_OPERATIVOS&historial=1";

/** Un aviso con los campos del ciclo de vida en su valor de «sin leer». */
const aviso = (datos: Partial<AvisoCampana> & Pick<AvisoCampana, "id" | "texto" | "creadaEn">): AvisoCampana => ({
  enlace: JORNADA_20,
  leida: false,
  leidaEn: null,
  motivoCierre: null,
  anteriores: [],
  ...datos,
});

const leida = { leida: true, leidaEn: "2026-11-20T16:50:00.000Z", motivoCierre: "LEIDA" } as const;

const AVISOS: AvisoCampana[] = [
  aviso({
    id: 1,
    texto: "Operativos reenvió la jornada",
    detalle: "DMIP · Unidad de Operativos · jornada 20/11",
    tipo: "ENVIO",
    creadaEn: "2026-11-20T16:46:00.000Z",
    anteriores: [
      { id: 11, texto: "Navarrete devolvió la jornada", tipo: "DEVUELTO", creadaEn: "2026-11-20T15:00:00.000Z" },
      { id: 10, texto: "Operativos envió la jornada", tipo: "ENVIO", creadaEn: "2026-11-20T13:00:00.000Z" },
    ],
  }),
  aviso({
    id: 2,
    texto: "Navarrete reabrió la jornada",
    detalle: "DMIP · Unidad de Operativos · jornada 20/11 · «ok»",
    tipo: "REABIERTO",
    creadaEn: "2026-11-20T14:00:00.000Z",
    leida: true,
    leidaEn: "2026-11-20T16:46:00.000Z",
    motivoCierre: "RESUELTA",
  }),
  aviso({
    id: 3,
    texto: "Navarrete aprobó la jornada",
    detalle: "DMIP · Unidad de Operativos · jornada 19/11",
    tipo: "APROBADO",
    enlace: "/cuadro/jornada?fecha=2026-11-19&departamento=DMIP_OPERATIVOS&historial=1",
    creadaEn: "2026-11-19T15:00:00.000Z",
    anteriores: [
      { id: 9, texto: "Operativos envió la jornada", tipo: "ENVIO", creadaEn: "2026-11-19T13:00:00.000Z" },
    ],
    ...leida,
  }),
  aviso({
    id: 4,
    texto: "Pablo Osorio aprobó la jornada 12/11/2026",
    tipo: null,
    enlace: null,
    creadaEn: "2026-11-14T20:00:00.000Z",
    ...leida,
  }),
];

type Opciones = { sinLeer?: number; reportesListos?: number | null };

const montar = (avisos: AvisoCampana[], opciones: Opciones = {}) => {
  const onIr = vi.fn();
  const onMarcarLeidos = vi.fn();
  const onIrReportes = vi.fn();
  const onVerTodas = vi.fn();
  // El `onClick` del menú real (`SubMenuDropdown`) cierra el panel con cualquier clic que le llegue.
  const alCerrarMenu = vi.fn();
  const { container } = render(
    <ul onClick={alCerrarMenu}>
      <ListaCampana
        avisos={avisos}
        sinLeer={opciones.sinLeer ?? avisos.filter((a) => !a.leida).length}
        onIr={onIr}
        onMarcarLeidos={onMarcarLeidos}
        onVerTodas={onVerTodas}
        reportesListos={opciones.reportesListos ?? null}
        onIrReportes={onIrReportes}
        ahora={AHORA}
      />
    </ul>,
  );
  return { onIr, onMarcarLeidos, onIrReportes, onVerTodas, alCerrarMenu, container };
};

describe("ListaCampana", () => {
  it("encabezado, pestañas y grupos HOY / AYER / ANTERIORES", () => {
    const { container } = montar(AVISOS);

    expect(screen.getByRole("heading", { name: "Notificaciones" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Sin leer (1)" })).toBeInTheDocument();
    expect(
      [...container.querySelectorAll("[data-dia-campana]")].map((g) => g.textContent),
    ).toEqual(["Hoy", "Ayer", "Anteriores"]);
  });

  it("encabezado en UNA fila: el título a la izquierda y «Marcar todas» a la derecha", () => {
    const { container } = montar(AVISOS);
    const encabezado = container.querySelector("[data-encabezado-campana]");
    expect(encabezado).toHaveClass("flex", "items-center");
    const titulo = screen.getByRole("heading", { name: "Notificaciones" });
    expect(titulo).toHaveClass("flex-1", "font-bold");
    const enlace = screen.getByRole("button", { name: "Marcar todas como leídas" });
    expect(encabezado).toContainElement(titulo);
    expect(encabezado).toContainElement(enlace);
    // Enlace de texto sin subrayado: ni `btn-link` ni `underline`.
    expect(enlace.className).not.toMatch(/btn|underline/);
    expect(enlace).not.toHaveAttribute("aria-disabled");
  });

  it("pestañas como pastillas de 26 px en una fila, la activa en azul institucional", () => {
    const { container } = montar(AVISOS);
    expect(container.querySelector("[data-pestanas-campana]")).toHaveClass("flex", "items-center", "gap-1.5");
    const todas = screen.getByRole("button", { name: "Todas" });
    const sinLeer = screen.getByRole("button", { name: "Sin leer (1)" });
    for (const pestana of [todas, sinLeer]) expect(pestana).toHaveClass("h-6.5", "rounded-badge", "border");
    expect(todas).toHaveClass("bg-secondary", "text-secondary-content");
    expect(sinLeer).toHaveClass("bg-base-100", "border-neutro-borde");
    expect(sinLeer).not.toHaveClass("w-full");
  });

  it("título en negrita, detalle, tiempo relativo e icono por tipo", () => {
    const { container } = montar(AVISOS);

    expect(screen.getByText("DMIP · Unidad de Operativos · jornada 20/11 · hace 14 min")).toBeInTheDocument();
    expect(screen.getByText("DMIP · Unidad de Operativos · jornada 20/11 · «ok» · hace 3 h")).toBeInTheDocument();
    expect(screen.getByText("DMIP · Unidad de Operativos · jornada 19/11 · ayer")).toBeInTheDocument();
    expect(screen.getByText("hace 5 días")).toBeInTheDocument();

    const tipos = [...container.querySelectorAll("[data-aviso] > button [data-tipo-aviso]")].map((c) => [
      c.getAttribute("data-tipo-aviso"),
      c.textContent,
    ]);
    expect(tipos).toEqual([
      ["envio", "➤"],
      ["reabierto", "↺"],
      ["aprobado", "✓"],
      ["otro", "•"],
    ]);
  });

  it("punto azul, fondo suave, negrita y «(sin leer)» solo en lo no leído; leída en 600", () => {
    const { container } = montar(AVISOS);
    const fila = (id: number) => container.querySelector(`[data-aviso="${id}"]`);
    const titulo = (id: number) => fila(id)?.querySelector("[data-titulo-aviso]");
    expect(titulo(1)).toHaveClass("font-bold");
    expect(titulo(2)).toHaveClass("font-semibold");
    expect(titulo(2)).not.toHaveClass("font-bold");
    expect(fila(1)).toHaveClass("bg-primary/5");
    expect(fila(3)).not.toHaveClass("bg-primary/5");

    const puntos = container.querySelectorAll("[data-sin-leer]");
    expect(puntos).toHaveLength(1);
    expect(puntos[0].closest("[data-aviso]")).toHaveAttribute("data-aviso", "1");
    expect(screen.getByRole("button", { name: /reenvió la jornada.*sin leer/ })).toBeInTheDocument();
  });

  it("«Sin leer (N)» y «Marcar todas» siguen el `sinLeer` del servidor, no el conteo local", () => {
    montar(AVISOS, { sinLeer: 4 });
    expect(screen.getByRole("button", { name: "Sin leer (4)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Marcar todas como leídas" })).toBeInTheDocument();
  });

  it("con `sinLeer` en 0, «Marcar todas como leídas» sigue a la vista pero apagado y con su motivo", () => {
    const { onMarcarLeidos, alCerrarMenu } = montar(AVISOS, { sinLeer: 0 });
    expect(screen.getByRole("button", { name: "Sin leer (0)" })).toBeInTheDocument();
    const enlace = screen.getByRole("button", { name: "Marcar todas como leídas" });
    expect(enlace).toHaveAttribute("aria-disabled", "true");
    expect(enlace).toHaveAttribute("title", "No tiene notificaciones sin leer");
    fireEvent.click(enlace);
    expect(onMarcarLeidos).not.toHaveBeenCalled();
    expect(alCerrarMenu).not.toHaveBeenCalled();
  });

  it("la pestaña «Sin leer» deja solo lo no leído y no cierra el panel", () => {
    const { alCerrarMenu } = montar(AVISOS);
    fireEvent.click(screen.getByRole("button", { name: "Sin leer (1)" }));
    expect(alCerrarMenu).not.toHaveBeenCalled();
    expect(screen.queryByText(/aprobó la jornada/)).toBeNull();
    expect(screen.getByText(/reenvió la jornada/)).toBeInTheDocument();
  });

  it("vacío en «Todas»: «Está al día» y «No tiene jornadas pendientes de revisar.»", () => {
    montar([]);
    expect(screen.getByText("Está al día")).toBeInTheDocument();
    expect(screen.getByText("No tiene jornadas pendientes de revisar.")).toBeInTheDocument();
    expect(screen.queryByText("No tiene notificaciones")).toBeNull();
  });

  it("vacío en «Sin leer»: el mismo «Está al día»", () => {
    montar(AVISOS.map((a) => ({ ...a, ...leida })), { sinLeer: 0 });
    fireEvent.click(screen.getByRole("button", { name: "Sin leer (0)" }));
    expect(screen.getByText("Está al día")).toBeInTheDocument();
    expect(screen.getByText("No tiene jornadas pendientes de revisar.")).toBeInTheDocument();
  });

  it("el clic entrega ESE aviso; «Marcar todas como leídas» las marca", () => {
    const { onIr, onMarcarLeidos } = montar(AVISOS);

    fireEvent.click(screen.getByRole("button", { name: /reabrió la jornada/ }));
    expect(onIr).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }));

    fireEvent.click(screen.getByRole("button", { name: "Marcar todas como leídas" }));
    expect(onMarcarLeidos).toHaveBeenCalled();
  });

  it("«N anteriores de esta jornada» se despliega sin marcar leído, sin navegar y sin cerrar el panel", () => {
    const { onIr, alCerrarMenu, container } = montar(AVISOS);

    const boton = screen.getByRole("button", { name: "▸ 2 anteriores de esta jornada" });
    expect(boton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(/Navarrete devolvió la jornada/)).toBeNull();

    fireEvent.click(boton);
    expect(onIr).not.toHaveBeenCalled();
    expect(alCerrarMenu).not.toHaveBeenCalled();

    const desplegado = screen.getByRole("button", { name: "▾ 2 anteriores de esta jornada" });
    expect(desplegado).toHaveAttribute("aria-expanded", "true");
    const lista = screen.getByRole("list", { name: "Anteriores de esta jornada" });
    expect(within(lista).getByText("Navarrete devolvió la jornada · hace 2 h")).toBeInTheDocument();
    expect(within(lista).getByText("Operativos envió la jornada · hace 4 h")).toBeInTheDocument();
    expect(
      [...lista.querySelectorAll("[data-tipo-aviso]")].map((c) => c.getAttribute("data-tipo-aviso")),
    ).toEqual(["devuelto", "envio"]);
    // No está anidado dentro del botón del aviso.
    expect(container.querySelectorAll("button button")).toHaveLength(0);

    fireEvent.click(desplegado);
    expect(screen.queryByRole("list", { name: "Anteriores de esta jornada" })).toBeNull();
  });

  it("con un solo anterior lo dice en singular", () => {
    montar(AVISOS);
    expect(screen.getByRole("button", { name: "▸ 1 anterior de esta jornada" })).toBeInTheDocument();
  });

  it("etiquetas en línea: «Pendiente de su revisión», «Resuelta» y «Sin acción pendiente»", () => {
    const retiro = aviso({
      id: 5,
      texto: "Operativos retiró el envío",
      tipo: "RETIRO",
      creadaEn: "2026-11-20T16:00:00.000Z",
      ...leida,
    });
    const { container } = montar([...AVISOS, retiro]);
    const etiqueta = (id: number) => container.querySelector(`[data-aviso="${id}"] [data-etiqueta-aviso]`);

    expect(etiqueta(1)).toHaveTextContent("Pendiente de su revisión");
    expect(etiqueta(1)).toHaveAttribute("data-etiqueta-aviso", "info");
    expect(etiqueta(2)).toHaveTextContent("Resuelta");
    expect(etiqueta(2)).toHaveAttribute("data-etiqueta-aviso", "exito");
    expect(etiqueta(5)).toHaveTextContent("Sin acción pendiente");
    expect(etiqueta(5)).toHaveAttribute("data-etiqueta-aviso", "neutro");
    expect(etiqueta(3)).toBeNull();
    expect(etiqueta(4)).toBeNull();
    // En línea, no a todo el ancho; el chip anterior se retiró.
    expect(etiqueta(1)).toHaveClass("inline-block", "rounded-badge", "border");
    expect(screen.queryByText("Resuelta · ya no pide acción")).toBeNull();
  });

  it("pie: «Últimos 7 días» sin las más antiguas y «Ver todas →» abre el cajón", () => {
    const { onVerTodas, container } = montar(AVISOS);
    expect(container.querySelector("[data-pie-campana]")).toHaveTextContent("Últimos 7 díasVer todas →");
    expect(screen.queryByText(/más antigua/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Ver todas →" }));
    expect(onVerTodas).toHaveBeenCalled();
  });

  it("los reportes listos son un aviso ⬇ solo si hay alguno sin ver", () => {
    const { onIrReportes, container } = montar([], { reportesListos: 2 });
    fireEvent.click(screen.getByRole("button", { name: /Reportes listos: 2 sin ver/ }));
    expect(onIrReportes).toHaveBeenCalled();
    expect(container.querySelector("[data-tipo-aviso='reporte']")).toHaveTextContent("⬇");
  });

  it("sin reportes nuevos no hay línea de descargas", () => {
    montar([], { reportesListos: 0 });
    expect(screen.queryByText(/Centro de descargas/)).toBeNull();
    expect(screen.getByText("Está al día")).toBeInTheDocument();
  });
});

describe("campana.util", () => {
  it("tiempo relativo: ahora, min, h, ayer y días", () => {
    const hace = (minutos: number) => new Date(AHORA.getTime() - minutos * 60_000).toISOString();
    expect(tiempoRelativo(hace(0), AHORA)).toBe("ahora");
    expect(tiempoRelativo(hace(5), AHORA)).toBe("hace 5 min");
    expect(tiempoRelativo(hace(180), AHORA)).toBe("hace 3 h");
    expect(tiempoRelativo(hace(1500), AHORA)).toBe("ayer");
    expect(tiempoRelativo(hace(4400), AHORA)).toBe("hace 3 días");
  });

  it("el día se cuenta en hora de Quito", () => {
    // 21/11 01:00 UTC = 20/11 20:00 en Quito: todavía «Hoy».
    expect(diaDelAviso("2026-11-21T01:00:00.000Z", new Date("2026-11-21T02:00:00.000Z"))).toBe("Hoy");
    expect(diaDelAviso("2026-11-20T04:00:00.000Z", AHORA)).toBe("Ayer");
  });

  it("agrupa por día sin grupos vacíos", () => {
    expect(avisosPorDia(AVISOS.slice(0, 2), AHORA).map((g) => g.dia)).toEqual(["Hoy"]);
  });

  it("el aviso lleva a la jornada de su fecha con el Historial abierto", () => {
    expect(rutaDelAviso(AVISOS[0])).toBe(`/home${JORNADA_20}`);
    expect(rutaDelAviso({ ...AVISOS[0], enlace: null })).toBeNull();
  });

  it("texto de los anteriores, con su plural", () => {
    expect(textoAnteriores(1, false)).toBe("▸ 1 anterior de esta jornada");
    expect(textoAnteriores(3, true)).toBe("▾ 3 anteriores de esta jornada");
  });

  it("etiqueta del aviso: retiro, después resuelta, después envío sin leer; el resto, ninguna", () => {
    const base = { leida: false, motivoCierre: null } as const;
    expect(etiquetaDelAviso({ ...base, tipo: "RETIRO" })).toEqual({
      texto: "Sin acción pendiente",
      familia: "neutro",
    });
    // El retiro manda aunque el servidor lo haya cerrado como resuelto.
    expect(etiquetaDelAviso({ tipo: "RETIRO", leida: true, motivoCierre: "RESUELTA" })?.texto).toBe(
      "Sin acción pendiente",
    );
    expect(etiquetaDelAviso({ tipo: "ENVIO", leida: true, motivoCierre: "RESUELTA" })).toEqual({
      texto: "Resuelta",
      familia: "exito",
    });
    expect(etiquetaDelAviso({ tipo: "DEVUELTO", leida: true, motivoCierre: "RESUELTA" })?.texto).toBe(
      "Resuelta",
    );
    expect(etiquetaDelAviso({ ...base, tipo: "ENVIO" })).toEqual({
      texto: "Pendiente de su revisión",
      familia: "info",
    });
    expect(etiquetaDelAviso({ tipo: "ENVIO", leida: true, motivoCierre: "LEIDA" })).toBeNull();
    expect(etiquetaDelAviso({ ...base, tipo: "APROBADO" })).toBeNull();
    expect(etiquetaDelAviso({ ...base, tipo: null })).toBeNull();
  });

  it("fuera del panel: más de 7 días", () => {
    expect(fueraDelPanel("2026-11-14T17:00:00.000Z", AHORA)).toBe(false);
    expect(fueraDelPanel("2026-11-13T16:59:00.000Z", AHORA)).toBe(true);
  });

  it("estado del aviso: lo no leído manda; después el motivo del cierre", () => {
    expect(estadoDelAviso({ leida: false, motivoCierre: null })).toBe("sinLeer");
    expect(estadoDelAviso({ leida: true, motivoCierre: "LEIDA" })).toBe("leida");
    expect(estadoDelAviso({ leida: true, motivoCierre: "RESUELTA" })).toBe("resuelta");
    expect(estadoDelAviso({ leida: true, motivoCierre: "OBSOLETA" })).toBe("obsoleta");
    expect(estadoDelAviso({ leida: true, motivoCierre: null })).toBe("leida");
    expect(Object.values(CHIP_ESTADO_AVISO).map((c) => [c.texto, c.variante])).toEqual([
      ["Sin leer", "info"],
      ["Leída", "neutro"],
      ["Resuelta", "exito"],
      ["Obsoleta", "aviso"],
    ]);
  });

  it("descontarLeidos: con ids descuenta solo los que estaban sin leer y no baja de 0", () => {
    const panel = {
      avisos: [
        aviso({ id: 1, texto: "a", creadaEn: "2026-11-20T10:00:00.000Z" }),
        aviso({ id: 2, texto: "b", creadaEn: "2026-11-20T11:00:00.000Z" }),
        aviso({ id: 3, texto: "c", creadaEn: "2026-11-20T12:00:00.000Z", ...leida }),
      ],
      sinLeer: 5,
      masAntiguas: 3,
    };

    const tras = descontarLeidos(panel, [1, 3], AHORA);
    expect(tras.sinLeer).toBe(4);
    expect(tras.masAntiguas).toBe(3);
    expect(tras.avisos[0]).toMatchObject({
      leida: true,
      leidaEn: AHORA.toISOString(),
      motivoCierre: "LEIDA",
    });
    expect(tras.avisos[1].leida).toBe(false);
    // El ya leído conserva su fecha y su motivo.
    expect(tras.avisos[2]).toBe(panel.avisos[2]);

    expect(descontarLeidos({ ...panel, sinLeer: 0 }, [1, 2], AHORA).sinLeer).toBe(0);
  });

  it("descontarLeidos: sin ids marca todos y deja `sinLeer` en 0", () => {
    const panel = {
      avisos: [aviso({ id: 1, texto: "a", creadaEn: "2026-11-20T10:00:00.000Z" })],
      sinLeer: 7,
      masAntiguas: 0,
    };
    const tras = descontarLeidos(panel, undefined, AHORA);
    expect(tras.sinLeer).toBe(0);
    expect(tras.avisos.every((a) => a.leida && a.motivoCierre === "LEIDA")).toBe(true);
  });
});

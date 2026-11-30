/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Cajón lateral estándar
 * Archivo: drawerEstandar.spec.tsx
 * Responsabilidad: Verificar las decisiones del cajón estándar —ancho, pie, descarte, foco, modo
 *                  lectura, guardado— y la pila de capas; y las piezas `SeccionDrawer`, `CampoDrawer`
 *                  y los dos tonos de `BarraPie`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-15
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import CampoDrawer from "../ui/Field.tsx";
import DrawerLateral from "../ui/Drawer.tsx";
import Insignia from "../ui/Badge.tsx";
import MensajeModal from "../ui/ConfirmDialog.tsx";
import { enfocarPrimerError } from "../../utils/enfocarPrimerError.util.ts";

const dialogo = (nombre: string) => screen.getByRole("dialog", { name: nombre });
/** El aspa de la cabecera: el único «Cerrar» con icono dentro del diálogo, no el velo. */
const aspa = (nombre: string) =>
  dialogo(nombre).querySelector<HTMLButtonElement>('button[aria-label="Cerrar"]')!;

describe("DrawerLateral · ancho", () => {
  it("lg mide 880 px desde md (sistema de diseño), y el 100 % por debajo", () => {
    render(
      <DrawerLateral abierto titulo="A" ancho="lg" onCerrar={vi.fn()}>
        <p>c</p>
      </DrawerLateral>,
    );
    const clases = dialogo("A").className;
    // El 100 % por debajo de md lo da `ds-cajon` (inline-size: 100 %).
    expect(clases).toContain("ds-cajon");
    expect(clases).toContain("md:max-w-(--ancho-cajon-lg)");
  });

  it("md mide 640 px desde md", () => {
    render(
      <DrawerLateral abierto titulo="B" ancho="md" onCerrar={vi.fn()}>
        <p>c</p>
      </DrawerLateral>,
    );
    expect(dialogo("B").className).toContain("md:max-w-(--ancho-cajon-md)");
  });
});

describe("DrawerLateral · panel", () => {
  const conPie = () =>
    render(
      <DrawerLateral abierto titulo="P" ancho="lg" onCerrar={vi.fn()} onGuardar={vi.fn()}>
        <p>c</p>
      </DrawerLateral>,
    );

  // Design System de Ejecución (2026-11-26, §19): panel blanco pegado a la derecha, sin radio,
  // con la sombra lateral y la entrada de .22 s de `ds-cajon`.
  it("panel del DS: blanco a toda la altura, sin borde lateral", () => {
    conPie();
    const panel = dialogo("P");
    expect(panel).toHaveClass("ds-cajon");
    expect(panel.className).not.toContain("border-l");
  });

  it("el cuerpo es el único que se desplaza; cabecera y pie quedan fijos", () => {
    conPie();
    const panel = dialogo("P");
    const desplazables = panel.querySelectorAll(".ds-capa-cuerpo");
    expect(desplazables).toHaveLength(1);
    expect(desplazables[0]).toHaveClass("flex-1");
    expect(panel.querySelectorAll(".ds-capa-cabecera")).toHaveLength(1);
    expect(panel.querySelectorAll(".ds-capa-pie")).toHaveLength(1);
  });

  it("cabecera y pie blancos (DS): aspa cuadrada, Cancelar rojo y Guardar azul de capa", () => {
    conPie();
    expect(aspa("P")).toHaveClass("ds-capa-cerrar");
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveAttribute("data-accion", "cancelar");
    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("data-accion", "guardar");
  });
});

describe("DrawerLateral · cabecera", () => {
  it("la insignia del subtítulo conserva su variante (cabecera blanca) y la ayuda abre el cuerpo", () => {
    render(
      <DrawerLateral
        abierto
        titulo="Editar cuenta"
        subtitulo={
          <span>
            <span className="font-mono">jperez</span> <Insignia variante="exito">Activa</Insignia>
          </span>
        }
        ayuda="El identificador no cambia al editar."
        ancho="lg"
        onCerrar={vi.fn()}
      >
        <p>cuerpo</p>
      </DrawerLateral>,
    );
    const insignia = screen.getByText("Activa");
    expect(insignia.className).not.toContain("app-insignia-barra");
    expect(insignia.closest(".ds-capa-cabecera")).not.toBeNull();
    const ayuda = screen.getByText("El identificador no cambia al editar.");
    expect(ayuda).toHaveClass("text-xs", "text-ayuda");
    expect(ayuda.parentElement).toHaveClass("ds-capa-cuerpo");
    expect(ayuda.parentElement?.firstElementChild).toBe(ayuda);
  });

  it("fuera del cajón, la misma insignia conserva su variante", () => {
    render(<Insignia variante="exito">Activa</Insignia>);
    expect(screen.getByText("Activa")).toHaveClass("badge-success");
  });

  it("título, subtítulo y ayuda; sin versalita de contexto", () => {
    render(
      <DrawerLateral
        abierto
        titulo="Editar operativo"
        subtitulo="OCPMO-0012 · 08:00–16:00"
        ayuda="Los cambios se aplican al guardar."
        ancho="lg"
        onCerrar={vi.fn()}
        onGuardar={vi.fn()}
      >
        <p>c</p>
      </DrawerLateral>,
    );
    expect(screen.getByRole("heading", { name: "Editar operativo" })).toHaveClass("ds-capa-titulo");
    expect(screen.getByText("OCPMO-0012 · 08:00–16:00")).toBeInTheDocument();
    expect(screen.getByText("Los cambios se aplican al guardar.")).toBeInTheDocument();
    expect(dialogo("Editar operativo").querySelector(".uppercase")).toBeNull();
  });
});

describe("DrawerLateral · pie del formulario", () => {
  const conEstado = (estadoPie: Parameters<typeof DrawerLateral>[0]["estadoPie"]) =>
    render(
      <DrawerLateral
        abierto
        titulo="F"
        ancho="md"
        onCerrar={vi.fn()}
        onGuardar={vi.fn()}
        estadoPie={estadoPie}
      >
        <p>c</p>
      </DrawerLateral>,
    );

  it("Cancelar rojo y Guardar azul, los dos botones de capa (DS §08)", () => {
    conEstado(null);
    const cancelar = screen.getByRole("button", { name: "Cancelar" });
    const guardar = screen.getByRole("button", { name: "Guardar" });
    expect(cancelar).toHaveClass("ds-btn-modal");
    expect(cancelar).toHaveAttribute("data-accion", "cancelar");
    expect(guardar).toHaveClass("ds-btn-modal");
    expect(guardar).toHaveAttribute("data-accion", "guardar");
  });

  it("sin cambios: lo dice y Guardar queda apagado con el motivo", async () => {
    const guardar = vi.fn();
    render(
      <DrawerLateral
        abierto
        titulo="F"
        ancho="md"
        onCerrar={vi.fn()}
        onGuardar={guardar}
        estadoPie={{ tono: "sinCambios", texto: "Sin cambios pendientes" }}
      >
        <p>c</p>
      </DrawerLateral>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Sin cambios pendientes");
    const boton = screen.getByRole("button", { name: "Guardar" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).toHaveAttribute("title", "Sin cambios");
    await userEvent.click(boton);
    expect(guardar).not.toHaveBeenCalled();
  });

  it("pendiente va en gris en el pie, sin icono", () => {
    conEstado({ tono: "pendiente", texto: "3 campos por completar" });
    const texto = screen.getByText("3 campos por completar");
    expect(texto).toHaveClass("text-app-muted");
    expect(texto.closest(".ds-capa-pie")).not.toBeNull();
    expect(texto.querySelector("svg")).toBeNull();
  });

  it("cambios sin guardar va en ámbar", () => {
    conEstado({ tono: "cambios", texto: "Cambios sin guardar" });
    expect(screen.getByText("Cambios sin guardar")).toHaveClass(
      "text-[var(--app-msg-advertencia-fg)]",
    );
    expect(screen.getByRole("button", { name: "Guardar" })).not.toHaveAttribute("aria-disabled");
  });

  it("error va en rojo y con icono (no solo color)", () => {
    conEstado({ tono: "error", texto: "Falta: zonal, punto" });
    const texto = screen.getByText("Falta: zonal, punto");
    expect(texto).toHaveClass("text-[var(--app-msg-error-fg)]");
    expect(texto.querySelector("svg")).not.toBeNull();
  });

  it("listo va en verde y con el check", () => {
    conEstado({ tono: "listo", texto: "Listo para guardar" });
    const texto = screen.getByText("Listo para guardar");
    expect(texto).toHaveClass("text-[var(--app-msg-exito-fg)]");
    expect(texto.querySelector("svg")).not.toBeNull();
  });

  it("Guardar apagado lleva el motivo y sigue siendo el botón de capa azul", () => {
    render(
      <DrawerLateral
        abierto
        titulo="F"
        ancho="md"
        onCerrar={vi.fn()}
        onGuardar={vi.fn()}
        motivoGuardar="Complete el nombre"
      >
        <p>c</p>
      </DrawerLateral>,
    );
    const boton = screen.getByRole("button", { name: "Guardar" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).toHaveAttribute("title", "Complete el nombre");
    expect(boton).toHaveAttribute("data-accion", "guardar");
  });

  it("guardarPendiente: se ve apagado, pero al pulsarlo valida igual", async () => {
    const guardar = vi.fn();
    render(
      <DrawerLateral
        abierto
        titulo="F"
        ancho="md"
        onCerrar={vi.fn()}
        onGuardar={guardar}
        guardarPendiente
      >
        <p>c</p>
      </DrawerLateral>,
    );
    const boton = screen.getByRole("button", { name: "Guardar" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(boton);
    expect(guardar).toHaveBeenCalledTimes(1);
  });

  it("con formId, el botón principal envía ese formulario", async () => {
    const enviar = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <DrawerLateral
        abierto
        titulo="F"
        ancho="lg"
        onCerrar={vi.fn()}
        formId="form-prueba"
        textoGuardar="Guardar cambios"
      >
        <form id="form-prueba" onSubmit={enviar}>
          <input aria-label="Nombre" />
        </form>
      </DrawerLateral>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("muestra el error del servidor tal cual, sobre el pie", () => {
    render(
      <DrawerLateral
        abierto
        titulo="F"
        ancho="md"
        onCerrar={vi.fn()}
        onGuardar={vi.fn()}
        errorServidor="La placa PMA-3370 ya existe."
      >
        <p>c</p>
      </DrawerLateral>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("La placa PMA-3370 ya existe.");
  });

  it("extraPie a la izquierda y accionesPie antes de Cancelar", () => {
    render(
      <DrawerLateral
        abierto
        titulo="F"
        ancho="lg"
        onCerrar={vi.fn()}
        onGuardar={vi.fn()}
        extraPie={<label>Agregar otro después</label>}
        accionesPie={<button type="button">← Atrás</button>}
      >
        <p>c</p>
      </DrawerLateral>,
    );
    expect(screen.getByText("Agregar otro después")).toBeInTheDocument();
    const botones = screen.getAllByRole("button").map((b) => b.textContent);
    expect(botones.indexOf("← Atrás")).toBeLessThan(botones.indexOf("Cancelar"));
  });
});

describe("DrawerLateral · guardando", () => {
  it("nada cierra, el cuerpo va inert y el pie dice «Guardando…»", async () => {
    const cerrar = vi.fn();
    render(
      <DrawerLateral
        abierto
        titulo="G"
        ancho="md"
        onCerrar={cerrar}
        onGuardar={vi.fn()}
        guardando
      >
        <input aria-label="Nombre" />
      </DrawerLateral>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Guardando…");
    expect(screen.getByRole("button", { name: "Guardando…" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByLabelText("Nombre").closest("[inert]")).not.toBeNull();

    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    await userEvent.click(aspa("G"));
    expect(cerrar).not.toHaveBeenCalled();
  });
});

describe("DrawerLateral · descarte", () => {
  const Sucio = ({ cerrar }: { cerrar: () => void }) => (
    <DrawerLateral abierto titulo="D" ancho="md" onCerrar={cerrar} onGuardar={vi.fn()} sucio>
      <input aria-label="Nombre" />
    </DrawerLateral>
  );

  it("sin cambios, Escape cierra directo", async () => {
    const cerrar = vi.fn();
    render(
      <DrawerLateral abierto titulo="D" ancho="md" onCerrar={cerrar} onGuardar={vi.fn()}>
        <p>c</p>
      </DrawerLateral>,
    );
    await userEvent.keyboard("{Escape}");
    expect(cerrar).toHaveBeenCalledTimes(1);
  });

  it("con cambios, Escape pregunta; «Seguir editando» se queda", async () => {
    const cerrar = vi.fn();
    render(<Sucio cerrar={cerrar} />);
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("heading", { name: "¿Descartar cambios?" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Seguir editando" }));
    expect(screen.queryByText("¿Descartar cambios?")).toBeNull();
    expect(cerrar).not.toHaveBeenCalled();
  });

  it("«Descartar» va en rojo y cierra", async () => {
    const cerrar = vi.fn();
    render(<Sucio cerrar={cerrar} />);
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    const descartar = screen.getByRole("button", { name: "Descartar" });
    expect(descartar).toHaveAttribute("data-accion", "eliminar");
    await userEvent.click(descartar);
    expect(cerrar).toHaveBeenCalledTimes(1);
  });

  it("el aspa y el velo preguntan igual que Escape", async () => {
    const cerrar = vi.fn();
    render(<Sucio cerrar={cerrar} />);
    await userEvent.click(aspa("D"));
    expect(screen.getByText("¿Descartar cambios?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Seguir editando" }));

    const velo = screen
      .getAllByRole("button", { name: "Cerrar" })
      .find((b) => b.classList.contains("ds-capa-velo-cajon"))!;
    await userEvent.click(velo);
    expect(screen.getByText("¿Descartar cambios?")).toBeInTheDocument();
    expect(cerrar).not.toHaveBeenCalled();
  });

  it("Escape sobre la confirmación solo la cierra a ella, no al cajón", async () => {
    const cerrar = vi.fn();
    render(<Sucio cerrar={cerrar} />);
    await userEvent.keyboard("{Escape}");
    expect(screen.getByText("¿Descartar cambios?")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByText("¿Descartar cambios?")).toBeNull();
    expect(cerrar).not.toHaveBeenCalled();
  });
});

describe("DrawerLateral · alEscape (un cajón con dos vistas)", () => {
  it("Escape hace lo que pide el llamador; el aspa y el velo siguen cerrando", async () => {
    const cerrar = vi.fn();
    const alEscape = vi.fn();
    render(
      <DrawerLateral abierto titulo="Vistas" modo="lectura" onCerrar={cerrar} alEscape={alEscape}>
        <p>documento</p>
      </DrawerLateral>,
    );

    await userEvent.keyboard("{Escape}");
    expect(alEscape).toHaveBeenCalledTimes(1);
    expect(cerrar).not.toHaveBeenCalled();

    await userEvent.click(aspa("Vistas"));
    expect(cerrar).toHaveBeenCalledTimes(1);

    const velo = screen
      .getAllByRole("button", { name: "Cerrar" })
      .find((b) => b.classList.contains("ds-capa-velo-cajon"))!;
    await userEvent.click(velo);
    expect(cerrar).toHaveBeenCalledTimes(2);
    expect(alEscape).toHaveBeenCalledTimes(1);
  });
});

describe("DrawerLateral · foco inicial", () => {
  it("en un formulario, al primer campo editable (no al apagado ni al de solo lectura)", () => {
    render(
      <DrawerLateral abierto titulo="Foco" ancho="md" onCerrar={vi.fn()} onGuardar={vi.fn()}>
        <input aria-label="Código" disabled />
        <input aria-label="Fecha" readOnly />
        <input aria-label="Nombre" />
      </DrawerLateral>,
    );
    expect(screen.getByLabelText("Nombre")).toHaveFocus();
  });

  it("en lectura, al aspa", () => {
    render(
      <DrawerLateral abierto titulo="Ver" ancho="lg" modo="lectura" onCerrar={vi.fn()}>
        <input aria-label="Buscar" />
      </DrawerLateral>,
    );
    expect(aspa("Ver")).toHaveFocus();
  });

  it("al intentar guardar con errores, el foco va al primer campo inválido", async () => {
    const Formulario = () => {
      const [intentado, setIntentado] = useState(false);
      return (
        <DrawerLateral
          abierto
          titulo="Alta"
          ancho="md"
          onCerrar={vi.fn()}
          onGuardar={() => setIntentado(true)}
          guardarPendiente={!intentado}
        >
          <CampoDrawer etiqueta="Sigla" requerido>
            <input defaultValue="AMC" />
          </CampoDrawer>
          <CampoDrawer etiqueta="Denominación" requerido error={intentado ? "Escriba la denominación." : null}>
            <input />
          </CampoDrawer>
        </DrawerLateral>
      );
    };
    render(<Formulario />);
    expect(screen.getByLabelText(/Sigla/)).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await vi.waitFor(() => expect(screen.getByLabelText(/Denominación/)).toHaveFocus());
    expect(screen.getByLabelText(/Denominación/)).toHaveAttribute("aria-invalid", "true");
  });
});

describe("DrawerLateral · modo lectura", () => {
  it("solo [Cerrar], que cierra", async () => {
    const cerrar = vi.fn();
    render(
      <DrawerLateral abierto titulo="Ver" ancho="lg" modo="lectura" onCerrar={cerrar}>
        <p>detalle</p>
      </DrawerLateral>,
    );
    expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
    const enPie = screen.getAllByRole("button", { name: "Cerrar" }).find((b) => b.textContent === "Cerrar")!;
    await userEvent.click(enPie);
    expect(cerrar).toHaveBeenCalledTimes(1);
  });

  it("con acción, suma [Listo] azul de capa", async () => {
    const listo = vi.fn();
    render(
      <DrawerLateral
        abierto
        titulo="Reparto"
        ancho="lg"
        modo="lectura"
        onCerrar={vi.fn()}
        onAccionLectura={listo}
      >
        <p>detalle</p>
      </DrawerLateral>,
    );
    const boton = screen.getByRole("button", { name: "Listo" });
    expect(boton).toHaveAttribute("data-accion", "guardar");
    await userEvent.click(boton);
    expect(listo).toHaveBeenCalledTimes(1);
  });
});

describe("Pila de capas (D7)", () => {
  it("Escape cierra solo la ventana de arriba", async () => {
    const cerrarAbajo = vi.fn();
    const Dos = () => {
      const [arriba, setArriba] = useState(true);
      return (
        <>
          <DrawerLateral abierto titulo="Paradas" ancho="lg" modo="lectura" onCerrar={cerrarAbajo}>
            <p>lista</p>
          </DrawerLateral>
          <MensajeModal
            abierto={arriba}
            variante="advertencia"
            titulo="¿Registrar la parada?"
            onSecundario={() => setArriba(false)}
          />
        </>
      );
    };
    render(<Dos />);

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog", { name: "¿Registrar la parada?" })).toBeNull();
    expect(dialogo("Paradas")).toBeInTheDocument();
    expect(cerrarAbajo).not.toHaveBeenCalled();

    await userEvent.keyboard("{Escape}");
    expect(cerrarAbajo).toHaveBeenCalledTimes(1);
  });

  it("dos cajones: solo el de arriba responde al velo", async () => {
    const cerrarAbajo = vi.fn();
    const cerrarArriba = vi.fn();
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    render(
      <>
        <DrawerLateral abierto titulo="Abajo" ancho="lg" modo="lectura" onCerrar={cerrarAbajo}>
          <p>a</p>
        </DrawerLateral>
        <DrawerLateral abierto titulo="Arriba" ancho="md" modo="lectura" onCerrar={cerrarArriba}>
          <p>b</p>
        </DrawerLateral>
      </>,
    );
    const velos = screen
      .getAllByRole("button", { name: "Cerrar" })
      .filter((b) => b.classList.contains("ds-capa-velo-cajon"));
    await userEvent.click(velos[0]);
    expect(cerrarAbajo).not.toHaveBeenCalled();
    await userEvent.click(velos[1]);
    expect(cerrarArriba).toHaveBeenCalledTimes(1);
    // Un cajón sobre otro avisa en desarrollo: el estándar pide uno a la vez (D7).
    expect(aviso).toHaveBeenCalledWith(expect.stringContaining("segundo cajón"));
    aviso.mockRestore();
  });

  it("una confirmación sobre un cajón no avisa: solo dos cajones lo hacen", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    render(
      <>
        <DrawerLateral abierto titulo="Cajón" ancho="md" onCerrar={vi.fn()}>
          <p>a</p>
        </DrawerLateral>
        <MensajeModal variante="advertencia" titulo="¿Confirmar?" onSecundario={vi.fn()} />
      </>,
    );
    expect(aviso).not.toHaveBeenCalled();
    aviso.mockRestore();
  });

  it("al cerrarse la última capa, el fondo vuelve a desplazarse", () => {
    const { rerender } = render(
      <>
        <DrawerLateral abierto titulo="Uno" ancho="md" onCerrar={vi.fn()}>
          <p>a</p>
        </DrawerLateral>
        <MensajeModal variante="advertencia" titulo="¿Dos?" onSecundario={vi.fn()} />
      </>,
    );
    expect(document.body.style.overflow).toBe("hidden");
    rerender(
      <>
        <DrawerLateral abierto titulo="Uno" ancho="md" onCerrar={vi.fn()}>
          <p>a</p>
        </DrawerLateral>
        <MensajeModal abierto={false} variante="advertencia" titulo="¿Dos?" onSecundario={vi.fn()} />
      </>,
    );
    expect(document.body.style.overflow).toBe("hidden");
    rerender(
      <DrawerLateral abierto={false} titulo="Uno" ancho="md" onCerrar={vi.fn()}>
        <p>a</p>
      </DrawerLateral>,
    );
    expect(document.body.style.overflow).not.toBe("hidden");
  });
});

// Design System de Ejecución (2026-11-26): los dos tonos son blancos con filete; solo cambia el relleno.
describe("CampoDrawer", () => {
  it("etiqueta enlazada, «*» si es obligatorio y aria-required en el control", () => {
    render(
      <CampoDrawer etiqueta="Placa" requerido>
        <input className="input" />
      </CampoDrawer>,
    );
    const control = screen.getByLabelText(/Placa/);
    expect(control).toHaveAttribute("aria-required", "true");
    expect(screen.getByText("*")).toHaveClass("ds-field-obligatorio");
  });

  // Ayuda O error, nunca los dos (sistema de diseño, 2026-11-14).
  it("con error, el error reemplaza a la ayuda, lleva icono y marca aria-invalid", () => {
    render(
      <CampoDrawer etiqueta="Placa" ayuda="Formato AAA-9999" error="La placa ya existe">
        <input className="input" />
      </CampoDrawer>,
    );
    const control = screen.getByLabelText("Placa");
    expect(control).toHaveAttribute("aria-invalid", "true");
    expect(control).toHaveAccessibleDescription("La placa ya existe");
    expect(screen.queryByText("Formato AAA-9999")).toBeNull();
    const error = screen.getByText("La placa ya existe").closest("p");
    expect(error).toHaveClass("ds-field-error");
    expect(error?.querySelector("svg")).not.toBeNull();
  });

  it("sin error, la ayuda describe el control en gris", () => {
    render(
      <CampoDrawer etiqueta="Placa" ayuda="Formato AAA-9999">
        <input className="input" />
      </CampoDrawer>,
    );
    expect(screen.getByLabelText("Placa")).toHaveAccessibleDescription("Formato AAA-9999");
    expect(screen.getByText("Formato AAA-9999")).toHaveClass("ds-field-ayuda");
  });

  it("con función, entrega las propiedades al control que elija", () => {
    render(
      <CampoDrawer etiqueta="Zonal" error="Elige una zonal">
        {(props) => (
          <div>
            <select {...props} />
          </div>
        )}
      </CampoDrawer>,
    );
    expect(screen.getByLabelText("Zonal")).toHaveAttribute("aria-invalid", "true");
  });

  it("enfocarPrimerError lleva el foco al primer campo con error", () => {
    render(
      <form data-testid="f">
        <CampoDrawer etiqueta="Nombre">
          <input />
        </CampoDrawer>
        <CampoDrawer etiqueta="Placa" error="Falta">
          <input />
        </CampoDrawer>
      </form>,
    );
    expect(enfocarPrimerError(screen.getByTestId("f"))).toBe(true);
    expect(screen.getByLabelText("Placa")).toHaveFocus();
  });
});

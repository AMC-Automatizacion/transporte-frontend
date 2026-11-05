/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Zonas de la ciudad
 * Archivo: panelZonasCiudad.spec.tsx
 * Responsabilidad: Fijar las decisiones de «Zonas de la ciudad»: alta, DMQ intocable y motivos del servidor.
 *
 * Desde el 2026-11-05 es una pestaña de Catálogos: aquí se monta como allí, con `useZonasCiudad`,
 * `PanelZonasCiudad` y `DrawerZonaCiudad`. La pestaña en sí la prueba `catalogosPantalla.spec`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-05
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/zonasCiudad.service.ts", () => ({
  ZonasCiudadService: {
    listar: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    desactivar: vi.fn(),
    reactivar: vi.fn(),
    eliminar: vi.fn(),
  },
}));

import DrawerZonaCiudad from "./DrawerZonaCiudad.tsx";
import PanelZonasCiudad from "./PanelZonasCiudad.tsx";
import { useZonasCiudad } from "../../hooks/useZonasCiudad.ts";
import type { ZonaCiudad } from "../../interfaces/ZonaCiudad.ts";
import { ZonasCiudadService } from "../../services/zonasCiudad.service.ts";
import {
  avisoCambioSector,
  avisoRenombre,
  nombreSector,
  textoUso,
  zonaConNombre,
} from "../../utils/zonaCiudad.util.ts";

const SIN_USO = { operativos: 0, formularios: 0, puntos: 0, personal: 0, flota: 0 };

const zona = (cambios: Partial<ZonaCiudad> = {}): ZonaCiudad => ({
  id: 3,
  codigo: "CALDERON",
  nombre: "Zonal Calderón",
  sector: "NORTE",
  orden: 3,
  esDmq: false,
  activo: true,
  uso: { ...SIN_USO, formularios: 2, operativos: 8, puntos: 5, personal: 4 },
  formulariosActivos: [1, 4],
  paresSinTiempo: 0,
  puedeDesactivar: false,
  motivoNoDesactivar: "La usan los formularios 1, 4. Desactive primero su zonal en Catálogos del cuadro.",
  puedeEliminar: false,
  motivoNoEliminar: "Ya se usó en operativos: solo puede desactivarse.",
  ...cambios,
});

const DMQ = zona({
  id: 11,
  codigo: "DMQ",
  nombre: "DMQ",
  sector: null,
  orden: 11,
  esDmq: true,
});

/** La pestaña tal como la arma Catálogos: el hook, la tabla y el cajón. */
const PestanaZonas = ({
  codigos = new Map<number, string>(),
  onIr = () => undefined,
}: {
  codigos?: ReadonlyMap<number, string>;
  onIr?: (codigo: string) => void;
}) => {
  const z = useZonasCiudad(true);
  return (
    <>
      <button type="button" onClick={() => z.abrir(null)}>
        + Nueva zona
      </button>
      <PanelZonasCiudad
        zonas={z.zonas}
        cargando={z.cargando}
        procesandoId={z.procesandoId}
        resaltadoId={z.resaltadoId}
        codigosPorNumero={codigos}
        onIrAFormulario={onIr}
        onEditar={z.abrir}
        onDesactivar={(una) => void z.desactivar(una)}
        onReactivar={(una) => void z.reactivar(una)}
        onEliminar={(una) => void z.eliminar(una)}
      />
      {z.enEdicion !== undefined && (
        <DrawerZonaCiudad
          zona={z.enEdicion}
          zonas={z.zonas}
          guardando={z.guardando}
          errorServidor={z.errorServidor}
          onGuardar={(datos) => void z.guardar(datos)}
          onCerrar={z.cerrar}
        />
      )}
    </>
  );
};

const montar = (props: Parameters<typeof PestanaZonas>[0] = {}) => render(<PestanaZonas {...props} />);

/** El nombre puede repetirse en el código (el DMQ): basta la primera aparición. */
const filaDe = async (nombre: string) =>
  (await screen.findAllByText(nombre))[0].closest("tr") as HTMLElement;

describe("zonaCiudad.util", () => {
  it("nombra el sector y el DMQ como todo el distrito", () => {
    expect(nombreSector("VALLE")).toBe("Valle");
    expect(nombreSector(null)).toBe("Todo el distrito");
  });

  it("dice el uso en palabras, o «Sin uso»", () => {
    expect(textoUso(SIN_USO)).toBe("Sin uso");
    expect(textoUso({ ...SIN_USO, formularios: 1, puntos: 3 })).toBe("1 formulario · 3 puntos");
  });

  it("encuentra el nombre repetido sin tildes ni mayúsculas, salvo la propia", () => {
    const zonas = [zona()];
    expect(zonaConNombre("  ZONAL  calderon ", zonas)?.id).toBe(3);
    expect(zonaConNombre("Zonal Calderón", zonas, 3)).toBeNull();
    expect(zonaConNombre("Matriz", zonas)).toBeNull();
  });

  it("solo avisa del cambio de sector si hay traslados sin tiempo propio", () => {
    expect(avisoCambioSector(zona())).toBeNull();
    expect(avisoCambioSector(zona({ paresSinTiempo: 4 }))).toMatch(/^4 traslados de la matriz/);
  });

  it("el aviso de renombrar cuenta los formularios que usan la zona", () => {
    expect(avisoRenombre(zona({ uso: { ...SIN_USO } }))).toBeNull();
    expect(avisoRenombre(zona({ uso: { ...SIN_USO, formularios: 1 } }))).toBe(
      "El nuevo nombre se verá en el formulario que la usa.",
    );
    expect(avisoRenombre(zona())).toBe("El nuevo nombre se verá en los 2 formularios que la usan.");
  });
});

describe("Zonas de la ciudad", () => {
  beforeEach(() => {
    vi.mocked(ZonasCiudadService.listar).mockResolvedValue([zona(), DMQ]);
  });

  it("el DMQ no se edita, y desactivar y eliminar llegan apagados con el motivo del servidor", async () => {
    montar();

    const dmq = await filaDe("DMQ");
    expect(within(dmq).getByText("Todo el distrito")).toBeInTheDocument();
    expect(within(dmq).getByRole("button", { name: /Editar/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    const calderon = await filaDe("Zonal Calderón");
    expect(within(calderon).getByText("Activa en los formularios 1, 4")).toBeInTheDocument();
    expect(within(calderon).getByRole("button", { name: /Desactivar/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(within(calderon).getByRole("button", { name: /Eliminar/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("crea una zona con nombre y sector, y avisa el nombre repetido antes de enviar", async () => {
    vi.mocked(ZonasCiudadService.crear).mockResolvedValue(
      zona({ id: 12, codigo: "MATRIZ", nombre: "Matriz", sector: "CENTRO", orden: 12 }),
    );
    montar();
    await filaDe("Zonal Calderón");

    await userEvent.click(screen.getByRole("button", { name: "+ Nueva zona" }));
    const nombre = screen.getByLabelText(/Nombre/);
    await userEvent.type(nombre, "zonal calderon");
    expect(screen.getByText("Ya existe una zona de la ciudad con ese nombre.")).toBeInTheDocument();

    await userEvent.clear(nombre);
    await userEvent.type(nombre, "MATRIZ");
    await userEvent.selectOptions(screen.getByLabelText(/Sector de la ciudad/), "CENTRO");
    expect(screen.getByLabelText(/Orden/)).toHaveValue(12);
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(ZonasCiudadService.crear).toHaveBeenCalledWith({
      nombre: "MATRIZ",
      sector: "CENTRO",
      orden: 12,
    });
  });

  it("en «Uso», el formulario que el rol ve es un enlace a sus zonales; el que no, queda en texto", async () => {
    const onIr = vi.fn();
    montar({ codigos: new Map([[1, "FIJOS"]]), onIr });
    const calderon = await filaDe("Zonal Calderón");

    await userEvent.click(
      within(calderon).getByRole("button", { name: "Abrir las zonales del formulario 1" }),
    );
    expect(onIr).toHaveBeenCalledWith("FIJOS");
    expect(
      within(calderon).queryByRole("button", { name: "Abrir las zonales del formulario 4" }),
    ).toBeNull();
  });

  it("cambiar el sector de una zona con traslados sin tiempo propio lo advierte", async () => {
    vi.mocked(ZonasCiudadService.listar).mockResolvedValue([zona({ paresSinTiempo: 6 })]);
    montar();
    const calderon = await filaDe("Zonal Calderón");

    await userEvent.click(within(calderon).getByRole("button", { name: /Editar/ }));
    expect(screen.queryByText(/traslados de la matriz/)).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText(/Sector de la ciudad/), "SUR");
    expect(screen.getByText(/^6 traslados de la matriz sin tiempo propio/)).toBeInTheDocument();
  });

  it("renombrar una zona que usan formularios avisa en cuántos se verá el nuevo nombre", async () => {
    montar();
    const calderon = await filaDe("Zonal Calderón");

    await userEvent.click(within(calderon).getByRole("button", { name: /Editar/ }));
    expect(screen.queryByText(/El nuevo nombre se verá/)).toBeNull();
    await userEvent.type(screen.getByLabelText(/^Nombre/), " Norte");
    expect(
      screen.getByText("El nuevo nombre se verá en los 2 formularios que la usan."),
    ).toBeInTheDocument();
  });
});

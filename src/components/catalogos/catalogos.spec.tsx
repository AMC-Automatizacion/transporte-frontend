/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: catalogos.spec.tsx
 * Responsabilidad: Verificar los casos del plan que son de interfaz.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * QUEDAN LA LISTA DE FORMULARIOS Y LOS ESQUEMAS (2026-12-01; hasta entonces, el selector de la
 * cabecera, que la lista reemplazó). Los casos de `TablaCatalogo` y
 * `ModalCatalogo` —la baja que se llama «desactivar» (RF-058), PV-36 y el rechazo del servidor sin
 * perder lo escrito— se retiraron con esos componentes: hoy los cubren `catalogosPantalla.spec.tsx`
 * (P-08) y `formulariosPantalla.spec.tsx` (Formularios del cuadro).
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ListaFormularios from "./ListaFormularios.tsx";
import {
  esquemaInstitucion,
  esquemaPunto,
  esquemaTipoControl,
} from "../../config/validationSchemas.ts";
import type { Formulario } from "../../interfaces/Formulario.ts";

/**
 * Completo y sin conversión. La versión anterior declaraba cuatro campos y apagaba al
 * compilador con `as unknown as`: por eso nadie notó que `id` **no llegaba del
 * servidor** y que P-08 enviaba `formularioIds: [undefined]` en las tres altas.
 */
const formulario = (numero: number, codigo: string): Formulario => ({
  id: numero,
  numero,
  codigo,
  nombre: `FORMULARIO ${numero}`,
  colorFondo: "#a2c4c9",
  colorAcento: "#000000",
  colorNombre: "Verde azulado",
  rolDueno: "DMIP_OPERATIVOS",
  roles: [{ rol: "DMIP_OPERATIVOS", acceso: "ESCRITURA", cupo: null }],
  politicaVehiculo: "NO_APLICA",
  condicionanteNocturno: false,
  esPatrulla: false,
  capturaLibrePunto: false,
  capturaLibreTipo: false,
  orden: numero,
  areas: [{ area: "OPERATIVOS", esCompartida: false }],
  acceso: "LECTURA",
});

describe("la lista de formularios elige el que se configura (2026-12-01)", () => {
  it("lista los formularios con su número y su resumen, marca el elegido y avisa al elegir otro", async () => {
    const onSeleccionar = vi.fn();
    render(
      <ListaFormularios
        formularios={[formulario(1, "FIJOS"), formulario(2, "PMO")]}
        seleccionado="FIJOS"
        resumenes={{ FIJOS: "10 zonales · 8 tipos · 3 instituciones" }}
        onSeleccionar={onSeleccionar}
      />,
    );

    const fijos = screen.getByRole("button", { name: /Formulario 1/ });
    expect(fijos).toHaveAttribute("aria-current", "true");
    expect(fijos).toHaveTextContent("10 zonales · 8 tipos · 3 instituciones");
    const pmo = screen.getByRole("button", { name: /Formulario 2/ });
    expect(pmo).not.toHaveAttribute("aria-current");
    // Sin resumen aún (carga o falló), solo el nombre.
    expect(pmo.querySelector("[data-resumen-formulario]")).toBeNull();

    await userEvent.click(pmo);
    expect(onSeleccionar).toHaveBeenCalledWith("PMO");
  });
});

describe("los esquemas de los tres catálogos", () => {
  const motivoDeRechazo = async (
    esquema: typeof esquemaPunto | typeof esquemaTipoControl | typeof esquemaInstitucion,
    valores: Record<string, unknown>,
  ): Promise<string | null> => {
    try {
      await esquema.validate(valores);
      return null;
    } catch (error: unknown) {
      return (error as { message: string }).message;
    }
  };

  it("el punto exige nombre y zonal", async () => {
    expect(
      await motivoDeRechazo(esquemaPunto, { nombre: "AMC Matriz", zonalId: 3 }),
    ).toBeNull();
    expect(await motivoDeRechazo(esquemaPunto, { nombre: "AMC Matriz" })).toContain(
      "a qué zonal pertenece",
    );
    expect(
      await motivoDeRechazo(esquemaPunto, { nombre: "AM", zonalId: 3 }),
    ).toContain("demasiado corto");
  });

  it("la institución exige sigla y denominación", async () => {
    expect(
      await motivoDeRechazo(esquemaInstitucion, {
        sigla: "AMC",
        nombre: "Agencia Metropolitana de Control",
      }),
    ).toBeNull();
    expect(
      await motivoDeRechazo(esquemaInstitucion, { sigla: "A", nombre: "Agencia" }),
    ).toContain("sigla es demasiado corta");
  });

  it("el nombre único dentro de la zonal NO está en el esquema", () => {
    // `uq_punto_form_zona_nombre` es compuesto y el navegador no tiene todos los puntos
    // del formulario y la zonal. Además, dos administradores a la vez lo esquivarían. Lo
    // decide el servidor, y su mensaje se muestra tal cual.
    const campos = Object.keys(esquemaPunto.fields);

    expect(campos).toEqual(["nombre", "zonalId"]);
    expect(campos).not.toContain("formularioId");
  });
});

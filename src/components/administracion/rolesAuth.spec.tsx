/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Homologación de roles
 * Archivo: rolesAuth.spec.tsx
 * Responsabilidad: Verificar las decisiones de la pantalla de roles de Auth central.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-19
 *
 * SE PRUEBAN DECISIONES, NO MAQUETADO. Las cuatro que importan:
 *
 *   1. El hueco se muestra. Si `sinCorrespondencia` trae `FUNCIONARIO` y la pantalla no
 *      lo dice, el administrador no se entera de que ese perfil no puede entrar hasta
 *      que alguien se queja.
 *   2. El estado no depende solo del color (regla 6 de CLAUDE.md): «Vigente» y
 *      «Desactivada» son palabras, no matices.
 *   3. El identificador de Auth NO se puede editar en una fila existente. Cambiarlo no
 *      sería corregirla, sería apuntar a otro rol distinto.
 *   4. El mensaje del servidor se muestra tal cual (regla 7), sin reescribirlo.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * EL NOMBRE LEGIBLE LLEGA COMO PROPIEDAD y aquí se devuelve el código tal cual.
 *
 * Lo que estas pruebas fijan es la tabla, no el catálogo: cómo se llama cada rol lo dice
 * el servidor desde el 2026-09-01 y tiene su propia prueba en el backend. Un doble que
 * tradujera aquí estaría probando su propia traducción.
 */

import TablaRolesAuth from "./TablaRolesAuth.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import ModalRolAuth from "./ModalRolAuth.tsx";
import AdminRolesAuthPage from "../../pages/AdminRolesAuthPage.tsx";
import type {
  RolAuth,
  RolesDisponiblesAuth,
} from "../../interfaces/RolAuth.ts";
import { estadoPieDrawer } from "../../utils/estadoPieDrawer.util.ts";
import {
  llenaYAprueba,
  MOTIVO_SIN_AUTH,
  sugerirRolDelCuadro,
} from "../../utils/rolesAuth.util.ts";
import TablaUsuarios from "./TablaUsuarios.tsx";

/*
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL CATÁLOGO DE ROLES LO SIRVE EL SERVIDOR DESDE EL 2026-09-01.
 *
 * Se simula con los mismos nombres que devuelve `GET /administracion/roles` —los del
 * organigrama— y no con los rótulos cortos que el frontend tenía escritos a mano: son
 * justamente los que dejaron de existir.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
vi.mock("../../services/catalogoRoles.service.ts", () => ({
  CatalogoRolesService: {
    consultar: vi.fn().mockResolvedValue([
      {
        codigo: "DMIP_OPERATIVOS",
        nombre: "DMIP · Unidad de Operativos",
        asignable: true,
      },
      {
        codigo: "DMIP_INSPECCIONES",
        nombre: "DMIP · Inspecciones Técnicas y Generales",
        asignable: true,
      },
      { codigo: "DMIT_INSTRUCTOR", nombre: "DMIT · Instrucción", asignable: true },
      { codigo: "DAF", nombre: "DAF · Transportes", asignable: true },
      { codigo: "DIRECTOR", nombre: "Dirección", asignable: true },
      // 2026-11-13: un Aprobador por departamento, con el departamento fijo. El genérico, retirado.
      { codigo: "APROBADOR", nombre: "Aprobador (rol retirado)", asignable: false, tipo: "APROBADOR", departamento: null },
      {
        codigo: "APROBADOR_DMIP_OPERATIVOS",
        nombre: "Aprobador · DMIP · Unidad de Operativos",
        asignable: true,
        tipo: "APROBADOR",
        departamento: "DMIP_OPERATIVOS",
      },
      {
        codigo: "APROBADOR_DMIP_INSPECCIONES",
        nombre: "Aprobador · DMIP · Inspecciones Técnicas y Generales",
        asignable: true,
        tipo: "APROBADOR",
        departamento: "DMIP_INSPECCIONES",
      },
      {
        codigo: "APROBADOR_DMIT_INSTRUCCION",
        nombre: "Aprobador · DMIT · Instrucción",
        asignable: true,
        tipo: "APROBADOR",
        departamento: "DMIT_INSTRUCTOR",
      },
      { codigo: "FUNCIONARIO", nombre: "Funcionario", asignable: true },
      {
        codigo: "ADMINISTRADOR_DMIP",
        nombre: "Administración · DMIP",
        asignable: true,
      },
      {
        codigo: "ADMINISTRADOR",
        nombre: "Administración del sistema (rol retirado)",
        asignable: false,
      },
    ]),
  },
}));

vi.mock("../../services/rolesAuth.service.ts", () => ({
  RolesAuthService: {
    consultar: vi.fn(),
    disponibles: vi.fn(),
    verificar: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    desactivar: vi.fn(),
  },
}));

import { RolesAuthService } from "../../services/rolesAuth.service.ts";

const OPERATIVOS: RolAuth = {
  idAuth: 53,
  nombreAuth: "Transporte - Operativos",
  rol: "DMIP_OPERATIVOS",
  subsistema: 11,
  activo: true,
};

/** Auth sin leer (no respondió o rechazó el token): el alta queda con el id manual. */
const SIN_AUTH: RolesDisponiblesAuth = {
  disponible: false,
  motivo: MOTIVO_SIN_AUTH,
  roles: [],
};

const CON_NUEVO: RolesDisponiblesAuth = {
  disponible: true,
  motivo: null,
  roles: [
    { id: 126, nombre: "Transporte - Aprobador Operativos" },
    { id: 122, nombre: "Transporte - Operativos Conductor" },
  ],
};

const RETIRADA: RolAuth = {
  idAuth: 99,
  nombreAuth: "Transporte - DAF Valles",
  rol: "DAF",
  subsistema: 11,
  activo: false,
};

describe("Roles de Auth central", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(RolesAuthService.disponibles).mockResolvedValue(SIN_AUTH);
  });

  describe("la tabla", () => {
    it("muestra el identificador de Auth, que es la llave estable", () => {
      render(
        <TablaRolesAuth
        nombreDe={(rol) => rol}
          roles={[OPERATIVOS]}
          cargando={false}
          procesando={false}
          onEditar={vi.fn()}
          onDesactivar={vi.fn()}
        />,
      );

      expect(screen.getByText("53")).toBeInTheDocument();
    });

    /** Regla 6: ninguna información depende solo del color. */
    it("dice el estado con palabras, no solo con color", () => {
      render(
        <TablaRolesAuth
        nombreDe={(rol) => rol}
          roles={[OPERATIVOS, RETIRADA]}
          cargando={false}
          procesando={false}
          onEditar={vi.fn()}
          onDesactivar={vi.fn()}
        />,
      );

      expect(screen.getByText("Vigente")).toBeInTheDocument();
      expect(screen.getByText("Desactivada")).toBeInTheDocument();
      // Design System de Ejecución (2026-11-26): `StatusBadge`, verde y gris (la clase es de la pastilla).
      expect(screen.getByText("Vigente").closest(".badge")).toHaveClass("badge-success");
      expect(screen.getByText("Desactivada").closest(".badge")).toHaveClass("badge-ghost");
    });

    it("la fila vigente ofrece «Desactivar» (antes «Retirar») con su rótulo (modo texto, 2026-10-24)", async () => {
      const desactivar = vi.fn();
      render(
        <TablaRolesAuth
          nombreDe={(rol) => rol}
          roles={[OPERATIVOS]}
          cargando={false}
          procesando={false}
          onEditar={vi.fn()}
          onDesactivar={desactivar}
        />,
      );

      expect(screen.queryByRole("button", { name: /^Retirar/ })).toBeNull();
      // Icono de 2rem en la grilla de acciones (2026-11-27, D5): el nombre va en aria-label y tooltip.
      const boton = screen.getByRole("button", { name: "Desactivar el rol 53" });
      expect(boton.textContent).toBe("");
      expect(screen.getByRole("button", { name: "Editar el rol 53" }).textContent).toBe("");
      await userEvent.click(boton);
      expect(desactivar).toHaveBeenCalledWith(OPERATIVOS);
    });

    it("no ofrece desactivar lo que ya está retirado", () => {
      render(
        <TablaRolesAuth
        nombreDe={(rol) => rol}
          roles={[RETIRADA]}
          cargando={false}
          procesando={false}
          onEditar={vi.fn()}
          onDesactivar={vi.fn()}
        />,
      );

      expect(screen.queryByRole("button", { name: /^Retirar/ })).toBeNull();
      expect(screen.queryByRole("button", { name: /^Desactivar/ })).toBeNull();
    });
  });

  describe("el modal", () => {
    it("al editar, el identificador no es un campo", () => {
      render(
        <ModalRolAuth
          rolAuth={OPERATIVOS}
          disponibles={SIN_AUTH}
          onActualizar={vi.fn()}
          actualizando={false}
          guardando={false}
          aviso={null}
          onGuardar={vi.fn()}
          onCancelar={vi.fn()}
        />,
      );

      expect(screen.queryByLabelText("Identificador en Auth")).toBeNull();
      expect(screen.getByText("53")).toBeInTheDocument();
    });

    it("sin Auth legible, el identificador se escribe y se dice por qué", () => {
      render(
        <ModalRolAuth
          rolAuth={null}
          disponibles={SIN_AUTH}
          onActualizar={vi.fn()}
          actualizando={false}
          guardando={false}
          aviso={null}
          onGuardar={vi.fn()}
          onCancelar={vi.fn()}
        />,
      );

      expect(
        screen.getByLabelText(/^Identificador en Auth/),
      ).toBeInTheDocument();
      expect(screen.getByText(MOTIVO_SIN_AUTH)).toBeInTheDocument();
    });

    it("al elegir el rol de Auth, el nombre se llena solo y se sugiere el Aprobador del departamento", async () => {
      const onGuardar = vi.fn();
      render(
        <ModalRolAuth
          rolAuth={null}
          disponibles={CON_NUEVO}
          onActualizar={vi.fn()}
          actualizando={false}
          guardando={false}
          aviso={null}
          onGuardar={onGuardar}
          onCancelar={vi.fn()}
        />,
      );

      const combo = screen.getByRole("combobox", { name: /^Rol de Auth/ });
      expect(
        within(combo).getByRole("option", {
          name: "126 · Transporte - Aprobador Operativos",
        }),
      ).toBeInTheDocument();
      await userEvent.selectOptions(combo, "126");
      expect(screen.getByTestId("nombre-auth")).toHaveTextContent(
        "Transporte - Aprobador Operativos",
      );
      expect(screen.queryByLabelText(/^Nombre en Auth/)).toBeNull();

      // El nombre sugiere el rol del cuadro: no hace falta elegirlo.
      const rol = await screen.findByLabelText(/^Rol del Cuadro de Colores/);
      await waitFor(() => expect(rol).toHaveValue("APROBADOR_DMIP_OPERATIVOS"));
      // El departamento viene con el rol: el cajón lo dice y no pide elegirlo.
      expect(
        screen.getByText(/verá y aprobará solo la jornada de DMIP · Unidad de Operativos/),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Sugerido por el nombre en Auth/),
      ).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

      expect(onGuardar).toHaveBeenCalledWith({
        idAuth: 126,
        nombreAuth: "Transporte - Aprobador Operativos",
        rol: "APROBADOR_DMIP_OPERATIVOS",
        activo: true,
      });
    });

    it("sin roles nuevos en Auth, pide crearlo allí primero", () => {
      render(
        <ModalRolAuth
          rolAuth={null}
          disponibles={{ disponible: true, motivo: null, roles: [] }}
          onActualizar={vi.fn()}
          actualizando={false}
          guardando={false}
          aviso={null}
          onGuardar={vi.fn()}
          onCancelar={vi.fn()}
        />,
      );

      expect(
        screen.getByText("No hay roles nuevos de Transporte en Auth"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Créelo primero en Auth central."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Ingresar id manualmente" }),
      ).toBeInTheDocument();
    });

    it("un id manual ya registrado se dice bajo el campo y apaga Guardar", async () => {
      vi.mocked(RolesAuthService.verificar).mockResolvedValue({
        estado: "registrado",
        nombre: "Transporte - Operativos",
        rol: "DMIP_OPERATIVOS",
      });
      const onGuardar = vi.fn();
      render(
        <ModalRolAuth
          rolAuth={null}
          disponibles={CON_NUEVO}
          onActualizar={vi.fn()}
          actualizando={false}
          guardando={false}
          aviso={null}
          onGuardar={onGuardar}
          onCancelar={vi.fn()}
        />,
      );

      await userEvent.click(
        screen.getByRole("button", { name: "Ingresar id manualmente" }),
      );
      await userEvent.type(
        screen.getByLabelText(/^Identificador en Auth/),
        "53",
      );

      expect(
        await screen.findByText(
          /Este id ya está registrado como DMIP · Unidad de Operativos/,
        ),
      ).toBeInTheDocument();
      expect(RolesAuthService.verificar).toHaveBeenCalledWith(53);
      expect(screen.getByText("1 error por corregir")).toBeInTheDocument();
      const guardar = screen.getByRole("button", { name: "Guardar" });
      expect(guardar).toHaveAttribute("aria-disabled", "true");
      await userEvent.click(guardar);
      expect(onGuardar).not.toHaveBeenCalled();
    });

    it("un id de otro módulo de Auth no se acepta", async () => {
      vi.mocked(RolesAuthService.verificar).mockResolvedValue({
        estado: "otro-modulo",
        nombre: "Inspección - Inspector",
      });
      render(
        <ModalRolAuth
          rolAuth={null}
          disponibles={SIN_AUTH}
          onActualizar={vi.fn()}
          actualizando={false}
          guardando={false}
          aviso={null}
          onGuardar={vi.fn()}
          onCancelar={vi.fn()}
        />,
      );

      await userEvent.type(
        screen.getByLabelText(/^Identificador en Auth/),
        "7",
      );
      expect(
        await screen.findByText(
          /de otro subsistema de Auth: no es un rol de SIGOC/,
        ),
      ).toBeInTheDocument();
    });

    it("muestra el rechazo del servidor tal cual", () => {
      const delServidor =
        "El identificador 53 ya está registrado y corresponde a DMIP_OPERATIVOS.";

      render(
        <ModalRolAuth
          rolAuth={null}
          disponibles={SIN_AUTH}
          onActualizar={vi.fn()}
          actualizando={false}
          guardando={false}
          aviso={delServidor}
          onGuardar={vi.fn()}
          onCancelar={vi.fn()}
        />,
      );

      expect(screen.getByText(delServidor)).toBeInTheDocument();
    });
  });

  describe("la pantalla", () => {
    /**
     * EL HUECO TIENE QUE VERSE. Hoy `FUNCIONARIO` no tiene rol en Auth, y eso significa
     * que quien recibe una orden de servicio no puede entrar a consultarla. Si la
     * pantalla lo callara, se descubriría cuando esa persona se queje.
     */
    it("avisa de los roles del cuadro que no tienen rol en Auth", async () => {
      vi.mocked(RolesAuthService.consultar).mockResolvedValue({
        correspondencias: [OPERATIVOS],
        sinCorrespondencia: ["FUNCIONARIO"],
      });

      render(<AdminRolesAuthPage />);

      expect(
        await screen.findByText(/Sin rol en Auth central: Funcionario/),
      ).toBeInTheDocument();
    });

    it("avisa de los roles de Transporte en Auth que aún no tienen correspondencia", async () => {
      vi.mocked(RolesAuthService.consultar).mockResolvedValue({
        correspondencias: [OPERATIVOS],
        sinCorrespondencia: [],
      });
      vi.mocked(RolesAuthService.disponibles).mockResolvedValue(CON_NUEVO);

      render(<AdminRolesAuthPage />);

      expect(
        await screen.findByText(
          "Hay 2 roles de Transporte en Auth sin correspondencia",
        ),
      ).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Revisar" }));
      expect(await screen.findByText("Nuevo rol de Auth")).toBeInTheDocument();
    });

    it("no muestra el aviso cuando no falta ninguno", async () => {
      vi.mocked(RolesAuthService.consultar).mockResolvedValue({
        correspondencias: [OPERATIVOS],
        sinCorrespondencia: [],
      });

      render(<AdminRolesAuthPage />);

      await screen.findByText("Transporte - Operativos");
      expect(screen.queryByText(/Sin rol en Auth central/)).toBeNull();
    });

    it("plantilla visual: «Correspondencias» sin contador, «+ Nuevo rol» en la cabecera y la ayuda al pie", async () => {
      vi.mocked(RolesAuthService.consultar).mockResolvedValue({
        correspondencias: [OPERATIVOS],
        sinCorrespondencia: [],
      });

      const { container } = render(<AdminRolesAuthPage />);

      await screen.findByText("Transporte - Operativos");
      const cabecera = container.querySelector(".app-section-header") as HTMLElement;
      expect(within(cabecera).getByText("Correspondencias")).toBeInTheDocument();
      expect(within(cabecera).getByRole("button", { name: "+ Nuevo rol" })).toBeInTheDocument();
      expect(screen.queryByText(/registradas/)).toBeNull();
      expect(container.querySelector("[data-nota-panel]")).toHaveTextContent(
        /^Desactivar una correspondencia no la borra/,
      );
    });

    /** El servidor distingue si era la última vía de ese rol; el texto es suyo. */
    it("muestra el aviso de la baja tal como lo redacta el servidor", async () => {
      const delServidor =
        "La correspondencia quedó desactivada. Era la única de DIRECTOR: a partir de ahora nadie podrá entrar con ese rol desde Auth central.";

      vi.mocked(RolesAuthService.consultar).mockResolvedValue({
        correspondencias: [OPERATIVOS],
        sinCorrespondencia: [],
      });
      vi.mocked(RolesAuthService.desactivar).mockResolvedValue({
        idAuth: 53,
        activo: false,
        mensaje: delServidor,
      });

      render(<AdminRolesAuthPage />);

      await userEvent.click(await screen.findByRole("button", { name: /^Desactivar/ }));
      await userEvent.click(await screen.findByRole("button", { name: /Sí|Confirmar|Aceptar/ }));

      // El aviso breve parte la frase: la primera oración es el título y el resto va debajo. El
      // texto sigue siendo el del servidor, entero (regla 7).
      await waitFor(() =>
        expect(screen.getByText("La correspondencia quedó desactivada")).toBeInTheDocument(),
      );
      expect(
        screen.getByText(
          "Era la única de DIRECTOR: a partir de ahora nadie podrá entrar con ese rol desde Auth central.",
        ),
      ).toBeInTheDocument();
    });
  });
});

describe("Separación de funciones y pie del cajón (2026-11-12)", () => {
  // El departamento sale del rol (2026-11-13); con dos Aprobadores, dos conflictos posibles.
  const DEPARTAMENTO_DE: Partial<Record<RolDepartamental, RolDepartamental>> = {
    APROBADOR_DMIP_OPERATIVOS: "DMIP_OPERATIVOS",
    APROBADOR_DMIP_INSPECCIONES: "DMIP_INSPECCIONES",
    APROBADOR_DMIT_INSTRUCCION: "DMIT_INSTRUCTOR",
  };
  const departamentoDe = (rol: RolDepartamental) => DEPARTAMENTO_DE[rol] ?? null;

  it("«Llena y aprueba»: el rol de un departamento y el Aprobador de ese mismo", () => {
    expect(
      llenaYAprueba(["DMIP_OPERATIVOS", "APROBADOR_DMIP_OPERATIVOS"], departamentoDe),
    ).toEqual(["DMIP_OPERATIVOS"]);
    expect(
      llenaYAprueba(["DMIP_INSPECCIONES", "APROBADOR_DMIP_OPERATIVOS"], departamentoDe),
    ).toEqual([]);
    expect(
      llenaYAprueba(
        [
          "DMIP_OPERATIVOS",
          "DMIT_INSTRUCTOR",
          "APROBADOR_DMIP_OPERATIVOS",
          "APROBADOR_DMIT_INSTRUCCION",
        ],
        departamentoDe,
      ),
    ).toEqual(["DMIP_OPERATIVOS", "DMIT_INSTRUCTOR"]);
    expect(llenaYAprueba(["DMIP_OPERATIVOS"], departamentoDe)).toEqual([]);
  });

  it("Cuentas marca la cuenta que llena y aprueba, con el motivo en el título", () => {
    render(
      <TablaUsuarios
        nombreDe={(rol) => rol}
        departamentoQueAprueba={departamentoDe}
        usuarios={[
          {
            id: 1,
            correo: "cuenta@quito.gob.ec",
            nombre: "Cuenta de prueba",
            roles: ["DMIP_OPERATIVOS", "APROBADOR_DMIP_OPERATIVOS"],
            identificadorAd: "cprueba",
            funcionario: null,
            activo: true,
          },
        ]}
        cargando={false}
        procesando={false}
        onEditar={vi.fn()}
        onDesactivar={vi.fn()}
        onActivar={vi.fn()}
      />,
    );

    const marca = screen.getByText("⚠ Llena y aprueba DMIP_OPERATIVOS");
    expect(marca.getAttribute("title")).toMatch(
      /la debe aprobar otro Aprobador del departamento/,
    );
    // El chip es el nombre del rol, que ya lleva el departamento.
    expect(screen.getByText("APROBADOR_DMIP_OPERATIVOS")).toBeInTheDocument();
  });

  it("el pie dice los errores por corregir aun antes de intentar", () => {
    expect(
      estadoPieDrawer({
        esEdicion: false,
        hayCambios: true,
        intentado: false,
        faltan: [],
        errores: 1,
      }),
    ).toEqual({ tono: "error", texto: "1 error por corregir" });
    expect(
      estadoPieDrawer({
        esEdicion: false,
        hayCambios: true,
        intentado: false,
        faltan: ["rol"],
        errores: 2,
      }),
    ).toEqual({ tono: "error", texto: "2 errores por corregir" });
    expect(
      estadoPieDrawer({
        esEdicion: true,
        hayCambios: false,
        intentado: false,
        faltan: [],
        errores: 1,
      }).tono,
    ).toBe("sinCambios");
  });
});

describe("Roles de Auth leídos del API de Auth (2026-11-13)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("el nombre sugiere el rol del cuadro; uno que no encaja no sugiere nada", () => {
    expect(sugerirRolDelCuadro("Transporte - Aprobador Operativos")).toBe(
      "APROBADOR_DMIP_OPERATIVOS",
    );
    expect(sugerirRolDelCuadro("Transporte - Aprobador Inspeccion")).toBe(
      "APROBADOR_DMIP_INSPECCIONES",
    );
    expect(sugerirRolDelCuadro("Transporte - Aprobador Instruccion")).toBe(
      "APROBADOR_DMIT_INSTRUCCION",
    );
    expect(sugerirRolDelCuadro("Transporte - DMIP Inspeccion")).toBe(
      "DMIP_INSPECCIONES",
    );
    expect(sugerirRolDelCuadro("Transporte - Aprobador DMIT Instructor")).toBe(
      "APROBADOR_DMIT_INSTRUCCION",
    );
    expect(sugerirRolDelCuadro("Transporte - Operativos Conductor")).toBeNull();
    // DAF no llena el cuadro: no tiene Aprobador.
    expect(sugerirRolDelCuadro("Transporte - Aprobador DAF")).toBeNull();
  });

  it("al elegir el 122 el nombre se llena y el rol del cuadro queda por elegir", async () => {
    render(
      <ModalRolAuth
        rolAuth={null}
        disponibles={CON_NUEVO}
        onActualizar={vi.fn()}
        actualizando={false}
        guardando={false}
        aviso={null}
        onGuardar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: /^Rol de Auth/ }),
      "122",
    );

    expect(screen.getByTestId("nombre-auth")).toHaveTextContent(
      "Transporte - Operativos Conductor",
    );
    expect(screen.getByLabelText(/^Rol del Cuadro de Colores/)).toHaveValue("");
    expect(screen.queryByText(/Sugerido por el nombre en Auth/)).toBeNull();
  });

  it("la búsqueda filtra por id o nombre y «Actualizar» pide la lista otra vez", async () => {
    const onActualizar = vi.fn();
    render(
      <ModalRolAuth
        rolAuth={null}
        disponibles={CON_NUEVO}
        onActualizar={onActualizar}
        actualizando={false}
        guardando={false}
        aviso={null}
        onGuardar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    await userEvent.type(
      screen.getByLabelText(/^Buscar rol de Auth/),
      "conductor",
    );
    const combo = screen.getByRole("combobox", { name: /^Rol de Auth/ });
    expect(within(combo).queryByRole("option", { name: /^126 ·/ })).toBeNull();
    expect(
      within(combo).getByRole("option", { name: /^122 ·/ }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Actualizar" }));
    expect(onActualizar).toHaveBeenCalledTimes(1);
  });

  it("la página: «Actualizar» salta la caché del servidor", async () => {
    vi.mocked(RolesAuthService.consultar).mockResolvedValue({
      correspondencias: [OPERATIVOS],
      sinCorrespondencia: [],
    });
    vi.mocked(RolesAuthService.disponibles).mockResolvedValue(CON_NUEVO);

    render(<AdminRolesAuthPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Revisar" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Actualizar" }),
    );

    await waitFor(() =>
      expect(RolesAuthService.disponibles).toHaveBeenLastCalledWith(true),
    );
    expect(RolesAuthService.disponibles).toHaveBeenCalledWith(false);
  });

  it("si la lista falla, la página da el mensaje para el usuario y el alta queda manual", async () => {
    vi.mocked(RolesAuthService.consultar).mockResolvedValue({
      correspondencias: [OPERATIVOS],
      sinCorrespondencia: [],
    });
    vi.mocked(RolesAuthService.disponibles).mockRejectedValue(
      new Error("Network Error"),
    );

    render(<AdminRolesAuthPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "+ Nuevo rol" }),
    );

    expect(await screen.findByText(MOTIVO_SIN_AUTH)).toBeInTheDocument();
    expect(screen.queryByText(/Network Error/)).toBeNull();
    expect(screen.getByLabelText(/^Identificador en Auth/)).toBeInTheDocument();
  });

  it("un id manual sin el prefijo de Transporte no se acepta", async () => {
    vi.mocked(RolesAuthService.verificar).mockResolvedValue({
      estado: "sin-prefijo",
      nombre: "Administrador SIGOC",
    });
    render(
      <ModalRolAuth
        rolAuth={null}
        disponibles={SIN_AUTH}
        onActualizar={vi.fn()}
        actualizando={false}
        guardando={false}
        aviso={null}
        onGuardar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    await userEvent.type(screen.getByLabelText(/^Identificador en Auth/), "40");
    expect(
      await screen.findByText(/no lleva el prefijo de los roles de Transporte/),
    ).toBeInTheDocument();
    expect(screen.getByText("1 error por corregir")).toBeInTheDocument();
  });
});

describe("Aprobadores por departamento en Roles de Auth (2026-11-13)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("el combo del rol del cuadro ofrece los tres Aprobadores y no el genérico", async () => {
    render(
      <ModalRolAuth
        rolAuth={null}
        disponibles={CON_NUEVO}
        onActualizar={vi.fn()}
        actualizando={false}
        guardando={false}
        aviso={null}
        onGuardar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    const rol = await screen.findByLabelText(/^Rol del Cuadro de Colores/);
    await within(rol).findByRole("option", { name: "Aprobador · DMIT · Instrucción" });
    const opciones = within(rol)
      .getAllByRole("option")
      .map((opcion) => opcion.textContent);

    expect(opciones).toEqual(
      expect.arrayContaining([
        "Aprobador · DMIP · Unidad de Operativos",
        "Aprobador · DMIP · Inspecciones Técnicas y Generales",
        "Aprobador · DMIT · Instrucción",
      ]),
    );
    expect(opciones).not.toContain("Aprobador (rol retirado)");
    expect(screen.queryByLabelText(/departamento/i)).toBeNull();
  });

  it("«Sin rol en Auth central» nombra cada Aprobador sin correspondencia por separado", async () => {
    vi.mocked(RolesAuthService.consultar).mockResolvedValue({
      correspondencias: [OPERATIVOS],
      sinCorrespondencia: ["APROBADOR_DMIP_INSPECCIONES", "APROBADOR_DMIT_INSTRUCCION"],
    });
    vi.mocked(RolesAuthService.disponibles).mockResolvedValue(CON_NUEVO);

    render(<AdminRolesAuthPage />);

    expect(
      await screen.findByText(
        "Sin rol en Auth central: Aprobador · DMIP · Inspecciones Técnicas y Generales, Aprobador · DMIT · Instrucción",
      ),
    ).toBeInTheDocument();
  });
});

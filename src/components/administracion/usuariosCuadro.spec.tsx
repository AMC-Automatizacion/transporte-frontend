/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Cuentas del módulo
 * Archivo: usuariosCuadro.spec.tsx
 * Responsabilidad: Verificar las decisiones de la pantalla de cuentas del cuadro.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-19
 *
 * SE PRUEBAN DECISIONES. Ésta es la pantalla que decide quién entra, así que lo que se
 * protege son los avisos que evitan un alta silenciosamente inservible:
 *
 *   1. Una cuenta SIN usuario de Auth se señala en su fila y en la cabecera. Sin eso, el
 *      alta parece correcta y esa persona descubre que no puede entrar cuando lo intenta.
 *   2. Una cuenta SIN ficha se señala también: no recibirá órdenes de servicio. Le pasó a
 *      `ffnavarrete`, y el fallo apareció al intentar descargar una orden.
 *   3. Elegir un rol que no tiene camino desde Auth avisa, pero NO bloquea: puede ser un
 *      alta anticipada a que Auth cree el rol.
 *   4. El correo no se edita: es la llave natural de la cuenta.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * EL NOMBRE LEGIBLE LLEGA COMO PROPIEDAD y aquí se devuelve el código tal cual.
 *
 * Lo que estas pruebas fijan es la tabla, no el catálogo: cómo se llama cada rol lo dice
 * el servidor desde el 2026-09-01 y tiene su propia prueba en el backend. Un doble que
 * tradujera aquí estaría probando su propia traducción.
 */

import ModalUsuario from "./ModalUsuario.tsx";
import TablaUsuarios from "./TablaUsuarios.tsx";
import AdminUsuariosPage from "../../pages/AdminUsuariosPage.tsx";
import { PersonalService } from "../../services/personal.service.ts";
import type { FilaDirectorio } from "../../interfaces/DirectorioAuth.ts";
import type { UsuarioCuadro } from "../../interfaces/UsuarioCuadro.ts";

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

vi.mock("../../services/usuariosCuadro.service.ts", () => ({
  UsuariosCuadroService: {
    listar: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    desactivar: vi.fn(),
  },
}));

vi.mock("../../services/personal.service.ts", () => ({
  PersonalService: { consultarDirectorio: vi.fn() },
}));
vi.mock("../../services/rolesAuth.service.ts", () => ({
  RolesAuthService: { consultar: vi.fn() },
}));

import { UsuariosCuadroService } from "../../services/usuariosCuadro.service.ts";
import { RolesAuthService } from "../../services/rolesAuth.service.ts";

const COMPLETA: UsuarioCuadro = {
  id: 8,
  correo: "daniela.salazar@quito.gob.ec",
  nombre: "Salazar Villavicencio Daniela Shantale",
  roles: ["FUNCIONARIO"],
  identificadorAd: "dssalazar",
  funcionario: {
    cedula: "1719446302",
    nombreCompleto: "SALAZAR VILLAVICENCIO DANIELA SHANTALE",
  },
  activo: true,
};

const SIN_ENLACES: UsuarioCuadro = {
  id: 5,
  correo: "franklin.navarrete@quito.gob.ec",
  nombre: "Navarrete Jungal Franklin Fernando",
  roles: ["DMIP_OPERATIVOS"],
  identificadorAd: null,
  funcionario: null,
  activo: true,
};

describe("Cuentas del cuadro", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(RolesAuthService.consultar).mockResolvedValue({
      correspondencias: [],
      sinCorrespondencia: [],
    });
  });

  describe("la tabla", () => {
    it("señala en la fila que sin usuario de Auth no se puede entrar", () => {
      render(
        <TablaUsuarios
        nombreDe={(rol) => rol}
          usuarios={[SIN_ENLACES]}
          cargando={false}
          procesando={false}
          onEditar={vi.fn()}
          onDesactivar={vi.fn()}
        />,
      );

      expect(screen.getByText("Sin usuario: no puede entrar")).toBeInTheDocument();
    });

    it("señala en la fila que sin ficha no se reciben órdenes", () => {
      render(
        <TablaUsuarios
        nombreDe={(rol) => rol}
          usuarios={[SIN_ENLACES]}
          cargando={false}
          procesando={false}
          onEditar={vi.fn()}
          onDesactivar={vi.fn()}
        />,
      );

      expect(screen.getByText("Sin ficha: no recibe órdenes")).toBeInTheDocument();
    });

    it("no señala nada cuando la cuenta está completa", () => {
      render(
        <TablaUsuarios
        nombreDe={(rol) => rol}
          usuarios={[COMPLETA]}
          cargando={false}
          procesando={false}
          onEditar={vi.fn()}
          onDesactivar={vi.fn()}
        />,
      );

      expect(screen.queryByText("Sin usuario: no puede entrar")).toBeNull();
      expect(screen.queryByText("Sin ficha: no recibe órdenes")).toBeNull();
      expect(screen.getByText("dssalazar")).toBeInTheDocument();
    });
  });

  describe("el modal", () => {
    it("al editar, el correo no es un campo", () => {
      render(
        <ModalUsuario
          usuario={COMPLETA}
          guardando={false}
          aviso={null}
          rolesSinAcceso={[]}
          onGuardar={vi.fn()}
          onCancelar={vi.fn()}
        />,
      );

      expect(screen.queryByLabelText("Correo institucional")).toBeNull();
      expect(
        screen.getByText("daniela.salazar@quito.gob.ec"),
      ).toBeInTheDocument();
    });

    /** Avisa, pero deja guardar: puede ser un alta anticipada. */
    it("avisa si el rol elegido no tiene camino desde Auth, sin bloquear", () => {
      render(
        <ModalUsuario
          usuario={COMPLETA}
          guardando={false}
          aviso={null}
          rolesSinAcceso={["FUNCIONARIO"]}
          onGuardar={vi.fn()}
          onCancelar={vi.fn()}
        />,
      );

      expect(
        screen.getByText(/no tiene ningún rol de Transporte en Auth central/),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled();
    });

    it("muestra el rechazo del servidor tal cual", () => {
      const delServidor =
        "El usuario de Auth «ffnavarrete» ya está asignado a la cuenta de Navarrete Jungal Franklin Fernando.";

      render(
        <ModalUsuario
          usuario={null}
          guardando={false}
          aviso={delServidor}
          rolesSinAcceso={[]}
          onGuardar={vi.fn()}
          onCancelar={vi.fn()}
        />,
      );

      expect(screen.getByText(delServidor)).toBeInTheDocument();
    });

    it("envía la cédula vacía como nula, que es una respuesta válida", async () => {
      const alGuardar = vi.fn();

      render(
        <ModalUsuario
          usuario={null}
          guardando={false}
          aviso={null}
          rolesSinAcceso={[]}
          onGuardar={alGuardar}
          onCancelar={vi.fn()}
        />,
      );

      await userEvent.type(
        screen.getByLabelText("Correo institucional"),
        "nueva@quito.gob.ec",
      );
      await userEvent.type(screen.getByLabelText("Nombre completo"), "Persona");

      /*
        HAY QUE ELEGIR UN ROL, Y ANTES NO HACÍA FALTA. Cambió el 2026-09-01.

        El formulario nacía con `DMIP_OPERATIVOS` marcado —el único rol que quedaba escrito
        en esta pantalla— así que se podía guardar sin tocar la lista. Ahora nace vacío y
        `puedeGuardar` exige al menos uno, que es lo que el servidor también exige.
      */
      await userEvent.click(await screen.findByLabelText("DAF · Transportes"));

      await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

      expect(alGuardar).toHaveBeenCalledWith(
        expect.objectContaining({ funcionarioCedula: null }),
      );
    });
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════════
   * VARIOS ROLES A LA VEZ · lo acordado con el negocio el 2026-08-19.
   *
   * Una persona puede tener de uno a los seis roles de Transporte, y ve la UNIÓN de los
   * formularios de todos. Estas cuatro pruebas protegen lo que de romperse dejaría el
   * alta inservible sin dar ningún error.
   * ═══════════════════════════════════════════════════════════════════════════
   */
  describe("varios roles a la vez", () => {
    const DOS_ROLES: UsuarioCuadro = {
      ...COMPLETA,
      roles: ["DAF", "DMIP_OPERATIVOS"],
    };

    it("la tabla muestra todos los roles, no solo el primero", () => {
      render(
        <TablaUsuarios
        nombreDe={(rol) => rol}
          usuarios={[DOS_ROLES]}
          cargando={false}
          procesando={false}
          onEditar={vi.fn()}
          onDesactivar={vi.fn()}
        />,
      );

      /*
        SE AFIRMAN LOS CÓDIGOS Y NO LOS NOMBRES, porque el doble de `nombreDe` devuelve el
        código tal cual. Lo que esta prueba fija es que la tabla pinte **todos** los roles
        de la cuenta y no solo el primero; cómo se llama cada uno lo decide el catálogo del
        servidor y tiene su propia prueba allí.
      */
      expect(screen.getByText("DAF")).toBeInTheDocument();
      expect(screen.getByText("DMIP_OPERATIVOS")).toBeInTheDocument();
    });

    it("el modal llega con los roles de la cuenta ya marcados", () => {
      render(
        <ModalUsuario
          usuario={DOS_ROLES}
          guardando={false}
          aviso={null}
          rolesSinAcceso={[]}
          onGuardar={vi.fn()}
          onCancelar={vi.fn()}
        />,
      );

      expect(screen.getByLabelText("DAF · Transportes")).toBeChecked();
      expect(screen.getByLabelText("DMIP · Unidad de Operativos")).toBeChecked();
      expect(screen.getByLabelText("Dirección")).not.toBeChecked();
    });

    it("se pueden marcar varios y se envían todos", async () => {
      const alGuardar = vi.fn();

      render(
        <ModalUsuario
          usuario={DOS_ROLES}
          guardando={false}
          aviso={null}
          rolesSinAcceso={[]}
          onGuardar={alGuardar}
          onCancelar={vi.fn()}
        />,
      );

      await userEvent.click(screen.getByLabelText("Dirección"));
      await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

      expect(alGuardar).toHaveBeenCalledWith(
        expect.objectContaining({
          roles: expect.arrayContaining(["DAF", "DMIP_OPERATIVOS", "DIRECTOR"]),
        }),
      );
    });

    /**
     * SIN NINGUNO NO SE GUARDA. El servidor también lo rechaza, pero dejar pulsar y
     * mostrar el error después haría que el administrador creyera que es un fallo del
     * sistema, en vez de una elección que le falta.
     */
    it("no deja guardar sin ningún rol, y dice por qué", async () => {
      const alGuardar = vi.fn();

      render(
        <ModalUsuario
          usuario={DOS_ROLES}
          guardando={false}
          aviso={null}
          rolesSinAcceso={[]}
          onGuardar={alGuardar}
          onCancelar={vi.fn()}
        />,
      );

      await userEvent.click(screen.getByLabelText("DAF · Transportes"));
      await userEvent.click(screen.getByLabelText("DMIP · Unidad de Operativos"));

      expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
      expect(
        screen.getByText(/entraría y no podría hacer nada/),
      ).toBeInTheDocument();
      expect(alGuardar).not.toHaveBeenCalled();
    });
  });

  describe("la pantalla", () => {
    it("avisa en la cabecera cuántas cuentas activas no pueden entrar", async () => {
      vi.mocked(UsuariosCuadroService.listar).mockResolvedValue([
        SIN_ENLACES,
        COMPLETA,
      ]);

      render(<AdminUsuariosPage />);

      expect(
        await screen.findByText(
          /Hay una cuenta activa sin usuario de Auth central/,
        ),
      ).toBeInTheDocument();
    });

    it("no avisa cuando todas pueden entrar", async () => {
      vi.mocked(UsuariosCuadroService.listar).mockResolvedValue([COMPLETA]);

      render(<AdminUsuariosPage />);

      await screen.findByText("dssalazar");
      expect(screen.queryByText(/sin usuario de Auth central/)).toBeNull();
    });

    /**
     * El panorama de roles solo alimenta un aviso del modal. Si esa consulta falla, la
     * pantalla debe seguir administrando cuentas: es lo que de verdad hace falta.
     */
    it("sigue funcionando aunque falle la consulta de roles de Auth", async () => {
      vi.mocked(UsuariosCuadroService.listar).mockResolvedValue([COMPLETA]);
      vi.mocked(RolesAuthService.consultar).mockRejectedValue(
        new Error("Auth no responde"),
      );

      render(<AdminUsuariosPage />);

      expect(await screen.findByText("dssalazar")).toBeInTheDocument();
    });
  });
});

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL ALTA EMPIEZA EN EL DIRECTORIO DE AUTH. 2026-09-01.
 *
 * Hasta hoy el usuario de Auth se tecleaba. Es la llave del canje —`usua_identificador_ad`
 * **es** el `username` de Auth— y el servidor nunca lo contrasta contra Auth: solo
 * comprueba que no lo ocupe otra cuenta local. Un usuario mal escrito producía una cuenta
 * que se guardaba sin problema y **no podía entrar**, y el fallo aparecía días después.
 *
 * Y LO QUE MÁS IMPORTA VIGILAR ES LA SALIDA MANUAL. `CLAUDE.md` §7 exige que el maestro se
 * siga administrando aunque Auth no responda; ahora que el alta empieza en el directorio,
 * esa exigencia vive en un solo botón. Si desaparece, la regla se rompe sin que nada falle.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
describe("el alta de una cuenta empieza en el directorio", () => {
  const persona = (parcial: Partial<FilaDirectorio> = {}): FilaDirectorio => ({
    authId: 501,
    cedula: "1712345678",
    nombre: "PEREZ LOPEZ JUAN CARLOS",
    usuario: "jcperez",
    correo: "jcperez@quito.gob.ec",
    dependencia: "DMIP",
    roles: ["(Cuadro de Colores) Administrador"],
    inspector: null,
    ficha: null,
    cuenta: null,
    ...parcial,
  });

  const conDirectorio = async (personas: FilaDirectorio[]) => {
    vi.mocked(UsuariosCuadroService.listar).mockResolvedValue([]);
    vi.mocked(PersonalService.consultarDirectorio).mockResolvedValue({
      disponible: true,
      motivo: null,
      personas,
    });

    render(<AdminUsuariosPage />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Nueva cuenta" }),
    );
  };

  it("«Nueva cuenta» abre el directorio, no el formulario en blanco", async () => {
    await conDirectorio([persona()]);

    expect(
      await screen.findByText("Elegir del directorio de Auth central"),
    ).toBeInTheDocument();
  });

  /**
   * ES LA QUE DISCRIMINA, y la razón de todo el cambio: el usuario de Auth llega **de
   * Auth**, no del teclado. Con él llegan el correo y el nombre, que son los otros dos
   * campos que se copiaban a mano de otra pantalla.
   */
  it("elegir a alguien precarga su usuario de Auth, correo y nombre", async () => {
    await conDirectorio([persona()]);

    await userEvent.click(
      await screen.findByRole("button", { name: "Crear cuenta" }),
    );

    expect(screen.getByDisplayValue("jcperez")).toBeInTheDocument();
    expect(screen.getByDisplayValue("jcperez@quito.gob.ec")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("PEREZ LOPEZ JUAN CARLOS"),
    ).toBeInTheDocument();
  });

  /** Quien ya tiene cuenta no ofrece crear otra: el choque saltaría al enviar. */
  it("a quien ya tiene cuenta no se le ofrece crearla", async () => {
    await conDirectorio([
      persona({ cuenta: { id: 3, roles: ["DIRECTOR"], activo: true } }),
    ]);

    // El filtro nace activado, así que quien ya la tiene ni siquiera se lista.
    expect(
      await screen.findByText(/ya tienen cuenta/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Crear cuenta" })).toBeNull();
  });

  /**
   * LA SALIDA MANUAL SIGUE ESTANDO CON AUTH CAÍDO. Sin ella, dar de alta una cuenta
   * pasaría a depender de que Auth conteste, y `POST /administracion/usuarios` no toca
   * Auth por ningún lado.
   */
  it("con Auth caído lo dice y deja registrar a mano igual", async () => {
    vi.mocked(UsuariosCuadroService.listar).mockResolvedValue([]);
    vi.mocked(PersonalService.consultarDirectorio).mockResolvedValue({
      disponible: false,
      motivo: "Auth central no respondió. Vuelva a intentarlo en unos minutos.",
      personas: [],
    });

    render(<AdminUsuariosPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Nueva cuenta" }),
    );

    expect(
      await screen.findByText(/Auth central no respondió/),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Registrar a mano" }),
    );

    // El formulario se abre en blanco: el alta no depende de Auth.
    expect(screen.getByLabelText(/Correo/)).toHaveValue("");
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * LA CÉDULA NO SE PRECARGA A QUIEN NO TIENE FICHA. Corregido el 2026-09-01.
   *
   * Es el defecto que apareció al estrenar el alta desde el directorio. Ese campo no es
   * un dato de la persona: es el **enlace a una ficha de `t_funcionario`**, que el
   * servidor resuelve por cédula. Precargarlo con la cédula de Auth sin mirar si la ficha
   * existe hacía que el alta de cualquiera no fichado —la mayoría del directorio— muriera
   * con «No hay ninguna ficha de personal con la cédula…».
   *
   * Y ese rechazo era correcto: quien administra o dirige **no sale a operativos**. Lo que
   * estaba mal era proponer un enlace inexistente.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  describe("la cédula enlaza una ficha, no describe a la persona", () => {
    it("quien no tiene ficha llega sin cédula, y se explica", async () => {
      await conDirectorio([persona({ ficha: null })]);

      await userEvent.click(
        await screen.findByRole("button", { name: "Crear cuenta" }),
      );

      expect(
        screen.getByLabelText("Cédula de la ficha de personal"),
      ).toHaveValue("");
      expect(screen.getByText(/no tiene ficha de personal/)).toBeInTheDocument();
    });

    /**
     * ES LA QUE DISCRIMINA. La anterior pasaría con una precarga que nunca trajera la
     * cédula; ésta exige que sí la traiga cuando hay ficha a la que enlazar, que es el
     * caso en que ahorra teclear y evita equivocarse de persona.
     */
    it("y quien sí la tiene llega con ella puesta", async () => {
      await conDirectorio([
        persona({
          ficha: {
            id: 7,
            apellidos: "PEREZ LOPEZ",
            nombres: "JUAN CARLOS",
            area: "GENERAL",
            tipoContrato: "NOMBRAMIENTO",
            activo: true,
          },
        }),
      ]);

      // Quien ya tiene ficha no se lista con el filtro puesto: se quita para verlo.
      await userEvent.click(
        screen.getByLabelText("Solo quienes no tienen cuenta"),
      );
      await userEvent.click(
        await screen.findByRole("button", { name: "Crear cuenta" }),
      );

      expect(
        screen.getByLabelText("Cédula de la ficha de personal"),
      ).toHaveValue("1712345678");
      expect(screen.queryByText(/no tiene ficha de personal/)).toBeNull();
    });
  });

});

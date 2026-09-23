/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Cuentas del módulo
 * Archivo: ModalUsuario.tsx
 * Responsabilidad: Dar de alta o editar una cuenta del Cuadro de Colores.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-19
 *
 * EL CORREO NO SE EDITA. Es la llave natural de la cuenta —con la que se sembraban antes
 * de retirar la semilla— y cambiarlo no sería corregir esta cuenta, sería crear otra. Al
 * editar se muestra como `badge badge-ghost badge-sm`, no como campo deshabilitado
 * (regla 5 de CLAUDE.md: los campos calculados no son campos).
 *
 * LA FICHA SE ENLAZA POR CÉDULA, no por un identificador interno. Quien da de alta a una
 * persona conoce su cédula; el `func_id` no lo conoce nadie. Cuando se pedía el número se
 * olvidaba, y el fallo aparecía después: `ffnavarrete` quedó sin ficha y P-06 le
 * respondía que su usuario no tenía ficha asociada.
 *
 * DEJAR LA CÉDULA VACÍA ES UNA RESPUESTA VÁLIDA y se dice en la propia etiqueta: Dirección
 * y administración no salen a operativos y no reciben órdenes de servicio. Sin ese aviso,
 * el siguiente administrador «completaría» el campo con lo que fuera.
 */

import { useState, type FC } from "react";

import MarcoModal from "../common/MarcoModal.tsx";

import type { RolDepartamental } from "../../config/env.ts";
import type { UsuarioCuadro } from "../../interfaces/UsuarioCuadro.ts";
import { useCatalogoRoles } from "../../hooks/useCatalogoRoles.ts";


type DatosGuardar = {
  correo: string;
  nombre: string;
  roles: RolDepartamental[];
  identificadorAd: string | null;
  funcionarioCedula: string | null;
  activo: boolean;
};

/**
 * Lo que Auth sabe de la persona elegida en el directorio. 2026-09-01.
 *
 * TODO EDITABLE, incluido el usuario de Auth. El nombre llega en un solo campo y se parte
 * por heurística —las dos primeras palabras son los apellidos—, así que puede salir mal
 * con un apellido compuesto; quien da de alta lo confirma mirándolo. Es el mismo criterio
 * que P-07 aplica a la ficha.
 *
 * LOS ROLES NO VIENEN DE AQUÍ. Auth los entrega como cadenas de otro subsistema
 * —«(Cuadro de Colores) Administrador»— y traducirlas a `RolDepartamental` sería adivinar.
 * Quien administra los elige, que es de lo que trata esta pantalla.
 */
export type PrecargaCuenta = {
  identificadorAd: string;
  correo: string;
  nombre: string;
  cedula: string;
};

type ModalUsuarioProps = {
  /** `null` al dar de alta; la cuenta al editar. */
  usuario: UsuarioCuadro | null;
  /** Lo que Auth sabe, si el alta nació en el directorio. */
  precarga?: PrecargaCuenta | null;
  guardando: boolean;
  /** Rechazo del servidor. Se muestra tal cual (regla 7). */
  aviso: string | null;
  /** Roles que no tienen rol activo en Auth: quien los reciba no podrá entrar. */
  rolesSinAcceso: RolDepartamental[];
  onGuardar: (datos: DatosGuardar) => void;
  onCancelar: () => void;
};

const ModalUsuario: FC<ModalUsuarioProps> = ({
  usuario,
  precarga = null,
  guardando,
  aviso,
  rolesSinAcceso,
  onGuardar,
  onCancelar,
}) => {
  const { asignables, nombreDe } = useCatalogoRoles();

  const esAlta = usuario === null;

  const [correo, setCorreo] = useState(usuario?.correo ?? precarga?.correo ?? "");
  const [nombre, setNombre] = useState(usuario?.nombre ?? precarga?.nombre ?? "");
  /*
    ═══════════════════════════════════════════════════════════════════════════════
    NACE SIN NINGÚN ROL, Y ANTES NACÍA CON `DMIP_OPERATIVOS`. 2026-09-01.

    Aquel valor por omisión era el único rol escrito en esta pantalla, y proponía uno
    concreto por el mero hecho de ser el primero de una lista: toda cuenta nueva nacía
    ofreciendo DMIP Operativos, acertara o no.

    No hace falta sustituirlo por otro. `puedeGuardar` ya exige al menos un rol y el
    servidor rechaza el alta sin ninguno, así que quien da de alta **elige**, que es de lo
    que trata esta pantalla.
    ═══════════════════════════════════════════════════════════════════════════════
  */
  const [roles, setRoles] = useState<RolDepartamental[]>(usuario?.roles ?? []);
  const [identificadorAd, setIdentificadorAd] = useState(
    usuario?.identificadorAd ?? precarga?.identificadorAd ?? "",
  );
  const [cedula, setCedula] = useState(
    usuario?.funcionario?.cedula ?? precarga?.cedula ?? "",
  );
  const [activo, setActivo] = useState(usuario?.activo ?? true);

  // SIN NINGÚN ROL NO SE PUEDE GUARDAR. El servidor también lo rechaza, pero aquí el
  // botón deshabilitado explica el porqué antes de intentarlo.
  const puedeGuardar =
    nombre.trim().length > 0 &&
    roles.length > 0 &&
    (esAlta ? correo.trim().length > 0 : true);

  /** Los roles elegidos que no tienen camino desde Auth: quien los reciba no entrará. */
  const elegidosSinAcceso = roles.filter((rol) => rolesSinAcceso.includes(rol));

  const alternar = (rol: RolDepartamental) =>
    setRoles((actuales) =>
      actuales.includes(rol)
        ? actuales.filter((otro) => otro !== rol)
        : [...actuales, rol],
    );

  return (
    <MarcoModal
      abierto
      etiqueta={esAlta ? "Nueva cuenta" : `Cuenta de ${usuario.nombre}`}
      /*
        `2xl` y no `lg`: la lista de roles crece a medida que se crean roles nuevos, y el
        ancho extra deja repartirla en dos columnas (abajo) para que no se estire tanto. No
        se sube a `4xl`: `MarcoModal` lo reserva para ventanas de LISTA, no de captura —a ese
        ancho un formulario devuelve líneas de 200 caracteres (regla 14)—.
      */
      ancho="2xl"
      onCerrar={guardando ? undefined : onCancelar}
      /*
        CABECERA INSTITUCIONAL, como el resto de los modales (p. ej. `ModalFuncionario`).
        Antes esta ventana no pasaba `titulo`: tarjeta blanca plana con el título repetido
        en un `<h3>` del cuerpo. Ahora se reconoce como las demás.
      */
      antetitulo="Cuenta de acceso"
      titulo={esAlta ? "Nueva cuenta" : `Editar cuenta de ${usuario.nombre}`}
      /*
        LOS BOTONES VAN AL PIE PERSISTENTE. Esta ventana es la más alta —nueve roles más
        cuatro campos con su ayuda—, así que su desplazamiento escondía «Guardar» bajo el
        pliegue. En el pie quedan siempre a la vista (ver `MarcoModal`, prop `pie`).
      */
      pie={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCancelar}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              onGuardar({
                correo: correo.trim(),
                nombre: nombre.trim(),
                roles,
                identificadorAd: identificadorAd.trim() || null,
                funcionarioCedula: cedula.trim() || null,
                activo,
              })
            }
            disabled={guardando || !puedeGuardar}
          >
            {guardando ? (
              <>
                <span
                  className="loading loading-spinner loading-sm"
                  aria-hidden="true"
                />
                Guardando…
              </>
            ) : (
              "Guardar"
            )}
          </button>
        </div>
      }
    >
        <p className="mb-4 text-xs text-base-content/70">
          Quién entra al Cuadro de Colores y con qué rol. Auth central acredita la
          identidad; esta cuenta decide el perfil dentro del módulo.
        </p>

        {aviso && (
          <div
            className="alert alert-error mb-4"
            role="alert"
          >
            <span>{aviso}</span>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <div className="form-control w-full">
            <label
              className="label"
              htmlFor="usuario-correo"
            >
              <span className="label-text">Correo institucional</span>
            </label>
            {esAlta ? (
              <input
                id="usuario-correo"
                type="email"
                maxLength={160}
                className="input input-bordered input-sm w-full"
                value={correo}
                onChange={(evento) => setCorreo(evento.target.value)}
                disabled={guardando}
                placeholder="nombre.apellido@quito.gob.ec"
              />
            ) : (
              // Llave natural de la cuenta: no se edita. `min-w-0` + `truncate` para que
              // un correo largo se recorte dentro de la columna del modal en vez de
              // estirar el distintivo; el valor completo queda en el `title`.
              <span
                className="badge badge-ghost badge-sm min-w-0 max-w-full"
                title={usuario.correo}
              >
                <span className="min-w-0 truncate">{usuario.correo}</span>
              </span>
            )}
          </div>

          <div className="form-control w-full">
            <label
              className="label"
              htmlFor="usuario-nombre"
            >
              <span className="label-text">Nombre completo</span>
            </label>
            <input
              id="usuario-nombre"
              type="text"
              maxLength={160}
              className="input input-bordered input-sm w-full"
              value={nombre}
              onChange={(evento) => setNombre(evento.target.value)}
              disabled={guardando}
              placeholder="Apellidos Nombres"
            />
            {/* `<p>` y no `<span className="label">`: `.label` es `white-space: nowrap`
                y desbordaba estas líneas largas. */}
            <p className="mt-1 text-xs text-base-content/70">
              Es el nombre que se muestra en la barra superior. Auth no lo
              envía, así que se escribe aquí.
            </p>
          </div>

          {/* CASILLAS Y NO UN <select multiple>: con selección múltiple nativa hacen
              falta Ctrl+clic y se pierde lo elegido por descuido. Misma razón por la que
              el proyecto usa SelectorTokens en los catálogos. */}
          <fieldset className="form-control w-full">
            <legend className="label">
              <span className="label-text">Roles en el cuadro</span>
            </legend>

            {/* DOS COLUMNAS desde `sm`: con el ancho `2xl` la lista de roles se reparte en
                dos y crece a lo ancho antes que a lo alto. En móvil vuelve a una sola. */}
            <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
              {asignables.map((codigo) => (
                <label
                  key={codigo}
                  className="label cursor-pointer justify-start gap-3 py-1"
                >
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm shrink-0"
                    checked={roles.includes(codigo)}
                    onChange={() => alternar(codigo)}
                    disabled={guardando}
                  />
                  {/* `.label` es `white-space: nowrap`: un nombre de rol largo —«DMIP ·
                      Inspecciones Técnicas y Administración DMIP»— se salía de la ventana.
                      `whitespace-normal min-w-0` deja que la etiqueta envuelva. */}
                  <span className="label-text min-w-0 whitespace-normal">
                    {nombreDe(codigo)}
                  </span>
                </label>
              ))}
            </div>

            <p className="mt-1 text-xs text-base-content/70">
              Puede elegir varios: esta persona verá la unión de los
              formularios de todos ellos.
            </p>

            {roles.length === 0 && (
              <div
                className="alert alert-error mt-2"
                role="alert"
              >
                <span className="text-xs">
                  Elija al menos uno. Sin ningún rol, esta persona entraría y no
                  podría hacer nada.
                </span>
              </div>
            )}

            {/* Aviso, no bloqueo: puede ser un alta anticipada a que Auth cree el rol. */}
            {elegidosSinAcceso.length > 0 && (
              <div
                className="alert alert-warning mt-2"
                role="alert"
              >
                <span className="text-xs">
                  {elegidosSinAcceso.map((rol) => nombreDe(rol)).join(", ")} no
                  tiene ningún rol de Transporte en Auth central. Si es el único
                  que le asigna, esta persona no podrá entrar hasta que se cree
                  allí y se registre en Roles de Auth central.
                </span>
              </div>
            )}
          </fieldset>

          <div className="form-control w-full">
            <label
              className="label"
              htmlFor="usuario-auth"
            >
              <span className="label-text">Usuario de Auth central</span>
            </label>
            <input
              id="usuario-auth"
              type="text"
              maxLength={120}
              className="input input-bordered input-sm w-full"
              value={identificadorAd}
              onChange={(evento) => setIdentificadorAd(evento.target.value)}
              disabled={guardando}
              placeholder="ffnavarrete"
            />
            <p className="mt-1 text-xs text-base-content/70">
              Es la llave del ingreso: el canje busca esta cuenta por ese
              usuario. Si queda vacío, esta persona no podrá entrar.
            </p>
          </div>

          <div className="form-control w-full">
            <label
              className="label"
              htmlFor="usuario-cedula"
            >
              <span className="label-text">Cédula de la ficha de personal</span>
            </label>
            <input
              id="usuario-cedula"
              type="text"
              maxLength={10}
              className="input input-bordered input-sm w-full"
              value={cedula}
              onChange={(evento) => setCedula(evento.target.value)}
              disabled={guardando}
              placeholder="0000000000"
            />
            <p className="mt-1 text-xs text-base-content/70">
              Enlaza con el maestro de personal para que reciba sus órdenes de
              servicio. Déjelo vacío si esta persona no sale a operativos:
              Dirección y administración no reciben ninguna.
            </p>

            {/*
              ═══════════════════════════════════════════════════════════════════
              SE DICE POR QUÉ LLEGÓ VACÍA, y no es un adorno. 2026-09-01.

              El alta que nace del directorio trae el correo y el nombre escritos, así
              que un campo en blanco entre ellos se lee como un olvido de la precarga.
              Quien administra escribiría la cédula que ve en Auth «para completarlo»,
              y el servidor la rechazaría: no hay ficha con esa cédula.

              El rechazo sería correcto —quien administra o dirige no sale a operativos
              y no tiene por qué estar fichado—, pero llegaría después de intentarlo.
              Esto lo dice antes.
              ═══════════════════════════════════════════════════════════════════
            */}
            {precarga !== null && cedula === "" && (
              <div
                className="alert alert-info mt-2"
                role="status"
              >
                <span className="text-xs">
                  Esta persona <strong>no tiene ficha de personal</strong> en el
                  sistema, así que no hay ninguna a la que enlazar. Puede crear la
                  cuenta igualmente. Si debiera salir a operativos, regístrela
                  primero en «Personal y disponibilidad».
                </span>
              </div>
            )}
          </div>

          {!esAlta && (
            <div className="form-control w-full">
              <label className="label cursor-pointer justify-start gap-3">
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={activo}
                  onChange={(evento) => setActivo(evento.target.checked)}
                  disabled={guardando}
                />
                <span className="label-text">Cuenta activa</span>
              </label>
            </div>
          )}
        </div>
    </MarcoModal>
  );
};

export default ModalUsuario;

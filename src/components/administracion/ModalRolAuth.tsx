/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Roles de Auth central
 * Archivo: ModalRolAuth.tsx
 * Responsabilidad: Dar de alta o editar una correspondencia con un rol de Auth central.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-19 · cajón estándar 2026-10-15 · roles leídos de Auth 2026-11-12 · API 2026-11-13
 *
 * EL ROL SE ELIGE DE AUTH, NO SE COPIA A MANO (2026-11-12, prototipo «Roles de Auth»). El alta
 * ofrece un combo con los roles de Transporte que Auth tiene y que aquí aún no tienen
 * correspondencia («126 · Transporte - Aprobador Operativos»; el API de Auth no da la fecha de
 * creación); al elegir uno, «Nombre en Auth» se llena solo y no se edita, y el rol del cuadro se
 * sugiere por el nombre. «Actualizar» vuelve a pedir la lista sin esperar la caché de 60 s del
 * servidor. Antes se tecleaban id y nombre, y nada impedía apuntar al id de otro módulo.
 *
 * EL INGRESO MANUAL QUEDA, verificado. «Ingresar id manualmente» (o Auth sin leer: no respondió
 * o rechazó el token) pide el número y pregunta al servidor qué es: ya registrado,
 * inexistente o de otro módulo se dice bajo el campo y apaga Guardar («1 error por corregir»).
 * Sin Auth no se puede comprobar: se avisa, el nombre se escribe y el servidor decide.
 *
 * CADA APROBADOR TRAE SU DEPARTAMENTO (2026-11-13). El combo ofrece los tres Aprobadores como
 * cualquier otro rol del catálogo; elegido uno, un aviso dice qué jornada aprobará. No hay
 * departamento que elegir aparte.
 *
 * EL IDENTIFICADOR NO SE EDITA al editar: cambiarlo apuntaría a otro rol distinto. Se muestra
 * como `badge badge-ghost badge-sm` porque es un valor calculado, no un campo (regla 5).
 *
 * LO QUE ESTA PANTALLA NO PUEDE HACER, y se dice en ella: crear un rol NUEVO del Cuadro de
 * Colores. Solo declara a cuál de los que ya existen corresponde un rol de Auth.
 */

import { useEffect, useMemo, useState, type FC } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Boton from "../common/Boton.tsx";
import CampoDrawer from "../common/CampoDrawer.tsx";
import DrawerLateral from "../common/DrawerLateral.tsx";
import SeccionDrawer from "../common/SeccionDrawer.tsx";

import type { RolDepartamental } from "../../config/env.ts";
import type {
  RolAuth,
  RolesDisponiblesAuth,
  VerificacionIdAuth,
} from "../../interfaces/RolAuth.ts";
import { useCatalogoRoles } from "../../hooks/useCatalogoRoles.ts";
import { RolesAuthService } from "../../services/rolesAuth.service.ts";
import {
  estadoPieDrawer,
  motivoSinCambios,
} from "../../utils/estadoPieDrawer.util.ts";
import {
  filtrarDisponibles,
  mensajeVerificacion,
  sugerirRolDelCuadro,
  textoRolDisponible,
} from "../../utils/rolesAuth.util.ts";

/** Los datos que el cajón entrega a la página. */
export type DatosRolAuth = {
  idAuth: number;
  nombreAuth: string;
  rol: RolDepartamental;
  activo: boolean;
};

type ModalRolAuthProps = {
  /** `null` al dar de alta; la fila al editar. */
  rolAuth: RolAuth | null;
  /** Los roles de Transporte en Auth sin correspondencia; `null` mientras se consultan. */
  disponibles: RolesDisponiblesAuth | null;
  /** Vuelve a pedir la lista a Auth (botón «Actualizar»). */
  onActualizar: () => void;
  actualizando: boolean;
  guardando: boolean;
  /** Rechazo del servidor. Se muestra tal cual (regla 7). */
  aviso: string | null;
  onGuardar: (datos: DatosRolAuth) => void;
  onCancelar: () => void;
};

const ModalRolAuth: FC<ModalRolAuthProps> = ({
  rolAuth,
  disponibles,
  onActualizar,
  actualizando,
  guardando,
  aviso,
  onGuardar,
  onCancelar,
}) => {
  const { asignables, departamentoQueAprueba, nombreDe } = useCatalogoRoles();

  const esAlta = rolAuth === null;
  const authLegible = disponibles?.disponible === true;

  /** Ingreso manual del id: pedido, o forzado porque Auth no se pudo leer. */
  const [manualPedido, setManualPedido] = useState(false);
  const manual =
    esAlta && (manualPedido || (disponibles !== null && !authLegible));

  const [busqueda, setBusqueda] = useState("");
  const [elegidoId, setElegidoId] = useState<number | null>(null);

  const [idAuth, setIdAuth] = useState(rolAuth ? String(rolAuth.idAuth) : "");
  const [nombreEscrito, setNombreEscrito] = useState(rolAuth?.nombreAuth ?? "");
  /** El veredicto del servidor, con el id al que responde: uno viejo no vale para otro número. */
  const [verificado, setVerificado] = useState<{
    id: number;
    resultado: VerificacionIdAuth | null;
  } | null>(null);

  /*
    NACE SIN ROL ELEGIDO (2026-09-01). Una correspondencia mal apuntada no falla al guardarse:
    falla el día que alguien entra con ese rol de Auth y recibe un perfil que no le toca.
  */
  const [rol, setRol] = useState<RolDepartamental | "">(rolAuth?.rol ?? "");
  /** El rol del cuadro lo propuso el nombre de Auth; se dice junto al campo. */
  const [sugerido, setSugerido] = useState(false);
  const [activo, setActivo] = useState(rolAuth?.activo ?? true);
  /** Tras el primer intento de guardar, lo que falta se dice en rojo. */
  const [intentado, setIntentado] = useState(false);

  const identificador = Number(idAuth);
  const identificadorValido =
    Number.isInteger(identificador) && identificador > 0;

  // El id escrito a mano se verifica contra el servidor 400 ms después de dejar de teclear.
  useEffect(() => {
    if (!manual || !identificadorValido) return undefined;
    let vigente = true;
    const espera = window.setTimeout(() => {
      RolesAuthService.verificar(identificador)
        .then((resultado) => {
          if (vigente) setVerificado({ id: identificador, resultado });
        })
        .catch(() => {
          // Si la verificación falla, no bloquea: decide el servidor al guardar.
          if (vigente) setVerificado({ id: identificador, resultado: null });
        });
    }, 400);
    return () => {
      vigente = false;
      window.clearTimeout(espera);
    };
  }, [manual, identificadorValido, identificador]);

  const verificacion =
    manual && identificadorValido && verificado?.id === identificador
      ? verificado.resultado
      : null;
  const verificando =
    manual && identificadorValido && verificado?.id !== identificador;
  const mensaje = verificacion
    ? mensajeVerificacion(verificacion, nombreDe)
    : null;
  const elegido = disponibles?.roles.find((r) => r.id === elegidoId) ?? null;
  const filtrados = useMemo(
    () => filtrarDisponibles(disponibles?.roles ?? [], busqueda),
    [disponibles, busqueda],
  );

  /** El nombre que se guarda: el de Auth cuando se conoce; el escrito solo sin Auth o al editar. */
  const nombreDeAuth = !esAlta
    ? null
    : manual
      ? mensaje?.tipo === "ok"
        ? mensaje.nombre
        : null
      : (elegido?.nombre ?? null);
  const nombreEditable = !esAlta || (manual && mensaje?.tipo !== "ok");
  const nombreAuth = nombreDeAuth ?? nombreEscrito;

  const idFinal = !esAlta
    ? rolAuth.idAuth
    : manual
      ? identificador
      : (elegidoId ?? 0);

  const faltaId =
    esAlta && (manual ? !identificadorValido : elegidoId === null);
  const faltan = [
    faltaId ? (manual ? "identificador" : "rol de Auth") : null,
    nombreAuth.trim().length === 0 ? "nombre" : null,
    rol === "" ? "rol del cuadro" : null,
  ].filter((campo): campo is string => campo !== null);

  const errores = manual && mensaje?.tipo === "error" ? 1 : 0;

  const sucio = esAlta
    ? idAuth !== "" || elegidoId !== null || nombreEscrito !== "" || rol !== ""
    : nombreEscrito !== rolAuth.nombreAuth ||
      rol !== rolAuth.rol ||
      activo !== rolAuth.activo;

  const estadoPie = estadoPieDrawer({
    esEdicion: !esAlta,
    hayCambios: sucio,
    intentado,
    faltan,
    errores,
  });

  const guardar = () => {
    if (faltan.length > 0 || errores > 0) {
      setIntentado(true);
      return;
    }
    onGuardar({
      idAuth: idFinal,
      nombreAuth: nombreAuth.trim(),
      // `faltan` ya exige un rol elegido: aquí `rol` nunca está vacío.
      rol: rol as RolDepartamental,
      activo,
    });
  };

  const sinRolesNuevos = authLegible && (disponibles?.roles.length ?? 0) === 0;

  /** Al elegir el rol de Auth: el nombre se llena solo y el rol del cuadro se sugiere. */
  const elegir = (id: number | null) => {
    setElegidoId(id);
    const nombre = disponibles?.roles.find((r) => r.id === id)?.nombre;
    const sugerencia = nombre ? sugerirRolDelCuadro(nombre) : null;
    if (sugerencia) setRol(sugerencia);
    setSugerido(sugerencia !== null);
  };

  const botonActualizar = (
    <Boton
      tamano="sm"
      onClick={onActualizar}
      cargando={actualizando}
      deshabilitado={guardando}
    >
      Actualizar
    </Boton>
  );

  return (
    <DrawerLateral
      abierto
      ancho="sm"
      titulo={esAlta ? "Nuevo rol de Auth" : "Editar rol de Auth"}
      subtitulo={
        esAlta
          ? "Correspondencia con un rol del Cuadro de Colores"
          : `${rolAuth.nombreAuth} · identificador ${rolAuth.idAuth}`
      }
      ayuda="Declara a qué rol del Cuadro de Colores corresponde un rol de Auth central. No crea roles nuevos del cuadro: eso exige definir sus formularios, su ventana de carga y sus permisos."
      onCerrar={onCancelar}
      sucio={sucio}
      guardando={guardando}
      onGuardar={guardar}
      estadoPie={estadoPie}
      motivoGuardar={
        motivoSinCambios(!esAlta, sucio) ??
        (errores > 0 ? "Corrija el identificador antes de guardar" : null)
      }
      guardarPendiente={faltan.length > 0}
      errorServidor={aviso}
    >
      <SeccionDrawer titulo="Rol de Auth central" rejilla={false}>
        {esAlta && disponibles === null && (
          <p className="text-sm text-app-muted" role="status">
            Consultando los roles de Transporte en Auth central…
          </p>
        )}

        {esAlta &&
          disponibles !== null &&
          !authLegible &&
          disponibles.motivo && (
            <AvisoEnLinea variante="info" accion={botonActualizar}>
              {disponibles.motivo}
            </AvisoEnLinea>
          )}

        {esAlta &&
          !manual &&
          authLegible &&
          (sinRolesNuevos ? (
            <AvisoEnLinea
              variante="info"
              titulo="No hay roles nuevos de Transporte en Auth"
              accion={botonActualizar}
            >
              Créelo primero en Auth central.
            </AvisoEnLinea>
          ) : (
            <>
              <CampoDrawer etiqueta="Buscar rol de Auth" id="rol-auth-busqueda">
                <input
                  type="search"
                  className="input input-bordered input-sm w-full"
                  value={busqueda}
                  onChange={(evento) => setBusqueda(evento.target.value)}
                  placeholder="Id o nombre"
                  disabled={guardando}
                />
              </CampoDrawer>
              <CampoDrawer
                etiqueta="Rol de Auth"
                id="rol-auth-elegido"
                requerido
                error={
                  intentado && elegidoId === null
                    ? "Elija el rol de Auth."
                    : null
                }
                ayuda="Roles de Transporte en Auth central que aún no tienen correspondencia."
              >
                <select
                  className="select select-bordered select-sm w-full"
                  value={elegidoId ?? ""}
                  onChange={(evento) =>
                    elegir(
                      evento.target.value ? Number(evento.target.value) : null,
                    )
                  }
                  disabled={guardando || actualizando}
                >
                  <option value="">
                    {filtrados.length === 0
                      ? "Ningún rol coincide"
                      : "Elija el rol de Auth…"}
                  </option>
                  {filtrados.map((disponible) => (
                    <option key={disponible.id} value={disponible.id}>
                      {textoRolDisponible(disponible)}
                    </option>
                  ))}
                </select>
              </CampoDrawer>
            </>
          ))}

        {esAlta && authLegible && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Boton
              variante="enlace"
              tamano="sm"
              onClick={() => {
                setManualPedido(!manualPedido);
                setElegidoId(null);
                setIdAuth("");
              }}
              deshabilitado={guardando}
            >
              {manualPedido
                ? "Elegir de la lista de Auth"
                : "Ingresar id manualmente"}
            </Boton>
            {!manual && !sinRolesNuevos && botonActualizar}
          </div>
        )}

        {manual && (
          <CampoDrawer
            etiqueta="Identificador en Auth"
            id="rol-auth-id"
            requerido
            error={
              intentado && !identificadorValido
                ? "Indique un número entero mayor que cero."
                : mensaje?.tipo === "error"
                  ? mensaje.texto
                  : null
            }
            ayuda={
              verificando
                ? "Verificando en Auth central…"
                : mensaje && mensaje.tipo !== "error"
                  ? mensaje.texto
                  : "El número que Auth central asigna al rol. Es la llave, y no cambia aunque alguien edite el nombre allí."
            }
          >
            <input
              type="number"
              min={1}
              className="input input-bordered input-sm w-full"
              value={idAuth}
              onChange={(evento) => setIdAuth(evento.target.value)}
              disabled={guardando}
            />
          </CampoDrawer>
        )}

        {!esAlta && (
          // Calculado, no editable: cambiarlo apuntaría a otro rol distinto (regla 5).
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold text-app-label">Identificador en Auth</p>
            <span className="badge badge-ghost badge-sm w-fit">{rolAuth.idAuth}</span>
            <p className="text-xs text-app-muted">
              El número que Auth central asigna al rol. Es la llave, y no cambia aunque
              alguien edite el nombre allí.
            </p>
          </div>
        )}

        {nombreEditable ? (
          <CampoDrawer
            etiqueta="Nombre en Auth"
            id="rol-auth-nombre"
            requerido
            error={
              intentado && nombreAuth.trim().length === 0
                ? "Indique el nombre del rol en Auth."
                : null
            }
          >
            <input
              type="text"
              maxLength={120}
              className="input input-bordered input-sm w-full"
              value={nombreEscrito}
              onChange={(evento) => setNombreEscrito(evento.target.value)}
              disabled={guardando}
              placeholder="Transporte - Operativos"
            />
          </CampoDrawer>
        ) : (
          // Lo trae Auth: no se edita aquí (regla 5).
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold text-app-label">
              Nombre en Auth
            </p>
            <span
              className="badge badge-ghost badge-sm w-fit"
              data-testid="nombre-auth"
            >
              {nombreDeAuth ?? "Se llena al elegir el rol"}
            </span>
            <p className="text-xs text-app-muted">
              Lo trae Auth central. Si cambia allí, se corrige editando esta
              fila.
            </p>
          </div>
        )}
      </SeccionDrawer>

      <SeccionDrawer titulo="Correspondencia" rejilla={false}>
        <CampoDrawer
          etiqueta="Rol del Cuadro de Colores"
          id="rol-auth-rol"
          requerido
          ayuda={
            sugerido
              ? "Sugerido por el nombre en Auth. Puede cambiarlo antes de guardar."
              : undefined
          }
          error={
            intentado && rol === "" ? "Elija el rol del cuadro." : null
          }
        >
          <select
            className="select select-bordered select-sm w-full"
            value={rol}
            onChange={(evento) => {
              setRol(evento.target.value as RolDepartamental | "");
              setSugerido(false);
            }}
            disabled={guardando}
          >
            {/*
                LA OPCIÓN VACÍA ES OBLIGATORIA: sin ella el `<select>` se pinta en blanco y
                parecería que hay un rol elegido.
              */}
            <option value="">Elija el rol del cuadro…</option>
            {asignables.map((codigo) => (
              <option key={codigo} value={codigo}>
                {nombreDe(codigo)}
              </option>
            ))}
          </select>
        </CampoDrawer>

        {rol !== "" && departamentoQueAprueba(rol) && (
          <AvisoEnLinea variante="info">
            Rol de aprobación con departamento fijo: verá y aprobará solo la jornada de{" "}
            {nombreDe(departamentoQueAprueba(rol) as RolDepartamental)}. No hay que elegir
            departamento en la cuenta.
          </AvisoEnLinea>
        )}

        {!esAlta && (
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              checked={activo}
              onChange={(evento) => setActivo(evento.target.checked)}
              disabled={guardando}
            />
            <span className="text-sm text-app-strong">Vigente</span>
          </label>
        )}
      </SeccionDrawer>
    </DrawerLateral>
  );
};

export default ModalRolAuth;

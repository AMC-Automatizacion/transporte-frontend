/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Homologación de roles
 * Archivo: AdminRolesAuthPage.tsx
 * Responsabilidad: Pantalla P-10. Administrar la correspondencia con los roles de Auth central.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-19
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * QUÉ RESUELVE. Auth central nombra sus roles «Transporte - Operativos»; este módulo los
 * llama `DMIP_OPERATIVOS`. Hasta hoy la equivalencia vivía como comentario en un archivo
 * de semilla y quien daba de alta a alguien la copiaba a ojo. Equivocarse hacia Dirección
 * significa dar acceso a la matriz consolidada entera, y nada lo habría detectado.
 *
 * LO QUE ESTA PANTALLA NO HACE, y se dice en ella para que nadie lo busque: crear roles
 * NUEVOS del Cuadro de Colores. Registrar un rol de Auth que corresponde a uno que ya
 * existe es un alta —si Auth separa la DAF en dos zonas, son dos filas apuntando a DAF—,
 * pero un actor genuinamente nuevo exige definir qué formularios posee, si tiene ventana
 * de carga y qué le permiten las cuatro guardas. Eso es una decisión del negocio y una
 * migración, no una fila que alguien inserta.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LOS HUECOS SE MUESTRAN. El servidor devuelve qué roles del módulo no tienen rol activo
 * en Auth. Hoy es `FUNCIONARIO`, y significa que quien recibe una orden de servicio no
 * puede elegir el módulo en el portal: P-06 le resulta inaccesible. Verlo aquí evita
 * descubrirlo cuando esa persona no logra entrar.
 *
 * PLANTILLA VISUAL (2026-10-24): «Correspondencias» sin el contador «N registradas»; «+ Nuevo rol» en
 * la cabecera y la ayuda, al pie como nota.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `HeaderPage`, avisos en `Alert`, el panel en `DataPanel` y
 * la confirmación de desactivar en `ConfirmDialog`.
 */

import { useCallback, useEffect, useState } from "react";

import Alert from "../components/ui/Alert.tsx";
import Button from "../components/ui/Button.tsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.tsx";
import DataPanel from "../components/ui/DataPanel.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import ModalRolAuth, {
  type DatosRolAuth,
} from "../components/administracion/ModalRolAuth.tsx";
import TablaRolesAuth from "../components/administracion/TablaRolesAuth.tsx";
import type { RolDepartamental } from "../config/env.ts";
import type { RolAuth, RolesDisponiblesAuth } from "../interfaces/RolAuth.ts";
import { RolesAuthService } from "../services/rolesAuth.service.ts";
import { avisoDeFallo, presentarError, type AvisoTexto } from "../utils/errorApi.util.ts";
import { MOTIVO_SIN_AUTH } from "../utils/rolesAuth.util.ts";
import { useCatalogoRoles } from "../hooks/useCatalogoRoles.ts";
import { toast } from "../utils/mensaje.ts";

/** Estado del modal: cerrado, alta, o edición de una fila concreta. */
type Edicion = { modo: "alta" } | { modo: "edicion"; rolAuth: RolAuth } | null;

const AdminRolesAuthPage = () => {
  /** El catálogo de roles sale del servidor: aquí no hay ninguno escrito. */
  const { nombreDe, asignables } = useCatalogoRoles();

  const [roles, setRoles] = useState<RolAuth[]>([]);
  const [sinCorrespondencia, setSinCorrespondencia] = useState<
    RolDepartamental[]
  >([]);
  const [cargando, setCargando] = useState(true);
  /** Los roles de Transporte en Auth sin correspondencia (2026-11-12); `null` mientras llegan. */
  const [disponibles, setDisponibles] = useState<RolesDisponiblesAuth | null>(
    null,
  );
  const [actualizandoDisponibles, setActualizandoDisponibles] = useState(false);

  const huecos =
    asignables.length > 0
      ? sinCorrespondencia.filter((rol) => asignables.includes(rol))
      : sinCorrespondencia;

  const [edicion, setEdicion] = useState<Edicion>(null);
  const [guardando, setGuardando] = useState(false);
  const [avisoModal, setAvisoModal] = useState<string | null>(null);

  const [porRetirar, setPorRetirar] = useState<RolAuth | null>(null);

  const [aviso, setAviso] = useState<AvisoTexto | null>(null);
  /** Lo guardado se confirma con un aviso breve y la fila resaltada (antes, `ModalExito`). */
  const [resaltadoId, setResaltadoId] = useState<number | null>(null);

  useEffect(() => {
    if (resaltadoId === null) return undefined;
    const quitar = window.setTimeout(() => setResaltadoId(null), 4000);
    return () => window.clearTimeout(quitar);
  }, [resaltadoId]);

  const cargar = useCallback(async () => {
    setCargando(true);

    try {
      const panorama = await RolesAuthService.consultar();
      setRoles(panorama.correspondencias);
      setSinCorrespondencia(panorama.sinCorrespondencia);
      setAviso(null);
    } catch (fallo: unknown) {
      setRoles([]);
      setSinCorrespondencia([]);
      setAviso(avisoDeFallo(fallo));
    } finally {
      setCargando(false);
    }
  }, []);

  /**
   * No detiene la pantalla: si falla, el alta queda con el ingreso manual del id. `actualizar`
   * (botón «Actualizar» del combo) pide al servidor saltar su caché de 60 s.
   */
  const cargarDisponibles = useCallback(async (actualizar = false) => {
    setActualizandoDisponibles(true);
    try {
      setDisponibles(await RolesAuthService.disponibles(actualizar));
    } catch {
      setDisponibles({ disponible: false, motivo: MOTIVO_SIN_AUTH, roles: [] });
    } finally {
      setActualizandoDisponibles(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
    void cargarDisponibles();
  }, [cargar, cargarDisponibles]);

  const guardar = useCallback(
    async (datos: DatosRolAuth) => {
      if (!edicion) return;

      setGuardando(true);
      setAvisoModal(null);

      try {
        if (edicion.modo === "alta") {
          await RolesAuthService.crear({
            idAuth: datos.idAuth,
            nombreAuth: datos.nombreAuth,
            rol: datos.rol,
          });
          toast.exito(
            `El rol ${datos.idAuth} de Auth quedó registrado como ${nombreDe(datos.rol)}. ` +
              "Quien entre con él recibirá ese perfil desde el próximo ingreso.",
          );
        } else {
          await RolesAuthService.actualizar(edicion.rolAuth.idAuth, {
            nombreAuth: datos.nombreAuth,
            rol: datos.rol,
            activo: datos.activo,
          });
          toast.exito(
            `La correspondencia ${edicion.rolAuth.idAuth} quedó guardada. ` +
              "Rige desde el próximo ingreso de quien la tenga.",
          );
        }

        setResaltadoId(
          edicion.modo === "alta" ? datos.idAuth : edicion.rolAuth.idAuth,
        );
        setEdicion(null);
        // Se recarga entera y no se parchea la fila: el panorama incluye los huecos, y
        // un alta puede cerrar uno.
        await Promise.all([cargar(), cargarDisponibles()]);
      } catch (fallo: unknown) {
        setAvisoModal(presentarError(fallo).mensaje);
      } finally {
        setGuardando(false);
      }
    },
    [cargar, cargarDisponibles, edicion, nombreDe],
  );

  const retirar = useCallback(async () => {
    if (!porRetirar) return;

    // Si el servidor lo rechaza, lanza: el error queda en el modal de la confirmación.
    const resultado = await RolesAuthService.desactivar(porRetirar.idAuth);
    setPorRetirar(null);
    // El servidor redacta el aviso, y distingue si era la última vía de ese rol.
    toast.exito(resultado.mensaje);
    setResaltadoId(porRetirar.idAuth);
    await cargar();
  }, [cargar, porRetirar]);

  return (
    <section className="app-page-shell">
      <HeaderPage
        kicker="Administración"
        titulo="Roles de Auth central"
        subtitulo="A qué rol del Cuadro de Colores corresponde cada rol de Auth. Es lo que decide qué formularios ve una persona cuando entra desde el portal."
      />

      {aviso && (
        <Alert
          variante={aviso.variante}
          titulo="No se pudieron cargar los roles"
          accion={
            <Button variante="outline" tamano="sm" onClick={() => void cargar()}>
              Reintentar
            </Button>
          }
        >
          {aviso.texto}
        </Alert>
      )}

      {/*
        Los huecos. Color Y palabra: la regla 6 vale también aquí. Solo los roles que se pueden
        asignar (sistema de diseño, 2026-11-14): un rol retirado —el Aprobador genérico— no es un
        hueco que haya que llenar. Mientras el catálogo no llega, `asignables` va vacío y se
        muestran todos.
      */}
      {huecos.length > 0 && (
        <Alert
          variante="warning"
          titulo={`Sin rol en Auth central: ${huecos.map((rol) => nombreDe(rol)).join(", ")}`}
        >
          <span className="text-xs">
            Nadie puede entrar con esos perfiles: sin un rol de Transporte en
            Auth, esa persona no puede elegir el módulo en el portal. Debe
            crearse allí y registrarse aquí.
          </span>
        </Alert>
      )}

      {/* Roles creados en Auth que aún no dan acceso aquí (2026-11-12). */}
      {disponibles?.disponible && disponibles.roles.length > 0 && (
        <Alert
          variante="info"
          titulo={`Hay ${disponibles.roles.length} ${disponibles.roles.length === 1 ? "rol" : "roles"} de Transporte en Auth sin correspondencia`}
          accion={
            <Button
              variante="outline"
              tamano="sm"
              onClick={() => {
                setEdicion({ modo: "alta" });
                setAvisoModal(null);
              }}
              deshabilitado={cargando || guardando}
            >
              Revisar
            </Button>
          }
        >
          <span className="text-xs">
            {disponibles.roles
              .map((rol) => `${rol.id} · ${rol.nombre}`)
              .join(" · ")}
            . Quien entre con ellos no recibirá ningún perfil hasta registrarlos
            aquí.
          </span>
        </Alert>
      )}

      <DataPanel
        titulo="Correspondencias"
        acciones={
          <Button
            variante="primary"
            tamano="sm"
            onClick={() => {
              setEdicion({ modo: "alta" });
              setAvisoModal(null);
            }}
            deshabilitado={cargando || guardando}
          >
            + Nuevo rol
          </Button>
        }
        nota={
          <>
            Desactivar una correspondencia no la borra: se conserva porque explica
            por qué una cuenta dada de alta en su día recibió el rol que recibió.
            Varias filas pueden apuntar al mismo rol del cuadro, si Auth divide
            un área en zonas.
          </>
        }
      >
        <TablaRolesAuth
          nombreDe={nombreDe}
          roles={roles}
          cargando={cargando}
          procesando={guardando}
          onEditar={(rolAuth) => {
            setEdicion({ modo: "edicion", rolAuth });
            setAvisoModal(null);
          }}
          onDesactivar={setPorRetirar}
          resaltadoId={resaltadoId}
        />
      </DataPanel>

      {edicion && (
        <ModalRolAuth
          // Cambiar de fila vuelve a montar el modal: los valores de la anterior no
          // sobreviven bajo el rótulo de la siguiente.
          key={edicion.modo === "alta" ? "alta" : edicion.rolAuth.idAuth}
          rolAuth={edicion.modo === "alta" ? null : edicion.rolAuth}
          disponibles={disponibles}
          onActualizar={() => void cargarDisponibles(true)}
          actualizando={actualizandoDisponibles}
          guardando={guardando}
          aviso={avisoModal}
          onGuardar={(datos) => void guardar(datos)}
          onCancelar={() => setEdicion(null)}
        />
      )}

      {porRetirar && (
        <ConfirmDialog
          variante="peligro"
          titulo={`¿Desactivar el rol ${porRetirar.idAuth}?`}
          mensaje={
            `El rol ${porRetirar.idAuth} de Auth dejará de dar acceso como ` +
            `${nombreDe(porRetirar.rol)}. La fila se conserva y puede reactivarse.`
          }
          textoPrincipal="Sí, desactivar"
          tituloError="No se pudo desactivar el rol"
          onPrincipal={retirar}
          onSecundario={() => setPorRetirar(null)}
        />
      )}
    </section>
  );
};

export default AdminRolesAuthPage;

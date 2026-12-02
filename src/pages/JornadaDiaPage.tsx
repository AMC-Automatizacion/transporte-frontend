/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del día (P-13)
 * Archivo: JornadaDiaPage.tsx
 * Responsabilidad: Pantalla P-13. Seguir la jornada y asignar personal donde corresponde.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * NO ES LA MATRIZ CONSOLIDADA, AUNQUE SE LE PAREZCA. Y LA DIFERENCIA ES LA RAZÓN DE SER.
 *
 * P-04 es de la Dirección: los nueve formularios, exportable a PDF y con el cierre de la
 * jornada. Esto es de **DMIT Instrucción**: los nueve en pantalla, el personal editable
 * solo donde su rol participa, y **ni PDF ni cierre**.
 *
 * EXCEL SÍ, DESDE EL 2026-11-12 (decisión del usuario): «Exportar Excel» descarga el libro de la
 * Matriz —Resumen, Jornada y Datos— con SOLO los formularios del rol y el filtro activo. Lo arma
 * el servidor; aquí solo se pide y se descarga.
 *
 * El PDF no está por decisión, no por olvido: es el artefacto que circulaba por WhatsApp
 * y que RN-44 retiró de los canales informales. Que el DMIT vea la jornada en pantalla se
 * decidió el 2026-08-26; que pueda llevársela en un archivo firmable, no se pidió.
 *
 * Y NO COMPARTE NI UN COMPONENTE CON P-04. `components/jornada/` es copia de
 * `components/matriz/`, a propósito: dos pantallas con modelos de permiso distintos que
 * compartieran piezas son por donde se cuela una regresión, y la que se llevaría la
 * sorpresa sería la que más se restringe.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * VE MÁS DE LO QUE PUEDE TOCAR, Y ESO SE DICE CON PALABRAS.
 *
 * De los nueve formularios, el DMIT participa hoy en cuatro. En los otros cinco solo mira.
 * La diferencia no puede quedar cifrada en la presencia o ausencia de un botón al final
 * de cada fila: cada banner la escribe —«personal editable» o «solo lectura»— y el
 * desplegable del filtro la repite (regla 6).
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LA PROTECCIÓN ES DOBLE Y NINGUNA SUSTITUYE A LA OTRA. `RutaProtegida` impide entrar por
 * URL; `@Roles(DMIT_INSTRUCTOR)` en `/jornada` impide obtener los datos; y
 * `exigirParticipacion` impide escribir donde no corresponde, mire lo que mire la
 * pantalla. Si alguna vez discrepan, manda el servidor.
 *
 * PLANTILLA VISUAL (2026-10-24). El encabezado es `EncabezadoPagina`: el antetítulo es el módulo
 * y el perfil va como chip, el de la sesión (decía «DMIT Instrucción» fijo, y la abren los tres
 * departamentales). Los chips —código · fecha en palabras · semana · estado, y después operativos,
 * alertas y editables— suben al encabezado; el banner de la ventana queda justo debajo. La tabla va
 * en `PanelTabla`: el filtro de formulario baja a la barra blanca y la leyenda, a la nota del pie.
 *
 * DESIGN SYSTEM (2026-11-26): `HeaderPage` con la fecha y el `ChipPlazo` de la ventana en
 * `acciones` (antes un aviso bajo la cabecera, como en Registro y Mis operativos), los chips en
 * `Badge`/`StatusBadge`, los avisos en `Alert` y la tabla en el `DataPanel`; mientras carga,
 * `Skeleton`.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import Alert from "../components/ui/Alert.tsx";
import Badge from "../components/ui/Badge.tsx";
import Button from "../components/ui/Button.tsx";
import ChipPlazo, { type EstadoPlazo } from "../components/ui/ChipPlazo.tsx";
import DataPanel from "../components/ui/DataPanel.tsx";
import FilterBar from "../components/ui/FilterBar.tsx";
import SegmentedControl from "../components/ui/SegmentedControl.tsx";
import FranjaJornada from "../components/cuadro/registro/FranjaJornada.tsx";
import AlertasJornada from "../components/jornada/AlertasJornada.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import Skeleton from "../components/ui/Skeleton.tsx";
import FiltroJornada, {
  TODOS_LOS_FORMULARIOS,
} from "../components/jornada/FiltroJornada.tsx";
import PanelPersonalJornada from "../components/jornada/PanelPersonalJornada.tsx";
import TablaJornada from "../components/jornada/TablaJornada.tsx";
import EditarOperativoDrawer from "../components/cuadro/EditarOperativoDrawer.tsx";
import type { Operativo } from "../interfaces/Operativo.ts";
import { ATRIBUTO_FILA } from "../hooks/useDestelloDeFila.ts";
import {
  ROLES_DE_CARGA,
  rolUser,
  type RolDepartamental,
} from "../config/env.ts";
import { useUser } from "../hooks/useUser.ts";
import { useRolesDeSesion } from "../hooks/useRolesDeSesion.ts";
import { useVentanaJornada } from "../hooks/useVentanaJornada.ts";
import { usePermiso } from "../hooks/usePermiso.ts";
import type {
  FilaJornada,
  Jornada,
  SeccionJornada,
} from "../interfaces/Jornada.ts";
import { JornadaService } from "../services/jornada.service.ts";
import { NOMBRE_AREA } from "../utils/personal.util.ts";
import { descargarArchivo } from "../utils/banner.util.ts";
import { presentarError, type AvisoTexto } from "../utils/errorApi.util.ts";
import { esperaDeLaJornada, fechaDeJornadaPorDefecto, textoChipDeJornada } from "../utils/jornada.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";
import {
  avisoObservacionesAbiertas,
  avisoTrasAprobarParte,
  chipPersonasDelDepartamento,
  esReabierta,
  listaDeNombres,
  modoDelPanel,
  MOTIVO_EDICION_BLOQUEADA,
  sinAporteDelDepartamento,
  subtituloAprobador,
} from "../utils/aprobacion.util.ts";
import { AprobacionService } from "../services/aprobacion.service.ts";
import type { AccionAprobacion, ObservacionRevision } from "../interfaces/Aprobacion.ts";
import BarraAprobacion from "../components/jornada/BarraAprobacion.tsx";
import HistorialAprobacion from "../components/jornada/HistorialAprobacion.tsx";
import ModalFlujoAprobacion, {
  type OtraJornada,
} from "../components/jornada/ModalFlujoAprobacion.tsx";
import ModalObservacion from "../components/jornada/ModalObservacion.tsx";
import SelectorDepartamentoJornada from "../components/jornada/SelectorDepartamentoJornada.tsx";
import TarjetasJornadasDelDia from "../components/jornada/TarjetasJornadasDelDia.tsx";
import {
  EdicionJornada,
  PorPersonaJornada,
  RevisionJornada,
  type Edicion,
  type FilaObservable,
  type Revision,
  type VistaPorPersona,
} from "../components/jornada/revisionJornada.ts";
import {
  alertasDeJornada,
  filtrarSecciones,
  hayFiltroDeFilas,
  type FiltroEstadoFila,
} from "../utils/alertasJornada.util.ts";
import { tonoDeCierre, type TonoCierre } from "../utils/registroConfigurable.util.ts";

/**
 * El chip de la ventana en el estado de `ChipPlazo` (DS de Ejecución, 2026-11-26), como en Registro
 * y Mis operativos: con más de 30 min, abierto; hasta 30, por cerrar. El texto dice cuánto queda.
 */
const PLAZO_DE_CIERRE: Record<TonoCierre, EstadoPlazo> = {
  info: "abierto",
  aviso: "porCerrar",
  error: "porCerrar",
};

/** Cuánto dura el resaltado de la fila recién editada: el de la animación de `app-fila-editada`. */
const MS_FILA_EDITADA = 2000;

/** Por qué no se edita un operativo de otro departamento (decisión del 2026-11-16). */
const MOTIVO_NO_ES_DUENO = "Solo el departamento dueño del formulario edita el operativo";
/** Por qué no se edita con el registro de esa jornada cerrado (2026-11-16; por jornada desde el 2026-12-01). */
const MOTIVO_JORNADA_CERRADA = "El registro de esta jornada ya cerró";

/** Los roles bajo los que opera esta pantalla. Hoy es uno. */
const ROLES_DE_LA_PANTALLA = [rolUser.rolDmitInstructor] as const;

const JornadaDiaPage = () => {
  /**
   * LA JORNADA QUE SE PROPONE ES LA DE MAÑANA, no la de hoy. RN-01.
   *
   * Es la que se está armando, que es justamente lo que esta pantalla vino a resolver:
   * ver cómo se llena el cuadro mientras se llena. Para revisar una ya ejecutada se
   * retrocede con el selector, que admite cualquier fecha.
   */
  const [fecha, setFecha] = useState(() => fechaDeJornadaPorDefecto());

  const [jornada, setJornada] = useState<Jornada | null>(null);
  const [cargando, setCargando] = useState(true);
  const [sinJornada, setSinJornada] = useState(false);
  const [formulario, setFormulario] = useState(TODOS_LOS_FORMULARIOS);
  /*
    FILTROS DE FILAS (2026-12-01, plan `PLAN-jornada-dia-franja.md`): buscador (identificador,
    persona, zonal), segmentado Todos · Sin conductor · Con observaciones y la alerta elegida en
    «N alertas ▾». Son de la pantalla: no viajan al servidor ni al Excel.
  */
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstadoFila>("todos");
  const [filtroAlerta, setFiltroAlerta] = useState<string | null>(null);
  const navegar = useNavigate();
  const [exportando, setExportando] = useState(false);
  // APROBACIÓN DE LA JORNADA (2026-11-12): el modal abierto (con su fila, al observar), el
  // historial y la acción en curso.
  const [modalAprobacion, setModalAprobacion] = useState<{
    /**
     * Desde el 2026-11-19 (entrega unificada) Enviar/Reenviar, Aprobar, Devolver y Reabrir abren
     * `ModalFlujoAprobacion`; «observar», `ModalObservacion`.
     */
    modo: "enviar" | "aprobar" | "devolver" | "reabrir" | "observar";
    fila?: FilaJornada;
  } | null>(null);
  const [historialAbierto, setHistorialAbierto] = useState(false);

  /*
    LA DIRECCIÓN MANDA (2026-11-13). Un aviso de la campana trae
    `?fecha=AAAA-MM-DD&departamento=…&historial=1`: la jornada de esa fecha y ese departamento,
    con el Historial abierto. Se aplica al cambiar la consulta —también si ya se está en la
    pantalla— durante el render (el patrón de «ajustar el estado cuando cambia una entrada»), sin
    un efecto que escriba estado.
  */
  /** El departamento elegido en «Jornada de» (2026-11-13). Vacío: el que decida el servidor. */
  const [departamento, setDepartamento] = useState<RolDepartamental | "">("");
  const [consulta, setConsulta] = useSearchParams();
  // `editar` no cuenta (2026-11-16): abrir o cerrar el cajón no debe reabrir el Historial ni
  // devolver la fecha a la del enlace.
  const textoConsulta = useMemo(() => {
    const sinEditar = new URLSearchParams(consulta);
    sinEditar.delete("editar");
    return sinEditar.toString();
  }, [consulta]);
  const [consultaAplicada, setConsultaAplicada] = useState<string | null>(null);
  if (textoConsulta !== consultaAplicada) {
    setConsultaAplicada(textoConsulta);
    const fechaPedida = consulta.get("fecha");
    if (fechaPedida && /^\d{4}-\d{2}-\d{2}$/.test(fechaPedida)) setFecha(fechaPedida);
    // `?dpto=` lo escriben las pestañas (2026-11-18); `?departamento=`, los avisos de la campana.
    const departamentoPedido = consulta.get("dpto") ?? consulta.get("departamento");
    if (departamentoPedido) setDepartamento(departamentoPedido as RolDepartamental);
    if (consulta.get("historial") === "1") setHistorialAbierto(true);
  }
  const [procesandoAprobacion, setProcesandoAprobacion] = useState(false);

  /*
    EDITAR SIN SALIR DE LA JORNADA (2026-11-16). El ✎ navegaba a Mis operativos con `?editar=<id>`;
    ahora el cajón se abre aquí y la URL lleva `?editar=<id>` mientras está abierto, para que el
    enlace se pueda compartir y recargar. Se escribe con `replace`: abrir y cerrar el cajón no deja
    entradas en el historial del navegador.
  */
  const textoEditar = consulta.get("editar");
  const editarId = textoEditar && /^\d+$/.test(textoEditar) ? Number(textoEditar) : null;
  const abrirEdicion = useCallback(
    (id: number) =>
      setConsulta(
        (actual) => {
          const siguiente = new URLSearchParams(actual);
          siguiente.set("editar", String(id));
          return siguiente;
        },
        { replace: true },
      ),
    [setConsulta],
  );
  const cerrarEdicion = useCallback(
    () =>
      setConsulta(
        (actual) => {
          const siguiente = new URLSearchParams(actual);
          siguiente.delete("editar");
          return siguiente;
        },
        { replace: true },
      ),
    [setConsulta],
  );
  /** Las filas recién guardadas: `app-fila-editada` 2 s. `vez` repite el resaltado. */
  const [editados, setEditados] = useState<{ ids: number[]; vez: number } | null>(null);
  useEffect(() => {
    if (editados === null) return undefined;
    const fila = document.querySelector<HTMLElement>(`[${ATRIBUTO_FILA}="${editados.ids[0]}"]`);
    fila?.scrollIntoView?.({
      block: "center",
      behavior:
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
    });
    const apagar = window.setTimeout(() => setEditados(null), MS_FILA_EDITADA);
    return () => window.clearTimeout(apagar);
  }, [editados]);
  const [aviso, setAviso] = useState<AvisoTexto | null>(
    null,
  );

  /** La fila cuyo personal se está editando. `null` con el panel cerrado. */
  const [enPanel, setEnPanel] = useState<{
    fila: FilaJornada;
    seccion: SeccionJornada;
  } | null>(null);

  /*
    EL DEPARTAMENTO ACTIVO (2026-11-18) es el que el servidor usó para componer la jornada: con
    varios roles, el perfil, los formularios, los conteos, la ventana y la barra lo siguen.
  */
  const departamentoActivo: RolDepartamental | null =
    jornada?.departamento ?? jornada?.aprobacion?.departamento ?? null;
  const rolesDeLaVentana = useMemo<readonly RolDepartamental[]>(
    () => (departamentoActivo ? [departamentoActivo] : ROLES_DE_LA_PANTALLA),
    [departamentoActivo],
  );
  /*
   * EL REGISTRO DE LA JORNADA QUE SE MIRA (2026-12-01, RN-56 por jornada): la fecha D cierra el día
   * D − 1 a la hora del departamento, y solo ella. La jornada DEVUELTA por el Aprobador se corrige
   * aunque haya cerrado, como en el servidor.
   */
  const registro = useVentanaJornada(fecha, rolesDeLaVentana);
  const { user } = useUser();
  const { rolDePantalla } = useRolesDeSesion();

  const cargar = useCallback(async (): Promise<Jornada | null> => {
    setCargando(true);
    setSinJornada(false);

    try {
      const leida = await JornadaService.consultarJornada(fecha, departamento);
      setJornada(leida);
      setAviso(null);
      return leida;
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setJornada(null);

      // Un 404 es una jornada que nadie abrió, no una avería del sistema.
      if (error.estado === 404) {
        setSinJornada(true);
      } else {
        // Que la jornada no cargue es un ERROR (no una advertencia): no hay nada que corregir aquí.
        setAviso({ texto: error.mensaje, variante: "error" });
      }
      return null;
    } finally {
      setCargando(false);
    }
  }, [fecha, departamento]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const secciones = useMemo(() => {
    if (!jornada) return [];
    const delFormulario =
      formulario === TODOS_LOS_FORMULARIOS
        ? jornada.secciones
        : jornada.secciones.filter((seccion) => seccion.codigo === formulario);
    return filtrarSecciones(delFormulario, { busqueda, estado: filtroEstado, alerta: filtroAlerta });
  }, [jornada, formulario, busqueda, filtroEstado, filtroAlerta]);
  const filtrosDeFilas = { busqueda, estado: filtroEstado, alerta: filtroAlerta };
  const hayFiltros = formulario !== TODOS_LOS_FORMULARIOS || hayFiltroDeFilas(filtrosDeFilas);
  const limpiarFiltros = () => {
    setFormulario(TODOS_LOS_FORMULARIOS);
    setBusqueda("");
    setFiltroEstado("todos");
    setFiltroAlerta(null);
  };
  /** Los operativos que se ven, para el contador del panel. */
  const operativosVisibles = secciones.reduce((total, seccion) => total + seccion.filas.length, 0);

  const cabecera = jornada?.cabecera;

  /*
    APROBACIÓN DE LA JORNADA (2026-11-12). La barra existe solo si el departamento de quien mira
    tiene Aprobador (`jornada.aprobacion`). Quién actúa y qué admite el estado lo decide el
    servidor; aquí solo se ofrece lo que no daría 403 ni 409.
  */
  const aprobacion = jornada?.aprobacion ?? null;
  // Aprueba la jornada del departamento que se mira (2026-11-13: el departamento sale del rol).
  const esAprobador = Boolean(
    aprobacion &&
      user?.apruebaDepartamentos?.includes(aprobacion.departamento),
  );
  const departamentos = useMemo(() => jornada?.departamentos ?? [], [jornada]);
  /** Los tres departamentos que llenan, con su estado (2026-11-19): tarjetas y «NO SE ENVÍA». */
  const jornadasDelDia = useMemo(() => jornada?.jornadasDelDia ?? [], [jornada]);
  /** Con dos o más departamentos hay pestañas, y todo se rotula con el elegido. */
  const multirol = departamentos.length > 1;
  /** «Asignar Aprobador» lleva a Cuentas del cuadro: el mismo permiso que esa pantalla (regla 4). */
  const puedeAsignarAprobador = usePermiso("usuarios:administrar");

  /*
    LO QUE FALTA, SEPARADO (2026-11-18). Un formulario PROPIO sin operativos es información que el
    departamento no cargó; un APORTE vacío solo dice que no aportó personal, y no se reclama. Los
    formularios que se leen (la Dirección) siguen con el aviso de siempre (RN-53).
  */
  // APROBACIÓN POR PERSONA (2026-11-19): un formulario COMPARTIDO sin personas del departamento es
  // un aporte sin personal, también para quien lo registra; la misma regla que la tabla.
  const propiosVacios = useMemo(
    () =>
      (jornada?.secciones ?? []).filter(
        (s) => s.acceso === "ESCRITURA" && s.totalOperativos === 0 && !s.compartido,
      ),
    [jornada],
  );
  const aportesVacios = useMemo(
    () => (jornada?.secciones ?? []).filter(sinAporteDelDepartamento),
    [jornada],
  );
  const leidosSinCarga = useMemo(
    () => (jornada?.secciones ?? []).filter((s) => s.acceso === "LECTURA" && s.evidencia),
    [jornada],
  );
  const nombreActivo =
    departamentos.find((d) => d.departamento === departamentoActivo)?.nombre ??
    aprobacion?.departamentoNombre ??
    null;

  /** Elegir una pestaña: queda en la URL (`?dpto=`) para recargar y compartir el enlace. */
  const elegirDepartamento = useCallback(
    (elegido: RolDepartamental) => {
      setFormulario(TODOS_LOS_FORMULARIOS);
      setConsulta(
        (actual) => {
          const siguiente = new URLSearchParams(actual);
          siguiente.delete("departamento");
          siguiente.delete("historial");
          siguiente.set("fecha", fecha);
          siguiente.set("dpto", elegido);
          return siguiente;
        },
        { replace: true },
      );
    },
    [fecha, setConsulta],
  );
  // La mira COMO Aprobador: la aprueba y no la llena (2026-11-13). Cambian los textos.
  const vistaAprobador = Boolean(
    esAprobador && aprobacion && !user?.rolCodes.includes(aprobacion.departamento),
  );
  const filasDeLaJornada = useMemo(
    () => (jornada?.secciones ?? []).flatMap((seccion) => seccion.filas),
    [jornada],
  );
  /** Quién mira, para las etiquetas por persona de los operativos compartidos (2026-11-19). */
  const vistaPorPersona = useMemo<VistaPorPersona>(
    () => ({ departamento: departamentoActivo, esAprobador }),
    [departamentoActivo, esAprobador],
  );

  /** Las observaciones del bloque: la patrulla y el registro por zonas juntan las de sus códigos. */
  const observacionesDe = useCallback(
    (fila: FilaObservable): ObservacionRevision[] => {
      if (!aprobacion) return [];
      const ids =
        fila.esLote && fila.grupoRegistro
          ? filasDeLaJornada
              .filter((otra) => otra.grupoRegistro === fila.grupoRegistro)
              .map((otra) => otra.id)
          : [fila.id];
      return aprobacion.observaciones.filter(
        (o) => o.operativoId !== null && ids.includes(o.operativoId),
      );
    },
    [aprobacion, filasDeLaJornada],
  );

  /** Una acción de la barra: la pide, avisa y relee (lo editable cambia con el estado). */
  const ejecutarAprobacion = useCallback(
    async (accion: AccionAprobacion, comentario: string) => {
      if (!aprobacion) return;
      setProcesandoAprobacion(true);
      /*
        APROBACIÓN POR PERSONA (2026-11-19): aprobar o devolver envía la lista que el Aprobador vio en
        el modal. Si alguien la cambió mientras tanto, el servidor responde 409 `PARTE_CAMBIO`: se
        relee la jornada y el modal muestra el mensaje tal cual.
      */
      const parte = aprobacion.parte;
      const porPersona = Boolean(parte) && (accion === "aprobar" || accion === "devolver");
      try {
        if (porPersona && parte) {
          await AprobacionService.ejecutar(
            fecha,
            aprobacion.departamento,
            accion,
            comentario || null,
            parte.asignaciones.map((a) => a.asignacionId),
          );
        } else {
          await AprobacionService.ejecutar(
            fecha,
            aprobacion.departamento,
            accion,
            comentario || null,
          );
        }
        const textoDeSiempre = {
          enviar: `Jornada de ${aprobacion.departamentoNombre} enviada a ${listaDeNombres(aprobacion.aprobadores)}`,
          retirar: "Envío retirado. Puede editar de nuevo.",
          aprobar: "Jornada aprobada",
          devolver: porPersona
            ? `↩ Parte de ${aprobacion.departamentoNombre} devuelta`
            : `Jornada devuelta a ${aprobacion.departamentoNombre}`,
          reabrir: `Jornada reabierta: ${aprobacion.departamentoNombre} ya puede agregar operativos`,
        }[accion];
        if (porPersona && accion === "aprobar" && parte && parte.compartidos.length > 0) {
          // El aviso depende de cómo quedaron los compartidos: se dice con la jornada ya releída.
          const releida = await cargar();
          const ids = new Set(parte.compartidos.map((c) => c.operativoId));
          const filas = (releida?.secciones ?? [])
            .flatMap((seccion) => seccion.filas)
            .filter((fila) => ids.has(fila.id));
          toast.exito(avisoTrasAprobarParte(filas) ?? textoDeSiempre);
          return;
        }
        toast.exito(textoDeSiempre);
        await cargar();
      } catch (fallo: unknown) {
        if (presentarError(fallo).codigo === "PARTE_CAMBIO") void cargar();
        throw fallo;
      } finally {
        setProcesandoAprobacion(false);
      }
    },
    [aprobacion, fecha, cargar],
  );

  const retirarEnvio = useCallback(async () => {
    try {
      await ejecutarAprobacion("retirar", "");
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo retirar el envío" });
    }
  }, [ejecutarAprobacion]);

  /** Reenviar con observaciones abiertas no se ofrece: se dice cuántas faltan (como el servidor). */
  const abrirEnvio = useCallback(() => {
    if (aprobacion?.estado === "DEVUELTO" && aprobacion.abiertas > 0) {
      toast.advertencia(avisoObservacionesAbiertas(aprobacion.abiertas));
      return;
    }
    setModalAprobacion({ modo: "enviar" });
  }, [aprobacion]);

  const revision = useMemo<Revision | null>(
    () =>
      aprobacion
        ? {
            estado: aprobacion.estado,
            esAprobador,
            observacionesDe,
            editados: aprobacion.editados
              ? new Set(aprobacion.editados.map((editado) => editado.operativoId))
              : undefined,
            onObservar: (fila) => setModalAprobacion({ modo: "observar", fila }),
            onResolver: (observacion) => {
              AprobacionService.resolver(observacion.id)
                .then(() => cargar())
                .catch((fallo: unknown) =>
                  mensaje.errorDe(fallo, { titulo: "No se pudo marcar resuelta" }),
                );
            },
          }
        : null,
    [aprobacion, esAprobador, observacionesDe, cargar],
  );

  /** Lo que confirma cada modal. Si el servidor rechaza, el modal pasa a error con su texto. */
  const confirmarModal = async (texto: string): Promise<void> => {
    if (!modalAprobacion || !aprobacion) return;
    if (modalAprobacion.modo === "observar" && modalAprobacion.fila) {
      await AprobacionService.observar(
        fecha,
        aprobacion.departamento,
        modalAprobacion.fila.id,
        texto,
      );
      toast.exito("Observación agregada");
      await cargar();
    } else if (modalAprobacion.modo !== "observar") {
      await ejecutarAprobacion(modalAprobacion.modo, texto);
    }
    setModalAprobacion(null);
  };

  /** El Excel del rol, con el filtro de formulario activo. Lo nombra como el servidor. */
  const exportar = useCallback(async () => {
    setExportando(true);
    try {
      const libro = await JornadaService.exportarJornada(
        fecha,
        formulario,
        departamento,
      );
      descargarArchivo(
        libro,
        `Jornada_del_Dia_${jornada?.cabecera.ordenTrabajo ?? fecha}.xlsx`,
      );
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo exportar la jornada" });
    } finally {
      setExportando(false);
    }
  }, [fecha, formulario, departamento, jornada]);
  const cerrado = cabecera?.estado === "CERRADO";

  /**
   * Cuándo no se puede asignar, y por qué.
   *
   * Son dos motivos distintos y el funcionario necesita saber cuál le toca: el cuadro
   * cerrado es definitivo para él —solo la Dirección escribe sobre él (RN-63)— y la
   * ventana cerrada es cuestión de hora. Devolverlos como un solo booleano dejaría el
   * botón apagado sin explicación, que es lo que este sistema existe para evitar.
   */
  const registroCerrado = !registro.abierta && aprobacion?.estado !== "DEVUELTO";
  const motivoBloqueo = cerrado
    ? "El cuadro del día ya fue cerrado: solo la Dirección puede modificarlo."
    : registroCerrado
      ? (registro.estado?.mensaje ?? "El registro de esta jornada ya cerró.")
      : null;

  /**
   * ¿Por qué no se edita este operativo desde aquí? En este orden: no es del departamento, el cuadro
   * cerrado, la ventana cerrada, la jornada en revisión o aprobada. `null`: se edita.
   *
   * «Dueño» es `acceso === "ESCRITURA"`: el formulario es de su departamento. El cajón comprueba
   * además que el operativo lo haya registrado el suyo (`PROPIO`), y el servidor manda.
   */
  /** El chip de cierre del registro de esa fecha; sin hora de cierre o ya cerrado, ninguno. */
  const chipDeCierre: { estado: EstadoPlazo; texto: string } | null = (() => {
    const estado = registro.estado;
    if (!estado || !registro.abierta) return null;
    const texto = textoChipDeJornada({
      abierta: true,
      fechaCierre: estado.fechaCierre,
      horaCierre: estado.horaCierre,
      hoy: estado.hoy,
      minutosRestantes: registro.minutosRestantes,
    });
    if (!texto) return null;
    const cierraHoy = estado.fechaCierre === estado.hoy && registro.minutosRestantes !== null;
    return {
      estado: cierraHoy ? PLAZO_DE_CIERRE[tonoDeCierre(registro.minutosRestantes ?? 0)] : "abierto",
      texto: `⏱ ${texto}`,
    };
  })();

  const motivoNoEdita = useCallback(
    (seccion: Pick<SeccionJornada, "acceso">): string | null => {
      if (seccion.acceso !== "ESCRITURA") return MOTIVO_NO_ES_DUENO;
      if (cerrado) return "El cuadro del día ya fue cerrado: solo la Dirección puede modificarlo.";
      if (registroCerrado) return MOTIVO_JORNADA_CERRADA;
      // Lo bloquea la aprobación (en revisión o aprobada): «Edición bloqueada» (2026-11-19).
      if (aprobacion && aprobacion.estado !== "BORRADOR" && aprobacion.estado !== "DEVUELTO") {
        return MOTIVO_EDICION_BLOQUEADA;
      }
      return null;
    },
    [cerrado, registroCerrado, aprobacion],
  );

  const edicion = useMemo<Edicion>(
    () => ({
      motivoDe: (_fila, seccion) => motivoNoEdita(seccion),
      onEditar: (fila) => abrirEdicion(fila.id),
    }),
    [motivoNoEdita, abrirEdicion],
  );

  /** La fila y la sección del operativo del cajón, si están en la jornada cargada. */
  const enEdicion = useMemo(() => {
    if (editarId === null || !jornada) return null;
    for (const seccion of jornada.secciones) {
      const fila = seccion.filas.find((otra) => otra.id === editarId);
      if (fila) return { fila, seccion };
    }
    return null;
  }, [editarId, jornada]);
  // Fuera de la jornada que se muestra (otra fecha, otro departamento) se ve, pero no se guarda.
  const motivoEnEdicion = enEdicion
    ? motivoNoEdita(enEdicion.seccion)
    : "El operativo no pertenece a la jornada que se muestra";

  /** Se guardó: cierra, relee esta jornada y resalta su fila (o las de su registro). */
  const alGuardarEdicion = useCallback(
    async (operativo: Operativo) => {
      const delRegistro = operativo.esLote
        ? filasDeLaJornada
            .filter((fila) => fila.grupoRegistro === operativo.grupoRegistro)
            .map((fila) => fila.id)
        : [];
      const ids = delRegistro.length > 0 ? delRegistro : [operativo.id];
      cerrarEdicion();
      await cargar();
      setEditados((actual) => ({ ids, vez: (actual?.vez ?? 0) + 1 }));
    },
    [filasDeLaJornada, cerrarEdicion, cargar],
  );

  const editables = useMemo(
    () =>
      (jornada?.secciones ?? []).filter(
        (seccion) => seccion.acceso !== "LECTURA",
      ).length,
    [jornada],
  );

  /**
   * ════════════════════════════════════════════════════════════════════════════════
   * CUÁNTO TRABAJO DE PERSONAL LE ESPERA, Y DE QUÉ ÁREAS.
   *
   * OCUPA EL SITIO DE UNA NOTIFICACIÓN QUE NO EXISTE, y conviene decirlo aquí para que
   * nadie lo tome por un adorno. El encargo era avisar al DMIT cuando DMIP Operativos
   * registra un operativo que necesita a su gente. El sistema **no tiene subsistema de
   * notificaciones** —la campana de la barra superior no consulta nada, y los canales
   * NOT-01 a NOT-07 de FASE2 §18 siguen sin validar—, así que el aviso se da donde el
   * DMIT ya trabaja: en su propia jornada.
   *
   * SE CUENTA SOBRE LA JORNADA ENTERA, NO SOBRE EL FILTRO. Filtrar es una forma de mirar,
   * no de que el trabajo desaparezca: si el recuento siguiera al filtro, elegir un
   * formulario ocultaría lo que falta en los otros, que es justo lo que este aviso existe
   * para que no pase.
   *
   * LAS ÁREAS LLEGAN CALCULADAS del servidor (`areasPendientesDelRol`). Aquí solo se
   * suman y se traducen: el navegador no sabe de `farea_es_compartida`, y recalcularlo
   * podría reclamar gente que el servidor rechazaría al asignarla.
   * ════════════════════════════════════════════════════════════════════════════════
   */
  const esperando = useMemo(
    () =>
      esperaDeLaJornada(
        (jornada?.secciones ?? []).flatMap((seccion) => seccion.filas),
      ),
    [jornada],
  );

  /*
    «FORMULARIOS PROPIOS SIN OPERATIVOS» SOLO ADVIERTE A QUIEN PUEDE ACTUAR (2026-11-19): quien llena
    con la jornada editable, o el Aprobador con la jornada en revisión. A los demás se les informa en
    neutro (ⓘ): no tienen nada que hacer al respecto.
  */
  const puedeActuarSobreVacios = vistaAprobador
    ? aprobacion?.estado === "EN_REVISION"
    : !cerrado &&
      (!aprobacion || aprobacion.estado === "BORRADOR" || aprobacion.estado === "DEVUELTO");
  /** Las otras jornadas del día, para «NO SE ENVÍA» del modal de envío. */
  const otrasJornadas: OtraJornada[] =
    jornadasDelDia.length > 0
      ? jornadasDelDia
          .filter((otra) => otra.departamento !== departamentoActivo)
          .map((otra) => ({
            departamento: otra.departamento,
            nombre: otra.departamentoNombre,
            conAprobador: otra.conAprobador,
            estado: otra.estado,
            situacion: otra.situacion,
          }))
      : departamentos
          .filter((otra) => otra.departamento !== departamentoActivo && otra.papel === "LLENA")
          .map((otra) => ({
            departamento: otra.departamento,
            nombre: otra.nombre,
            conAprobador: otra.conAprobador ?? Boolean(otra.estado),
            estado: otra.estado ?? null,
            situacion: otra.situacion,
          }));
  const fechaCorta = fecha.split("-").reverse().join("/");

  /*
    LA FECHA VA EN LA URL (2026-12-01): ‹ ›, el calendario de la franja y un enlace con `?fecha=`
    llevan a la misma jornada. Al cambiarla se quitan `historial` (para no reabrirlo) y los filtros.
  */
  const cambiarFecha = (nueva: string) => {
    if (nueva === fecha) return;
    setFecha(nueva);
    limpiarFiltros();
    setConsulta(
      (actual) => {
        const siguiente = new URLSearchParams(actual);
        siguiente.set("fecha", nueva);
        siguiente.delete("historial");
        return siguiente;
      },
      { replace: true },
    );
  };

  /** Los departamentos sin Aprobador del día (2026-12-01): un solo aviso y una entrada en «N alertas». */
  const departamentosSinAprobador: string[] = multirol
    ? departamentos.filter((opcion) => !opcion.estado).map((opcion) => opcion.nombre)
    : jornadasDelDia.filter((una) => !una.conAprobador).map((una) => una.departamentoNombre);
  const alertas = alertasDeJornada(jornada?.secciones ?? [], departamentosSinAprobador, puedeAsignarAprobador);
  const irAAsignarAprobador = () => navegar("/home/administracion/usuarios");
  /** «Edición habilitada» o «Solo lectura» del panel, con o sin aprobación. */
  const modoPanel = aprobacion
    ? modoDelPanel(aprobacion.estado, esAprobador)
    : editables > 0
      ? "Edición habilitada"
      : "Solo lectura";

  return (
    <section className="app-page-shell">
      {/* El chip «Perfil» dice quién mira. En un sistema cuyo encargo nació del aislamiento
          de la información, esa línea no es adorno. */}
      <HeaderPage
        kicker="Cuadro de Colores"
        titulo="Jornada del Día"
        subtitulo={
          vistaAprobador && aprobacion
            ? subtituloAprobador(aprobacion.estado)
            : "La jornada completa. Puede asignar personal en los formularios en los que su departamento participa; el resto se muestra en lectura."
        }
        perfil={multirol && nombreActivo ? nombreActivo : rolDePantalla(ROLES_DE_CARGA)}
        debajo={
          /*
            Quien aprueba o llena más de un departamento elige en pestañas (2026-11-18). Quien llena
            uno solo y la Dirección ven las tarjetas de las tres jornadas, de solo lectura
            (2026-11-19); el Aprobador puro, ninguna.
          */
          multirol ? (
            <SelectorDepartamentoJornada
              departamentos={departamentos}
              activo={departamentoActivo}
              onElegir={elegirDepartamento}
            />
          ) : (
            jornadasDelDia.length > 0 &&
            !vistaAprobador && (
              <TarjetasJornadasDelDia jornadas={jornadasDelDia} activo={departamentoActivo} />
            )
          )
        }
      />

      {/*
        LA FRANJA DE LA JORNADA (2026-12-01, plan `PLAN-jornada-dia-franja.md`): la misma de Registro
        de operativo. Reemplaza a los chips de la cabecera y a «Fecha del cuadro»: la fecha en
        palabras con su distintivo, el código y la semana debajo, y a la derecha los operativos,
        «N alertas ▾», el cierre por jornada, ‹ › y el calendario.
      */}
      <div className="overflow-hidden rounded-card border border-base-300 shadow-card" data-franja-dia>
        <FranjaJornada
          fecha={fecha}
          hoy={registro.estado?.hoy}
          abierta={registro.cargando ? null : registro.abierta}
          motivoBloqueo={null}
          rotulo="JORNADA DEL"
          subtitulo={
            cabecera
              ? `${cabecera.ordenTrabajo} · Semana ${cabecera.nroSemana}`
              : cargando
                ? "Cargando la jornada…"
                : "Sin jornada abierta"
          }
          sinDestino
          onCambiar={cambiarFecha}
          extra={
            <>
              {cabecera &&
                (esAprobador &&
                cabecera.personasDelDepartamento !== undefined &&
                cabecera.personasDelDepartamento !== null ? (
                  <span data-chip-personas="">
                    <Badge variante="ghost">
                      {chipPersonasDelDepartamento(cabecera.totalOperativos, cabecera.personasDelDepartamento)}
                    </Badge>
                  </span>
                ) : (
                  <Badge variante="ghost">
                    {cabecera.totalOperativos} {cabecera.totalOperativos === 1 ? "operativo" : "operativos"}
                  </Badge>
                ))}
              {cabecera && (
                <AlertasJornada
                  alertas={alertas}
                  kicker={`Jornada del ${fechaCorta}`}
                  onFiltrar={(codigo) => setFiltroAlerta(codigo)}
                  onAsignar={irAAsignarAprobador}
                />
              )}
              {chipDeCierre && (
                <ChipPlazo
                  sinIcono
                  estado={chipDeCierre.estado}
                  role={chipDeCierre.estado === "porCerrar" ? "alert" : "status"}
                  texto={chipDeCierre.texto}
                />
              )}
            </>
          }
        />
      </div>

      {sinJornada && (
        <Alert variante="info">
          No hay una jornada abierta para el {fecha}. El administrador debe
          abrir el cuadro del día.
        </Alert>
      )}

      {/*
        EL AVISO QUE SUSTITUYE A LA NOTIFICACIÓN. Va antes que el de RN-53 porque es el
        único de esta pantalla sobre el que el DMIT puede actuar ahora mismo.

        `role="status"` y no `role="alert"`: es un recuento que baja a medida que se
        asigna personal, no una condición de error que interrumpa. Lleva el número **y**
        las áreas en palabras (regla 6), de modo que quien no distinga el amarillo lee
        exactamente lo mismo.
      */}
      {esperando.operativos > 0 && (
        <Alert variante="warning">
          {esperando.operativos}{" "}
          {esperando.operativos === 1
            ? "operativo espera"
            : "operativos esperan"}{" "}
          personal que a su departamento le toca asignar:{" "}
          {esperando.areas.map((area) => NOMBRE_AREA[area]).join(", ")}. Cada
          fila lo indica en la columna Acciones.
        </Alert>
      )}

      {/*
        DEPARTAMENTO SIN APROBADOR (2026-11-19): para la Dirección, en neutro. Su personal en los
        formularios compartidos se marca «no requiere aprobación» y no bloquea a nadie.
      */}
      {departamentosSinAprobador.length > 0 && !vistaAprobador && (
        <div data-aviso-sin-aprobador>
          <Alert
            variante="warning"
            accion={
              puedeAsignarAprobador
                ? { texto: "Asignar aprobador", onClick: irAAsignarAprobador }
                : undefined
            }
          >
            <strong>
              {departamentosSinAprobador.length === 1
                ? "1 departamento sin aprobador"
                : `${departamentosSinAprobador.length} departamentos sin aprobador`}
            </strong>{" "}
            ({departamentosSinAprobador.join(", ")}): sus operativos no pasan por aprobación.
          </Alert>
        </div>
      )}

      {/* RN-53. Lo que falta se dice arriba, no solo dentro de cada sección. */}
      {cabecera && propiosVacios.length > 0 && (
        <Alert variante={puedeActuarSobreVacios ? "warning" : "info"}>
          {propiosVacios.length}{" "}
          {propiosVacios.length === 1
            ? "formulario propio sin operativos"
            : "formularios propios sin operativos"}
          : {propiosVacios.map((s) => `${s.numero}. ${s.nombre}`).join(" · ")}.
        </Alert>
      )}
      {cabecera && aportesVacios.length > 0 && (
        <Alert variante="info">
          {aportesVacios.length}{" "}
          {aportesVacios.length === 1 ? "aporte sin personal" : "aportes sin personal"}:{" "}
          {aportesVacios.map((s) => `${s.numero}. ${s.nombre}`).join(" · ")}. No se reclama:
          aportar personal a un formulario de otro departamento no es obligatorio.
        </Alert>
      )}
      {cabecera && leidosSinCarga.length > 0 && (
        <Alert variante="warning">
          {leidosSinCarga.length}{" "}
          {leidosSinCarga.length === 1
            ? "formulario no fue ingresado"
            : "formularios no fueron ingresados"}
          . Cada uno deja constancia en su sección, con el departamento
          responsable y la hora de cierre de su ventana.
        </Alert>
      )}

      {aviso && (
        <Alert
          variante={aviso.variante}
          titulo="No se pudo cargar la jornada"
          accion={{ texto: "Reintentar", onClick: () => void cargar() }}
        >
          {aviso.texto}
        </Alert>
      )}

      {!aprobacion && departamentoActivo !== null && cabecera && (
        <section
          aria-label="Estado de la jornada"
          className="flex flex-wrap items-center gap-3 rounded-card border border-l-4 border-base-300 bg-base-100 p-3 shadow-card"
          data-estado-sin-aprobador
        >
          <span
            aria-hidden="true"
            className="flex h-ctl-md w-10 shrink-0 items-center justify-center rounded-field bg-base-200 text-lg text-secondary"
          >
            {editables > 0 ? "✎" : "🔒"}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <b className="text-secondary" data-titulo-estado>
              {editables > 0 ? "Sin aprobación" : "Solo lectura"}
            </b>
            <p className="text-sm text-app-muted">
              Sin aprobador asignado: los operativos de {nombreActivo ?? "este departamento"} no pasan por aprobación.
            </p>
          </div>
        </section>
      )}

      {aprobacion && (
        <BarraAprobacion
          aprobacion={aprobacion}
          esAprobador={esAprobador}
          horaCierre={registro.estado?.horaCierre ?? null}
          procesando={procesandoAprobacion}
          onEnviar={abrirEnvio}
          onRetirar={() => void retirarEnvio()}
          onDevolver={() => setModalAprobacion({ modo: "devolver" })}
          onAprobar={() => setModalAprobacion({ modo: "aprobar" })}
          onReabrir={() => setModalAprobacion({ modo: "reabrir" })}
          onHistorial={() => setHistorialAbierto(true)}
        />
      )}
      {/*
        APORTE COMPARTIDO PENDIENTE (2026-11-16): lo que el cierre del cuadro reclamaría. Con él no
        se aprueba; el Aprobador devuelve la jornada con esta observación.
      */}
      {aprobacion?.aporteFaltante && aprobacion.estado !== "APROBADO" && (
        <Alert variante="warning" titulo="Falta el aporte de otro departamento">
          {aprobacion.aporteFaltante.texto}
          {esAprobador && aprobacion.estado === "EN_REVISION" &&
            " No se puede aprobar: devuelva la jornada con esta observación para que se complete."}
        </Alert>
      )}
      {/*
        REABIERTA FRENTE A DEVUELTA (2026-11-19): la reapertura dice su motivo como tal; la
        devolución conserva «Observación general».
      */}
      {aprobacion && esReabierta(aprobacion) && (aprobacion.motivo || aprobacion.general) ? (
        <Alert variante="warning">
          <strong>
            Motivo de reapertura · {aprobacion.motivo?.autor ?? aprobacion.general?.autor}:
          </strong>{" "}
          {aprobacion.motivo?.texto ?? aprobacion.general?.texto}
        </Alert>
      ) : (
        aprobacion?.estado === "DEVUELTO" &&
        aprobacion.general && (
          <Alert variante="warning" titulo={`Observación general de ${aprobacion.general.autor}`}>
            {aprobacion.general.texto}
          </Alert>
        )
      )}

      <DataPanel
        titulo={nombreActivo ? `Jornada · ${nombreActivo}` : "Jornada del día"}
        contador={jornada ? operativosVisibles : undefined}
        buscador={
          jornada
            ? {
                valor: busqueda,
                onCambio: setBusqueda,
                placeholder: "Buscar por id, persona o zonal…",
                etiqueta: "Buscar por identificador, persona o zonal",
              }
            : undefined
        }
        acciones={
          <>
            {jornada && (
              <span data-modo-panel>
                <Badge variante={modoPanel === "Edición habilitada" ? "success" : "ghost"}>{modoPanel}</Badge>
              </span>
            )}
            <Button
              variante="outline"
              onClick={() => void exportar()}
              cargando={exportando}
              deshabilitado={!jornada || exportando}
              motivoDeshabilitado={!jornada ? "No hay jornada que exportar en esta fecha." : null}
              title={
                vistaAprobador && aprobacion
                  ? `Solo los operativos de ${aprobacion.departamentoNombre}; respeta el formulario filtrado.`
                  : "Resumen, jornada y datos de sus formularios; respeta el formulario filtrado."
              }
            >
              {exportando ? "Exportando…" : "Exportar Excel"}
            </Button>
          </>
        }
        filtros={
          jornada && (
            <FilterBar hayFiltros={hayFiltros} ocultarSinFiltros onLimpiar={limpiarFiltros}>
              <FiltroJornada
                secciones={jornada.secciones}
                seleccionado={formulario}
                onSeleccionar={setFormulario}
              />
              <SegmentedControl
                id="filtro-estado-jornada"
                etiqueta="Mostrar"
                etiquetaOculta
                opciones={[
                  { valor: "todos", nombre: "Todos" },
                  { valor: "sinConductor", nombre: "Sin conductor" },
                  { valor: "conObservaciones", nombre: "Con observaciones" },
                ]}
                valor={filtroEstado}
                onCambiar={(valor) => setFiltroEstado(valor as FiltroEstadoFila)}
              />
              {filtroAlerta && (
                <Badge
                  variante="warning"
                  presionado
                  aria-label="Quitar el filtro de la alerta"
                  onClick={() => setFiltroAlerta(null)}
                >
                  Alerta: {alertas.find((una) => una.clave === filtroAlerta)?.titulo ?? filtroAlerta} ✕
                </Badge>
              )}
            </FilterBar>
          )
        }
        /* Regla 6: la leyenda traduce a palabras lo que el color señala. */
        nota="Las celdas en Amarillo de Alerta indican asignación logística pendiente; el borde marcado señala un vehículo obligatorio sin conductor. Todas llevan el motivo en el texto emergente. Aquí solo aparecen los formularios en los que su departamento participa."
      >
        <RevisionJornada.Provider value={revision}>
        <PorPersonaJornada.Provider value={vistaPorPersona}>
        <EdicionJornada.Provider value={edicion}>
        {cargando && !jornada ? (
          <Skeleton filas={6} etiqueta="Cargando la jornada…" />
        ) : (
        <TablaJornada
          secciones={secciones}
          mensajeVacio={
            cargando
              ? "Cargando la jornada…"
              : sinJornada
                ? "Sin jornada abierta para esta fecha."
                : hayFiltros
                  ? "Ningún operativo coincide con los filtros."
                  : "No hay formularios que mostrar con el filtro aplicado."
          }
          onEditarPersonal={(fila, seccion) => setEnPanel({ fila, seccion })}
          bloqueado={Boolean(motivoBloqueo)}
          motivoBloqueo={motivoBloqueo}
          editados={editados?.ids}
          departamentoNombre={nombreActivo}
        />
        )}
        </EdicionJornada.Provider>
        </PorPersonaJornada.Provider>
        </RevisionJornada.Provider>
      </DataPanel>

      {/* EL MODAL ÚNICO DEL FLUJO (2026-11-19): Enviar/Reenviar, Aprobar, Devolver y Reabrir. */}
      {modalAprobacion && modalAprobacion.modo !== "observar" && aprobacion && (
        <ModalFlujoAprobacion
          accion={
            modalAprobacion.modo === "enviar"
              ? aprobacion.estado === "DEVUELTO"
                ? "reenviar"
                : "enviar"
              : modalAprobacion.modo
          }
          fecha={fechaCorta}
          aprobacion={aprobacion}
          propiosVacios={propiosVacios.map((s) => ({ numero: s.numero, nombre: s.nombre }))}
          otras={otrasJornadas}
          textoInicial={
            modalAprobacion.modo === "devolver" ? aprobacion.aporteFaltante?.texto : undefined
          }
          onConfirmar={confirmarModal}
          onCancelar={() => setModalAprobacion(null)}
        />
      )}
      {modalAprobacion?.modo === "observar" && modalAprobacion.fila && aprobacion && (
        <ModalObservacion
          operativo={{
            identificador: modalAprobacion.fila.identificador,
            persona:
              modalAprobacion.fila.personal.map((p) => p.nombre).join(", ") || "Sin personal",
            punto: modalAprobacion.fila.puntoEncuentro,
          }}
          onConfirmar={confirmarModal}
          onCancelar={() => setModalAprobacion(null)}
        />
      )}
      {aprobacion && historialAbierto && (
        <HistorialAprobacion
          abierto
          fecha={fecha}
          departamento={aprobacion.departamento}
          onCerrar={() => setHistorialAbierto(false)}
        />
      )}

      {/*
        «EDITAR OPERATIVO» (2026-11-16): el mismo cajón de Mis operativos, sobre la Jornada. Espera a
        la jornada para saber si se puede guardar; si no, se abre en lectura con el porqué.
      */}
      {editarId !== null && jornada && (
        <EditarOperativoDrawer
          key={editarId}
          operativoId={editarId}
          abierto
          bloqueado={motivoEnEdicion ? true : undefined}
          avisoContexto={
            motivoEnEdicion ? (
              <Alert variante="warning">
                {motivoEnEdicion}. Puede consultar el operativo, pero no guardar cambios.
              </Alert>
            ) : undefined
          }
          onClose={cerrarEdicion}
          onGuardado={alGuardarEdicion}
        />
      )}

      {enPanel && (
        <PanelPersonalJornada
          fila={enPanel.fila}
          seccion={enPanel.seccion}
          fecha={fecha}
          roles={user?.rolCodes ?? []}
          // Si la ventana o el cuadro se cierran con el cajón abierto, «Guardar cambios» se apaga.
          motivoBloqueo={motivoBloqueo}
          onCerrar={() => setEnPanel(null)}
          onCambio={() => void cargar()}
        />
      )}
    </section>
  );
};

export default JornadaDiaPage;

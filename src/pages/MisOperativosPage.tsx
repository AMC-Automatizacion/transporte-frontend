/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Mis operativos
 * Archivo: MisOperativosPage.tsx
 * Responsabilidad: Pantalla P-02. Consultar, editar y retirar los operativos propios.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * CADA PERFIL VE **SUS** FILAS, Y ESO LO DECIDE EL SERVIDOR.
 *
 * `GET /operativos` llega ya recortado por rol (PER-02). Aquí no se descarta ninguna
 * fila por pertenecer a otro departamento: si el recorte viviera en esta pantalla,
 * bastaría con borrar una línea para leer el cuadro ajeno, y el aislamiento de la
 * información es el requisito que originó el encargo.
 *
 * Lo que sí se filtra aquí es lo que el funcionario escribe en la fila de filtros, sobre
 * las filas que el servidor ya le entregó.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LA MATRIZ CONSOLIDADA NO ESTÁ AQUÍ, Y SE DICE. El plan pide mostrar explícitamente que
 * es exclusiva de la Dirección. Sin esa línea, quien no la encuentra supone que el
 * sistema falla y termina pidiéndola por WhatsApp, que es el canal que se quiere cerrar.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import CamposCalculados from "../components/cuadro/CamposCalculados.tsx";
import { useConfirmarLiberacion } from "../hooks/useConfirmarLiberacion.tsx";
import type { GuardadoDelBorrador } from "../hooks/useBorradorAporte.ts";
import Alert from "../components/ui/Alert.tsx";
import Badge from "../components/ui/Badge.tsx";
import Button from "../components/ui/Button.tsx";
import ChipPlazo, { type EstadoPlazo } from "../components/ui/ChipPlazo.tsx";
import Field from "../components/ui/Field.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import Input from "../components/ui/Input.tsx";
import SegmentedControl from "../components/ui/SegmentedControl.tsx";
import { tonoDeCierre, type TonoCierre } from "../utils/registroConfigurable.util.ts";
import DetalleOperativoLectura from "../components/cuadro/DetalleOperativoLectura.tsx";
import CajonAportePersonal from "../components/cuadro/CajonAportePersonal.tsx";
import DrawerOperativo from "../components/cuadro/DrawerOperativo.tsx";
import EditarOperativoDrawer from "../components/cuadro/EditarOperativoDrawer.tsx";
import AccionesOperativo, {
  type AccionPrincipal,
} from "../components/cuadro/AccionesOperativo.tsx";
import PanelOperativos from "../components/cuadro/PanelOperativos.tsx";
import { useAdicionalOperativo } from "../hooks/useAdicionalOperativo.ts";
import { useTablaOperativos } from "../hooks/useTablaOperativos.ts";
import { useRetiroDeRegistro } from "../hooks/useRetiroDeRegistro.tsx";
import { compactarIdentificadores } from "../utils/rangoIdentificadores.util.ts";
import { esRegistroPorZonas } from "../utils/zonasDelBloque.util.ts";
import { useCatalogosFormulario } from "../hooks/useCatalogosFormulario.ts";
import { useCuadroDiario } from "../hooks/useCuadroDiario.ts";
import { ROLES_DE_MATRIZ } from "../config/matriz.ts";
import { useUser } from "../hooks/useUser.ts";
import { useRolesDeSesion } from "../hooks/useRolesDeSesion.ts";
import { useVentanaJornada } from "../hooks/useVentanaJornada.ts";
import { ROLES_DE_CARGA } from "../config/env.ts";
import type { Operativo } from "../interfaces/Operativo.ts";
import type { PersonaElegible } from "../interfaces/Personal.ts";
import { OperativoService } from "../services/operativo.service.ts";
import { PersonalService } from "../services/personal.service.ts";
import {
  accesoAlOperativo,
  motivoDeSoloLectura,
  puedeAportarA,
} from "../utils/accesoOperativo.util.ts";
import {
  presentarError,
  varianteDeAviso,
  type AvisoTexto,
} from "../utils/errorApi.util.ts";
import { fechaDeHoy, fechaDeJornadaPorDefecto, textoChipDeJornada } from "../utils/jornada.util.ts";
import {
  ATAJOS_RANGO,
  RANGO_MAX_DIAS_POR_DEFECTO,
  atajoActivo,
  busquedaConRango,
  errorDelRango,
  esUnSoloDia,
  rangoDeAtajo,
  rangoDeLaUrl,
  resumenDelRango,
  type RangoFechas,
} from "../utils/rangoFechas.util.ts";
import { COLUMNAS_LISTADO, fechaCorta } from "../utils/listadoOperativos.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";

/**
 * El chip de la ventana en el estado de `ChipPlazo` (DS de Ejecución, 2026-11-26), como en Registro de
 * operativo: con más de 30 min, abierto; hasta 30, por cerrar. El texto dice cuánto queda (regla 6).
 */
const PLAZO_DE_CIERRE: Record<TonoCierre, EstadoPlazo> = {
  info: "abierto",
  aviso: "porCerrar",
  error: "porCerrar",
};

/**
 * Se pide la jornada entera de una vez, y se filtra y pagina en memoria.
 *
 * 200 es el máximo que admite `PaginacionDto` en el servidor. Un departamento no llega a
 * esa cifra en un día —el cuadro completo de la AMC ronda las decenas—, pero si alguna
 * vez la superara, la pantalla **lo dice** en lugar de mostrar un listado incompleto con
 * aspecto de completo.
 */
const TAMANIO_MAXIMO_SERVIDOR = 200;

/**
 * Con un rango (2026-10-13) se piden TODAS sus páginas, una tras otra, para que el contador, los
 * filtros de columna y la paginación cubran el rango entero. El tope evita una carga sin fin: si
 * el rango tiene más, la pantalla lo dice con el mismo aviso de siempre.
 */
const MAX_PAGINAS_SERVIDOR = 10;

/** Por qué una fila de otro cuadro solo se consulta. */
const MOTIVO_CUADRO_CERRADO = "El cuadro de esa fecha ya está cerrado";

/** Espera tras el último cambio de fecha antes de consultar. */
const MS_ESPERA_RANGO = 400;

const MisOperativosPage = () => {
  /** El antetítulo nombra al departamento dueño de estos formularios. */
  const { user } = useUser();
  const { rolDePantalla } = useRolesDeSesion();
  const esDireccion = (user?.rolCodes ?? []).some((rol) => ROLES_DE_MATRIZ.includes(rol));

  /**
   * LA JORNADA QUE SE PROPONE ES LA DE MAÑANA, no la de hoy. RN-01.
   *
   * El cuadro se elabora la víspera, así que lo que este departamento está armando ahora
   * mismo es la jornada siguiente. Hasta el 2026-08-21 esta pantalla abría en HOY mientras
   * P-01 registraba en MAÑANA: **lo que se acababa de registrar no aparecía aquí**, y el
   * listado vacío se leía como un fallo de guardado.
   *
   * Es una propuesta, no una imposición: el selector de fecha la cambia, y hace falta —la
   * AMC arma el lunes desde el viernes—.
   *
   * DESDE EL 2026-10-13 ES UN RANGO Desde–Hasta, y la vista inicial sigue siendo la misma: los
   * dos extremos en el cuadro vigente. El servidor confirma cuál es el vigente y el rango
   * máximo (`GET /operativos/rango`); mientras responde rige la misma regla calculada aquí.
   * El rango se guarda en la URL (`?desde=&hasta=`) y se lee al cargar.
   */
  const [vigente, setVigente] = useState(() => fechaDeJornadaPorDefecto());
  const [rangoMaxDias, setRangoMaxDias] = useState(RANGO_MAX_DIAS_POR_DEFECTO);
  const rangoDeUrlRef = useRef(
    new URLSearchParams(window.location.search).has("desde"),
  );
  // Lo que se escribe en los dos campos…
  const [rango, setRango] = useState<RangoFechas>(() =>
    rangoDeLaUrl(window.location.search, fechaDeJornadaPorDefecto()),
  );
  // …y lo que se consulta, tras la espera y solo si es válido.
  const [rangoAplicado, setRangoAplicado] = useState<RangoFechas>(rango);
  const errorRango = errorDelRango(rango, rangoMaxDias);
  const unDia = esUnSoloDia(rangoAplicado);

  useEffect(() => {
    let vivo = true;
    Promise.resolve(OperativoService.rango())
      .then((datos) => {
        if (!vivo || !datos) return;
        setRangoMaxDias(datos.rangoMaxDias);
        setVigente((local) => {
          // Sin rango en la URL, la vista inicial se alinea con el vigente del servidor.
          if (!rangoDeUrlRef.current && datos.fechaVigente !== local) {
            const inicial = { desde: datos.fechaVigente, hasta: datos.fechaVigente };
            setRango(inicial);
            setRangoAplicado(inicial);
          }
          return datos.fechaVigente;
        });
      })
      .catch(() => {
        // Sin respuesta rige la regla local; el servidor valida igual.
      });
    return () => {
      vivo = false;
    };
  }, []);

  const [operativos, setOperativos] = useState<Operativo[]>([]);
  const [totalServidor, setTotalServidor] = useState(0);
  const [cargando, setCargando] = useState(true);

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * SE PUEDE LLEGAR CON UN FORMULARIO YA FILTRADO. 2026-08-25.
   *
   * De P-01 · Registro: el departamento que **aporta personal** a un formulario no puede
   * registrar en él, así que al pulsarlo se le trae aquí, que es donde su participación
   * tiene efecto. Sin el filtro llegaría al listado entero del día y tendría que buscar
   * su formulario entre los nueve.
   *
   * SE LEE UNA VEZ, AL MONTAR, y después manda el usuario: es una propuesta, no una
   * imposición. Si lo leyera en cada render, borrar el filtro a mano no serviría de nada
   * —volvería a ponerse solo— y la fila de filtros dejaría de obedecer.
   *
   * Se lee de `window.location` y no con `useSearchParams`: es una lectura ÚNICA al montar, y
   * atar la pantalla al enrutador obligaría a envolverla en un Router para poder probarla. Los
   * filtros, la página y el resaltado viven en `useTablaOperativos` desde el 2026-10-13.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const tabla = useTablaOperativos(operativos, () => {
    const formulario = new URLSearchParams(window.location.search).get("formulario");
    return formulario ? { formulario } : {};
  });
  const { setPagina, resaltar } = tabla;

  // Al cambiar el rango: espera, valida y vuelve a la página 1. Sin consulta si no es válido.
  useEffect(() => {
    if (errorDelRango(rango, rangoMaxDias)) return undefined;
    const espera = window.setTimeout(() => {
      setRangoAplicado((actual) =>
        actual.desde === rango.desde && actual.hasta === rango.hasta ? actual : rango,
      );
      setPagina(0);
    }, MS_ESPERA_RANGO);
    return () => window.clearTimeout(espera);
  }, [rango, rangoMaxDias, setPagina]);

  // El rango aplicado viaja a la URL sin recargar ni apilar historial.
  useEffect(() => {
    const busqueda = busquedaConRango(window.location.search, rangoAplicado);
    if (busqueda !== window.location.search) {
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${busqueda}${window.location.hash}`,
      );
    }
  }, [rangoAplicado]);

  /**
   * El cuadro cuyos chips se muestran (un solo día) o cuyo aviso de ventana se calcula (varios
   * días que incluyen el vigente). Con varios días no se muestran chips: los reemplaza el resumen.
   */
  const fechaDeCuadro = unDia ? rangoAplicado.desde : vigente;

  const { cuadro, cargando: cargandoCuadro, puedeEscribir } =
    useCuadroDiario(fechaDeCuadro);

  const [editando, setEditando] = useState<Operativo | null>(null);
  // PATRULLA (2026-09-18): «Agregar Personal» abre el panel en modo solo-personal aunque el que
  // mira sea el registrante (que si no vería el editor de generales completo).
  const [agregandoAPatrulla, setAgregandoAPatrulla] = useState(false);
  // «Ver detalle» (2026-10-13): el cajón se abre en SOLO LECTURA aunque la fila admita edición.
  const [consultaId, setConsultaId] = useState<number | null>(null);
  /*
    «EDITAR OPERATIVO» VIVE EN SU COMPONENTE (2026-11-16): `EditarOperativoDrawer` lleva el borrador
    del personal, el 409 con «Recargar datos», los errores y el guardado. Aquí queda lo del aporte y
    el adicional, que comparten catálogos y elegibles.
  */
  /** Operativo de la última consulta de personal. Ver el efecto de candidatos. */
  const operativoConsultado = useRef<number | null>(null);
  const [porRetirar, setPorRetirar] = useState<Operativo | null>(null);

  const [candidatos, setCandidatos] = useState<PersonaElegible[]>([]);
  const [cargandoPersonal, setCargandoPersonal] = useState(false);
  const [avisoPersonal, setAvisoPersonal] = useState<string | null>(null);

  /** El error de CARGA del listado; los de las acciones son mensajes estándar o van en su cajón. */
  const [aviso, setAviso] = useState<AvisoTexto | null>(null);
  /**
   * Aviso breve tras guardar o retirar (abajo a la derecha, desaparece solo). El retiro también
   * va por aquí desde el 2026-10-15: `ModalExito` se retiró.
   */

  /*
   * EL REGISTRO DE LA JORNADA QUE SE MIRA (2026-12-01, RN-56 por jornada). La fecha D cierra el día
   * D − 1 a la hora del departamento, y solo ella. Con un día, es el de esa fecha; con un rango,
   * cada fila trae su `admiteEdicion` del servidor, calculado con la misma regla.
   */
  const jornada = useVentanaJornada(fechaDeCuadro, ROLES_DE_CARGA);

  /**
   * El ADICIONAL, en su cajón único (2026-08-20; hook compartido con P-01 desde el 2026-10-13).
   * Al registrarlo se recarga la lista y su fila se resalta (`cargar` se declara más abajo: el hook
   * llama siempre a la última versión de este aviso).
   */
  const adicional = useAdicionalOperativo({
    ventanaAbierta: jornada.abierta,
    alRegistrar: async (creado, aviso) => {
      toast.exito(aviso);
      await cargar();
      resaltar(creado.id);
    },
  });

  /**
   * El operativo cuyo formulario y horario gobiernan los catálogos y los elegibles.
   *
   * SOLO UNO DE LOS DOS PANELES ESTÁ ABIERTO A LA VEZ —abrir uno cierra el otro—, y de ahí que
   * `enPanel` sirva para los tres efectos que dependen de «qué formulario y qué horario se están
   * mirando»: catálogos, puntos de la zonal y personal elegible.
   */
  /*
    EL CAJÓN «EDITAR OPERATIVO» (operativo propio, sin «Ver detalle» ni «Agregar personal») tiene sus
    propios catálogos y elegibles: mientras está abierto, la página no los pide.
  */
  const enCajonEditar =
    editando != null &&
    consultaId !== editando.id &&
    !agregandoAPatrulla &&
    accesoAlOperativo(editando, user?.rolCodes ?? []) === "PROPIO";
  const editandoEnPagina = enCajonEditar ? null : editando;
  const enPanel = editandoEnPagina ?? adicional.origen;

  /**
   * Cierra la edición y descarta lo que no se guardó. El cajón ya preguntó si había cambios: aquí
   * solo se cierra.
   */
  const descartarEdicion = useCallback(() => {
    setEditando(null);
    setAgregandoAPatrulla(false);
  }, []);

  const catalogos = useCatalogosFormulario(
    enPanel?.formulario.codigo ?? null,
  );

  /**
   * `RN-56` y `RN-58` juntas: se edita y se retira **solo** con la ventana abierta y el
   * cuadro sin cerrar. Es la misma condición que en P-01, y por el mismo motivo: descubrir
   * el bloqueo al guardar obliga a repetir el trabajo.
   */
  const bloqueado = !puedeEscribir || !jornada.abierta;

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * EL ADICIONAL SE MIDE CON OTRA VARA, Y ES TODO EL SENTIDO DEL CAMBIO DEL 2026-08-20.
   *
   * Solo lo bloquea el CUADRO cerrado (RN-58); la ventana de carga (RN-56) no cuenta. Un
   * adicional se dispone por urgencia el mismo día en que se ejecuta, cuando la carga del
   * departamento ya cerró: exigirle la ventana lo haría imposible justo cuando hace falta.
   *
   * La excepción es **solo horaria**. El rol, la propiedad del formulario y el estado del
   * cuadro los sigue comprobando el servidor, y la auditoría anota si la ventana estaba
   * abierta o cerrada al crearlo.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const bloqueadoParaAdicional = !puedeEscribir;

  /** El chip de cierre de la jornada del día que se mira; con un rango o sin hora de cierre, ninguno. */
  const chipDeCierre: { estado: EstadoPlazo; texto: string } | null = (() => {
    const estado = jornada.estado;
    if (!unDia || cargandoCuadro || !estado || !jornada.abierta || !puedeEscribir) return null;
    const texto = textoChipDeJornada({
      abierta: true,
      fechaCierre: estado.fechaCierre,
      horaCierre: estado.horaCierre,
      hoy: estado.hoy,
      minutosRestantes: jornada.minutosRestantes,
    });
    if (!texto) return null;
    const cierraHoy = estado.fechaCierre === estado.hoy && jornada.minutosRestantes !== null;
    return {
      estado: cierraHoy ? PLAZO_DE_CIERRE[tonoDeCierre(jornada.minutosRestantes ?? 0)] : "abierto",
      texto: `⏱ ${texto}`,
    };
  })();

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * CON UN RANGO, CADA FILA ES DE SU CUADRO (2026-10-13).
   *
   * El servidor dice por fila si admite edición (`admiteEdicion`: no cerrada, cuadro vigente y
   * ventana abierta). Sin ese dato —respuesta anterior— rige la vara de siempre, la del cuadro
   * que se mira. Una fila de un cuadro CERRADO o PASADO solo se consulta: «Ver» y «Eliminar»
   * apagado con su motivo. La del vigente con la ventana cerrada conserva el comportamiento y
   * los textos de siempre.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const bloqueadoFila = useCallback(
    (operativo: Operativo): boolean =>
      operativo.admiteEdicion === undefined ? bloqueado : !operativo.admiteEdicion,
    [bloqueado],
  );
  // Sin el dato del servidor no se distingue «cerrado o pasado»: rige el comportamiento de siempre.
  const cuadroCerradoFila = useCallback(
    (operativo: Operativo): boolean =>
      operativo.admiteEdicion !== undefined &&
      (operativo.cuadroEstado === "CERRADO" || operativo.cuadroFecha !== vigente),
    [vigente],
  );
  /**
   * El adicional se salta la ventana y se dispone el día de la ejecución (regla 11): se ofrece
   * en el cuadro de HOY y en el vigente mientras no estén cerrados, como hasta ahora.
   */
  const adicionalBloqueadoFila = useCallback(
    (operativo: Operativo): boolean =>
      operativo.cuadroEstado === undefined
        ? bloqueadoParaAdicional
        : operativo.cuadroEstado === "CERRADO",
    [bloqueadoParaAdicional],
  );
  const ofreceAdicionalFila = useCallback(
    (operativo: Operativo): boolean =>
      operativo.admiteEdicion === undefined || operativo.cuadroFecha >= fechaDeHoy(),
    [],
  );

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * QUÉ PUEDE HACER ESTA PERSONA CON CADA FILA. 2026-08-25, PER-06.
   *
   * Hasta hoy la respuesta era «lo mismo con todas»: P-02 solo traía operativos del
   * propio departamento. Desde que el formulario 4 admite el cupo del DMIT, la patrulla
   * ECU llega también a quien **solo puede poner personal**, y ofrecerle «Editar» sería
   * ofrecerle un 403 con el formulario ya escrito.
   *
   * SE CALCULA POR FILA Y NO UNA VEZ, porque una misma persona puede ser dueña de unos
   * formularios y aportar a otros: quien tenga DMIP Operativos y DMIT ve las dos cosas
   * en la misma tabla.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const accesoDe = useCallback(
    (operativo: Operativo) =>
      accesoAlOperativo(operativo, user?.rolCodes ?? []),
    [user],
  );

  // Solo cuenta la última consulta: si el rango cambia mientras otra responde, esa se descarta.
  const consultaVigenteRef = useRef(0);

  const cargar = useCallback(async () => {
    const consulta = ++consultaVigenteRef.current;
    setCargando(true);
    setAviso(null);

    try {
      const filas: Operativo[] = [];
      let total = 0;
      for (let numero = 1; numero <= MAX_PAGINAS_SERVIDOR; numero += 1) {
        const respuesta = await OperativoService.consultar({
          desde: rangoAplicado.desde,
          hasta: rangoAplicado.hasta,
          pagina: numero,
          tamanio: TAMANIO_MAXIMO_SERVIDOR,
        });
        if (consulta !== consultaVigenteRef.current) return;
        filas.push(...respuesta.datos);
        total = respuesta.meta.total;
        if (filas.length >= total || respuesta.datos.length === 0) break;
      }
      setOperativos(filas);
      setTotalServidor(total);
    } catch (fallo: unknown) {
      if (consulta !== consultaVigenteRef.current) return;
      const error = presentarError(fallo);
      setOperativos([]);
      setTotalServidor(0);
      // Una fecha sin jornada abierta no es un fallo: es un día sin cuadro.
      if (error.estado !== 404) {
        setAviso({ texto: error.mensaje, variante: varianteDeAviso(error.trato) });
      }
    } finally {
      if (consulta === consultaVigenteRef.current) setCargando(false);
    }
  }, [rangoAplicado]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  /**
   * Al abrir la edición se piden los puntos de **su** zonal.
   *
   * Sin esto el desplegable de punto nacería vacío: el valor del formulario apuntaría a un
   * punto que no está entre las opciones, y quien edita el horario vería desaparecer de la
   * pantalla el punto que ya tenía elegido, sin haberlo tocado.
   */
  const cargarPuntosDeZonales = catalogos.cargarPuntosDeZonales;
  // Las zonales (varias, 2026-09-21), no el operativo entero: al agregar personal `enPanel`
  // cambia de identidad y volvería a pedir los mismos puntos. La clave estable evita el bucle.
  const zonalesEnEdicionKey = (enPanel?.zonales ?? [])
    .map((zonal) => zonal.id)
    .join(",");

  useEffect(() => {
    const ids = zonalesEnEdicionKey
      ? zonalesEnEdicionKey.split(",").map(Number)
      : [];
    if (ids.length > 0) void cargarPuntosDeZonales(ids);
  }, [zonalesEnEdicionKey, cargarPuntosDeZonales]);

  /**
   * Los candidatos dependen del formulario **y del horario** del operativo que se edita.
   *
   * CORREGIDO EL 2026-08-11, igual que en P-01. Sin el horario el servidor solo descarta
   * por área y por ausencia, así que ofrecía a personas ya ocupadas en otro operativo del
   * mismo día. Aquí el horario se conoce desde el principio —lo trae el operativo— y se
   * actualiza si se cambia en el formulario.
   */
  const horario = {
    inicio: enPanel?.horaInicio ?? "",
    fin: enPanel?.horaFin ?? "",
  };

  useEffect(() => {
    if (!enPanel) {
      setCandidatos([]);
      return;
    }

    let vigente = true;

    // Recarga silenciosa al cambiar el horario, igual que en P-01: solo abrir otro
    // operativo vacía la lista y muestra «Consultando…». Ver el comentario de esa
    // pantalla para el porqué.
    const cambioDePoblacion = operativoConsultado.current !== enPanel.id;
    operativoConsultado.current = enPanel.id;

    if (cambioDePoblacion) {
      setCandidatos([]);
      setCargandoPersonal(true);
    }

    // RN-66: el ADICIONAL se pide SIN horario (por área y ausencia): ya no tiene uno único,
    // cada persona lleva el suyo. La EDICIÓN sí filtra por la ventana del operativo, que
    // conserva su envolvente.
    const esAdicional = Boolean(adicional.origen) && !editandoEnPagina;
    const conHorario =
      !esAdicional && Boolean(horario.inicio) && Boolean(horario.fin);

    PersonalService.consultarElegibles({
      formulario: enPanel.formulario.codigo,
      inicio: enPanel.cuadroFecha,
      ...(conHorario
        ? { horaInicio: horario.inicio, horaFin: horario.fin }
        : {}),
      // Al editar, sus propios códigos no cuentan en la ocupación del día (2026-10-31).
      excluirRegistro: editandoEnPagina?.grupoRegistro,
    })
      .then((personas) => {
        if (vigente) setCandidatos(personas);
      })
      .catch(() => {
        if (vigente) setCandidatos([]);
      })
      .finally(() => {
        if (vigente) setCargandoPersonal(false);
      });

    return () => {
      vigente = false;
    };
  }, [enPanel, editandoEnPagina, adicional.origen, horario.inicio, horario.fin]);

  /** Cambia el rango que se escribe; la consulta llega tras la espera, si es válido. */
  const cambiarRango = useCallback((nuevo: RangoFechas) => {
    setRango(nuevo);
    setEditando(null);
  }, []);

  // «Limpiar filtros» (2026-10-13) también devuelve el rango al cuadro vigente.
  const { limpiarFiltros: limpiarColumnas } = tabla;
  const limpiarFiltros = useCallback(() => {
    limpiarColumnas();
    setRango({ desde: vigente, hasta: vigente });
  }, [vigente, limpiarColumnas]);

  const atajoDelRango = atajoActivo(rango, vigente);

  /** Cuántos cuadros distintos abarca lo cargado, para el resumen de varios días. */
  const cuadrosDelRango = useMemo(
    () => new Set(operativos.map((operativo) => operativo.cuadroFecha)).size,
    [operativos],
  );

  /**
   * BUG #9 (2026-09-30): reemplaza en la lista de la jornada el operativo COMPLETO que devuelve una
   * mutación de personal (`asignarPersonal`/`retirarPersonal` traen el operativo con su personal al
   * día). El endpoint de LISTA puede devolver el operativo sin el detalle de personal, así que
   * `cargar()` no basta: sin esto la fila seguía diciendo «todavía no tiene personal asignado» aun
   * con asignados. Solo cambia ese operativo; el resto de la lista no se toca.
   */
  const empalmarEnLaLista = useCallback((actualizado: Operativo) => {
    setOperativos((previos) =>
      previos.map((operativo) =>
        operativo.id === actualizado.id ? actualizado : operativo,
      ),
    );
  }, []);

  const { ejecutar: conLiberacion, modal: modalLiberacion } =
    useConfirmarLiberacion();

  // «Agregar Personal» a una patrulla: abre el panel en modo solo-personal sobre un miembro del
  // grupo. El servidor adopta el `grupoRegistro`. 2026-09-18.
  const abrirAgregarPatrulla = useCallback((operativo: Operativo) => {
    setConsultaId(null);
    setEditando(operativo);
    setAgregandoAPatrulla(true);
  }, []);

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * EL GRUPO DE ACCIONES DE UNA FILA (2026-10-13), el mismo en todas: `AccionesOperativo`.
   *
   * La fila que no se puede escribir —cuadro cerrado o pasado, o la ventana cerrada— solo se
   * CONSULTA: «Ver» abre el cajón en solo lectura y «Eliminar» queda apagado en el menú con su
   * motivo. La excepción es «+ Adicional»: se salta la ventana y se dispone el día de la ejecución
   * (regla 11, RN-61), así que sigue ofreciéndose mientras su cuadro no esté cerrado.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const motivoBloqueoDe = useCallback(
    (operativo: Operativo): string =>
      cuadroCerradoFila(operativo)
        ? MOTIVO_CUADRO_CERRADO
        : "El registro de esta jornada ya cerró o el cuadro fue cerrado.",
    [cuadroCerradoFila],
  );

  /** Abre el cajón del operativo; con `consulta`, en solo lectura aunque la fila admita edición. */
  const abrirCajon = useCallback((operativo: Operativo, consulta: boolean) => {
    setAgregandoAPatrulla(false);
    setConsultaId(consulta ? operativo.id : null);
    setEditando(operativo);
  }, []);

  /**
   * «EDITAR OPERATIVO» DESDE LA JORNADA DEL DÍA (2026-11-12): el ✎ de su fila trae `?editar=<id>`
   * y aquí se abre el MISMO cajón de edición sobre ese operativo, en cuanto llega la lista. Se lee
   * una sola vez; si la fila no se puede editar (ventana, cuadro, otro departamento), se abre en
   * consulta y el cajón dice por qué.
   */
  const editarDeUrlRef = useRef(
    Number(new URLSearchParams(window.location.search).get("editar")) || null,
  );
  useEffect(() => {
    const id = editarDeUrlRef.current;
    if (id === null) return;
    const operativo = operativos.find((fila) => fila.id === id);
    if (!operativo) return;
    editarDeUrlRef.current = null;
    abrirCajon(
      operativo,
      bloqueadoFila(operativo) || accesoDe(operativo) !== "PROPIO",
    );
  }, [operativos, abrirCajon, bloqueadoFila, accesoDe]);

  /**
   * La nota «Comparte con X» (2026-10-19): abre el detalle del operativo con el que comparte. Si
   * no está en la lista cargada, se pide por su id; es del mismo ámbito (RN-48), así que se ve.
   */
  const verOperativoPorId = useCallback(
    async (operativoId: number) => {
      const enLista = operativos.find((uno) => uno.id === operativoId);
      try {
        abrirCajon(enLista ?? (await OperativoService.obtener(operativoId)), true);
      } catch (fallo) {
        mensaje.errorDe(fallo, { titulo: "No se pudo abrir el operativo" });
      }
    },
    [operativos, abrirCajon],
  );

  /** Por qué «+ Adicional» no aplica a esta fila, o `null` si aplica. */
  const motivoSinAdicional = (operativo: Operativo): string | null => {
    if (!operativo.formulario.admiteAdicionales)
      return "Este formulario no admite operativos adicionales.";
    if (operativo.esAdicional)
      return "Es un operativo adicional: los adicionales no se encadenan.";
    if (accesoDe(operativo) !== "PROPIO")
      return "Solo el departamento que registró el operativo puede crear un adicional.";
    if (!ofreceAdicionalFila(operativo)) return "El cuadro de esa fecha ya pasó.";
    if (adicionalBloqueadoFila(operativo)) return "El cuadro fue cerrado por la Dirección.";
    return null;
  };

  /**
   * El casillero «+ Adicional»: vacío en una fila de consulta, salvo que el adicional siga
   * disponible ahí (cuadro de hoy o vigente sin cerrar).
   */
  const casilleroAdicional = (operativo: Operativo) => {
    const consulta = bloqueadoFila(operativo);
    const disponible =
      ofreceAdicionalFila(operativo) && !adicionalBloqueadoFila(operativo);
    if (consulta && !disponible) return null;
    return {
      onClick: () => abrirAdicional(operativo),
      motivo: motivoSinAdicional(operativo),
    };
  };

  /** «Eliminar» del menú: apagado si la fila es de consulta o de otro departamento. */
  const eliminarDe = (operativo: Operativo) => ({
    onClick: () => setPorRetirar(operativo),
    motivo: bloqueadoFila(operativo)
      ? motivoBloqueoDe(operativo)
      : motivoDeSoloLectura(accesoDe(operativo), operativo.creadoPorRol),
  });

  /** Una fila suelta (o una copia del 8). */
  const accionesDeFila = (operativo: Operativo) => {
    const esPropio = accesoDe(operativo) === "PROPIO";
    const consulta = bloqueadoFila(operativo);
    const principal: AccionPrincipal = consulta
      ? {
          tipo: "ver",
          onClick: () => abrirCajon(operativo, true),
          motivo: `${motivoBloqueoDe(operativo)}: se abre en solo lectura.`,
        }
      : esPropio
        ? { tipo: "editar", onClick: () => abrirCajon(operativo, false) }
        : {
            // Quien APORTA no edita los generales: abre el mismo cajón en «solo personal».
            tipo: "personal",
            onClick: () => abrirCajon(operativo, false),
            motivo:
              motivoDeSoloLectura(accesoDe(operativo), operativo.creadoPorRol) ?? undefined,
          };
    return (
      <AccionesOperativo
        identificador={operativo.identificador}
        principal={principal}
        consulta={consulta}
        adicional={casilleroAdicional(operativo)}
        onVerDetalle={() => abrirCajon(operativo, true)}
        eliminar={eliminarDe(operativo)}
      />
    );
  };

  /**
   * Una fila de un LOTE que no es patrulla ni registro por zonas (el 8 con varias personas): la
   * acción principal una vez, en la cabeza, y en cada fila el «Eliminar» de su código. La PATRULLA
   * (5/6) y el registro por zonas van por `accionesDeRegistro` (2026-10-31). 2026-09-18, rehecho el
   * 2026-10-13.
   */
  const accionesDeFilaPatrulla = (
    operativo: Operativo,
    grupo: Operativo[],
    esCabeza: boolean,
  ) => {
    const cabeza = grupo[0];
    const esRegistrante = accesoDe(cabeza) === "PROPIO";
    // «Agregar Personal» es el APORTE de Instrucción: espejo de `reglaCupoCompartido`.
    const puedeAgregarPersonal = puedeAportarA(cabeza, user?.rolCodes ?? []);
    const consulta = bloqueadoFila(cabeza);

    let principal: AccionPrincipal | null = null;
    if (esCabeza) {
      principal =
        consulta || (!esRegistrante && !puedeAgregarPersonal)
          ? {
              tipo: "ver",
              onClick: () => abrirCajon(cabeza, true),
              motivo: consulta
                ? `${motivoBloqueoDe(cabeza)}: se abre en solo lectura.`
                : undefined,
            }
          : esRegistrante
            ? { tipo: "editar", onClick: () => abrirCajon(cabeza, false) }
            : { tipo: "personal", onClick: () => abrirAgregarPatrulla(cabeza) };
    }

    return (
      <AccionesOperativo
        identificador={operativo.identificador}
        principal={principal}
        consulta={consulta}
        adicional={esCabeza ? casilleroAdicional(cabeza) : null}
        onVerDetalle={() => abrirCajon(operativo, true)}
        // Quien registró la patrulla y además aporta a ella: «Agregar personal» va al menú.
        masAcciones={
          esCabeza && !consulta && esRegistrante && puedeAgregarPersonal
            ? [{ etiqueta: "Agregar personal", onClick: () => abrirAgregarPatrulla(cabeza) }]
            : []
        }
        eliminar={eliminarDe(operativo)}
      />
    );
  };

  /*
    REGISTRO POR ZONAS DEL 8 (2026-10-31): el operativo es UNO aunque tenga varios códigos. Sus
    acciones van una vez, en la celda combinada, y actúan sobre TODO el registro: «Editar» abre el
    cajón con todas sus zonas (`editarPorZonas`), «Ver detalle» el registro completo y «Eliminar»
    retira todos sus códigos (`useRetiroDeRegistro`). La patrulla 5/6 sigue por código.
  */
  const retiroRegistro = useRetiroDeRegistro((grupoRegistro) => {
    if (editando?.grupoRegistro === grupoRegistro) setEditando(null);
    void cargar();
  });
  const delRegistro = (cabeza: Operativo) =>
    operativos.filter((operativo) => operativo.grupoRegistro === cabeza.grupoRegistro);
  /*
    Y LA PATRULLA 5/6 (2026-10-31), con la misma regla: sus acciones van una vez, en la celda
    combinada «Todo el operativo», sobre toda la patrulla. Quien la registró: Editar, + Adicional,
    Ver detalle y Eliminar (y «Agregar personal» en el menú si además aporta). Quien solo APORTA
    (el DMIT): «Agregar personal» y Ver detalle, sin Eliminar.
  */
  const accionesDeRegistro = (cabeza: Operativo) => {
    const consulta = bloqueadoFila(cabeza);
    const esPropio = accesoDe(cabeza) === "PROPIO";
    const aporta =
      cabeza.formulario.esPatrulla && puedeAportarA(cabeza, user?.rolCodes ?? []);
    const ajeno = esPropio
      ? null
      : (motivoDeSoloLectura(accesoDe(cabeza), cabeza.creadoPorRol) ??
        "Este operativo lo administra el departamento que lo registró.");
    const principal: AccionPrincipal = consulta
      ? {
          tipo: "ver",
          onClick: () => abrirCajon(cabeza, true),
          motivo: `${motivoBloqueoDe(cabeza)}: se abre en solo lectura.`,
        }
      : esPropio
        ? { tipo: "editar", onClick: () => abrirCajon(cabeza, false) }
        : aporta
          ? { tipo: "personal", onClick: () => abrirAgregarPatrulla(cabeza) }
          : { tipo: "ver", onClick: () => abrirCajon(cabeza, true), motivo: ajeno ?? undefined };
    return (
      <AccionesOperativo
        identificador={compactarIdentificadores(delRegistro(cabeza).map((op) => op.identificador))}
        // Un registro por zonas de UN código se lee como una fila normal (2026-11-06): sin rótulo.
        rotulo={
          cabeza.formulario.esPatrulla || delRegistro(cabeza).length > 1
            ? "Todo el operativo"
            : undefined
        }
        principal={principal}
        consulta={consulta}
        adicional={!esPropio && aporta ? null : casilleroAdicional(cabeza)}
        onVerDetalle={() => abrirCajon(cabeza, true)}
        masAcciones={
          !consulta && esPropio && aporta
            ? [{ etiqueta: "Agregar personal", onClick: () => abrirAgregarPatrulla(cabeza) }]
            : []
        }
        eliminar={
          !esPropio && aporta
            ? null
            : {
                onClick: () => retiroRegistro.pedir(delRegistro(cabeza)),
                motivo: consulta ? motivoBloqueoDe(cabeza) : ajeno,
              }
        }
      />
    );
  };

  /**
   * Abre el panel del adicional. 2026-08-20.
   *
   * Cierra la edición si estaba abierta: los dos paneles comparten los efectos de
   * catálogos y elegibles, y tenerlos a la vez haría que uno pidiera los datos del otro.
   */
  const { abrir: abrirCajonAdicional } = adicional;
  const abrirAdicional = useCallback(
    (origen: Operativo) => {
      setEditando(null);
      setAvisoPersonal(null);
      abrirCajonAdicional(origen);
    },
    [abrirCajonAdicional],
  );

  /**
   * EL APORTE SE GUARDÓ (2026-10-29): aviso breve, cierre del cajón y relectura de la tabla. El
   * borrador y su lote los lleva `CajonAportePersonal`.
   */
  const alGuardarAporte = useCallback(
    async ({ operativo, mensaje: aviso }: GuardadoDelBorrador) => {
      toast.exito(aviso);
      descartarEdicion();
      await cargar();
      resaltar(operativo.id);
    },
    [descartarEdicion, cargar, resaltar],
  );

  /** «Editar operativo» se guardó: el cajón ya dio el aviso. Fila resaltada, cierre y relectura. */
  const alGuardarEdicion = useCallback(
    async (operativo: Operativo) => {
      resaltar(operativo.id);
      setEditando(null);
      await cargar();
    },
    [cargar, resaltar],
  );

  /**
   * QUÉ MODO DEL CAJÓN. «editar» para el operativo propio (y los generales de la patrulla propia);
   * «personal» para el aporte y el «Agregar Personal» de la patrulla: `CajonAportePersonal`, con
   * «Guardar cambios» en todas sus variantes (2026-10-29).
   */
  /** El aviso de una fila que solo se consulta (RN-56/RN-58): por qué no se puede editar. */
  const avisoDeCierre = (operativo: Operativo) =>
    bloqueadoFila(operativo) ? (
      <Alert variante="info">
        {cuadroCerradoFila(operativo)
          ? `El cuadro del ${fechaCorta(operativo.cuadroFecha)} ya está cerrado: puede consultar el operativo, pero no guardar cambios.`
          : cuadro && !cuadro.admiteEscritura
          ? `El cuadro del ${cuadro.fecha} fue cerrado por la Dirección: puede consultarlo, pero no guardar cambios.`
          : `El registro de la jornada del ${fechaCorta(operativo.cuadroFecha)} ya cerró: puede consultar el operativo, pero no guardar cambios.`}
      </Alert>
    ) : null;

  const modoCajon: "editar" | "personal" =
    editando != null && !agregandoAPatrulla && accesoDe(editando) === "PROPIO"
      ? "editar"
      : "personal";

  const confirmarRetiro = useCallback(async () => {
    if (!porRetirar) return;

    setAviso(null);

    // Si el servidor lo rechaza, la promesa falla y el MISMO modal de la confirmación lo muestra.
    const baja = await OperativoService.retirar(porRetirar.id, porRetirar.version);
    // PV-10: las dos bajas no son la misma noticia. Si la fila se conservó, quien la
    // retiró tiene que saberlo, y por qué.
    // Eliminado: éxito. Retirado sin eliminar: INFORMACIÓN (no se hizo lo que se pidió, y por qué).
    if (baja.eliminado) {
      toast.exito(`Operativo ${baja.identificador} eliminado. Su número queda libre para el siguiente registro.`);
    } else {
      toast.info(`Operativo ${baja.identificador} retirado del cuadro. No se elimina porque ya tiene ${baja.ordenesEmitidas === 1 ? "una orden emitida" : `${baja.ordenesEmitidas} órdenes emitidas`}: una orden ya comunicada no puede quedarse sin origen.`);
    }
    if (editando?.id === porRetirar.id) setEditando(null);
    setPorRetirar(null);
    // La recarga va aparte: el modal ya se cerró y un fallo al releer lo dice la propia página.
    void cargar();
  }, [porRetirar, editando, cargar]);


  return (
    <section className="app-page-shell">
      {/*
        PLANTILLA VISUAL (2026-10-24), hoy `HeaderPage` (DS de Ejecución, 2026-11-26). El chip de la
        ventana, el rango Desde–Hasta, sus atajos (`SegmentedControl`) y «Limpiar filtros» son el
        contexto de la pantalla y van a la derecha, en `acciones`.
      */}
      <HeaderPage
        kicker="Cuadro de Colores"
        titulo="Mis operativos"
        subtitulo="Los operativos que registró su departamento, por fecha o por rango."
        perfil={rolDePantalla(ROLES_DE_CARGA)}
        chips={
          /*
            UN SOLO DÍA: los chips del cuadro, como siempre. VARIOS DÍAS (2026-10-13): no hay un
            cuadro que nombrar; el resumen dice cuántos operativos y cuántos cuadros abarca.
          */
          unDia ? (
            <CamposCalculados
              cuadro={cuadro}
              cargando={cargandoCuadro}
            />
          ) : (
            <span role="status">
              <Badge variante="outline">
                {cargando
                  ? "Cargando…"
                  : resumenDelRango(rangoAplicado, operativos.length, cuadrosDelRango)}
              </Badge>
            </span>
          )
        }
        acciones={
          <>
            {/*
              Con la ventana abierta, cuánto queda, como chip (antes un aviso bajo la cabecera). Aquí
              se edita y se retira, y las dos cosas dejan de poderse a la misma hora. El adicional
              no —regla 11—. Con un rango, solo si incluye el cuadro vigente.
            */}
            {/* Desde el 2026-12-01 es el cierre de la jornada del día que se mira; con un rango, sin chip. */}
            {chipDeCierre && (
              <ChipPlazo
                sinIcono
                estado={chipDeCierre.estado}
                role={chipDeCierre.estado === "porCerrar" ? "alert" : "status"}
                texto={chipDeCierre.texto}
              />
            )}
            <Field etiqueta="Desde" htmlFor="fechaDesde">
              <Input
                type="date"
                compacto
                error={errorRango?.campo === "desde"}
                value={rango.desde}
                aria-invalid={errorRango?.campo === "desde"}
                aria-describedby={errorRango ? "errorRango" : undefined}
                onChange={(evento) => cambiarRango({ ...rango, desde: evento.target.value })}
              />
            </Field>
            <span className="pb-2 text-app-muted" aria-hidden="true">
              →
            </span>
            <Field etiqueta="Hasta" htmlFor="fechaHasta">
              <Input
                type="date"
                compacto
                error={errorRango?.campo === "hasta"}
                value={rango.hasta}
                aria-invalid={errorRango?.campo === "hasta"}
                aria-describedby={errorRango ? "errorRango" : undefined}
                onChange={(evento) => cambiarRango({ ...rango, hasta: evento.target.value })}
              />
            </Field>

            {/*
              Atajos anclados al cuadro vigente; el que coincide con el rango se marca. Con un rango
              a mano, ninguno (`valor` "").
            */}
            <SegmentedControl
              id="atajosRango"
              etiqueta="Atajos de fechas"
              etiquetaOculta
              opciones={ATAJOS_RANGO.map(({ clave, nombre }) => ({ valor: clave, nombre }))}
              valor={atajoDelRango ?? ""}
              onCambiar={(valor) => {
                const atajo = ATAJOS_RANGO.find(({ clave }) => clave === valor);
                if (atajo) cambiarRango(rangoDeAtajo(atajo.clave, vigente));
              }}
            />

            <Button
              variante="ghost"
              tamano="sm"
              onClick={limpiarFiltros}
              deshabilitado={!tabla.filtrando && rango.desde === vigente && rango.hasta === vigente}
            >
              Limpiar filtros
            </Button>

            {errorRango && (
              <p
                id="errorRango"
                className="w-full text-sm text-error"
                role="alert"
              >
                {errorRango.mensaje}
              </p>
            )}
          </>
        }
      />

      {/* RN-56 y RN-58. Se avisa antes de intentar editar, no al guardar. */}
      {/* El mismo aviso que muestra la vista previa de «Editar ventana de carga» (2026-10-07). */}
      {/*
        Con un rango (2026-10-13), el aviso de la ventana sale solo si el rango incluye el cuadro
        vigente: es el único que la ventana gobierna. Un solo día cerrado por la Dirección lo
        sigue diciendo.
      */}
      {/* Desde el 2026-12-01 el aviso es de la jornada del día que se mira; con un rango, cada fila lo dice. */}
      {!cargandoCuadro && !jornada.cargando && unDia && cuadro !== null && bloqueado && (
        <Alert variante="info">
          {!cuadro.admiteEscritura
            ? `El cuadro del ${cuadro.fecha} fue cerrado por la Dirección: puede consultarlo, pero no editarlo ni retirar operativos.`
            : `${jornada.estado?.mensaje ?? "El registro de esta jornada ya cerró."} Puede consultar el listado, pero no editar ni retirar operativos.`}
        </Alert>
      )}

      {totalServidor > operativos.length && (
        <Alert variante="warning">
          {unDia ? "La jornada" : "El rango"} tiene {totalServidor} operativos y esta pantalla muestra
          los primeros {operativos.length}. Informe al administrador: el
          listado necesita paginarse contra el servidor.
        </Alert>
      )}

      {aviso && (
        <Alert
          variante={aviso.variante}
          titulo="No se pudieron cargar los operativos"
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
        EL ADICIONAL, EN SU CAJÓN ÚNICO (2026-10-08): `DrawerOperativo` en modo «adicional», el de Órdenes
        de servicio. Pone la cabecera, el estado del pie, «Registrar adicional» y la confirmación
        de descarte; se monta solo mientras hay adicional, así cada apertura nace limpia. Los
        errores del servidor quedan dentro del cajón (`errorAdicional`), sin cerrarlo.
      */}
      {adicional.origen && (
        <DrawerOperativo
          modo="adicional"
          key={adicional.origen.id}
          {...adicional.cajon}
          origen={adicional.origen}
          catalogos={catalogos.catalogos}
          puntos={catalogos.puntos}
          cargandoPuntos={catalogos.cargandoPuntos}
          onZonalesElegidas={(zonalesIds) => {
            void catalogos.cargarPuntosDeZonales(zonalesIds);
          }}
          candidatos={candidatos}
          cargandoPersonal={cargandoPersonal}
          avisoPersonal={avisoPersonal}
          bloqueado={adicionalBloqueadoFila(adicional.origen)}
          ventanaCerrada={!jornada.abierta}
        />
      )}

      {/*
        EDITAR, EN EL CAJÓN ÚNICO (2026-10-08): `DrawerOperativo`, el mismo del adicional y de
        Registro de operativo. «editar» para el operativo propio —personal DIFERIDO, «Guardar
        cambios»—; «personal» para el aporte y el «Agregar Personal» de la patrulla, que guardan cada
        persona al instante. Se monta solo mientras hay operativo: cada apertura nace limpia y al
        cerrarse el foco vuelve al botón de la fila.

        «VER» Y «VER DETALLE» (2026-10-27) abren `DetalleOperativoLectura`: solo lo registrado, sin
        controles. «Editar» aparece ahí solo si la fila lo ofrecería (propia, ventana y cuadro
        abiertos) y abre este mismo cajón.
      */}
      {editando && consultaId === editando.id && (
        <DetalleOperativoLectura
          key={`${editando.id}-detalle`}
          operativo={editando}
          // PATRULLA (2026-10-27) y REGISTRO POR ZONAS (2026-10-31): todos sus códigos —mismo `grupoRegistro`— de la lista cargada.
          grupo={
            editando.esLote && (editando.formulario.esPatrulla || esRegistroPorZonas(editando))
              ? operativos
                  .filter((codigo) => codigo.grupoRegistro === editando.grupoRegistro)
                  .sort((una, otra) => una.identificador.localeCompare(otra.identificador))
              : undefined
          }
          onCerrar={descartarEdicion}
          avisoContexto={avisoDeCierre(editando)}
          onEditar={
            !bloqueadoFila(editando) && accesoDe(editando) === "PROPIO"
              ? () => abrirCajon(editando, false)
              : undefined
          }
        />
      )}
      {/*
        EL APORTE (2026-10-29): simple o patrulla, el mismo cajón con borrador y «Guardar cambios».
        Se monta por apertura: el borrador nace limpio cada vez.
      */}
      {editando && consultaId !== editando.id && modoCajon === "personal" && (
        <CajonAportePersonal
          key={`${editando.id}-personal`}
          operativo={editando}
          grupo={operativos.filter((o) => o.grupoRegistro === editando.grupoRegistro)}
          roles={user?.rolCodes ?? []}
          catalogos={catalogos.catalogos}
          puntos={catalogos.puntos}
          cargandoPuntos={catalogos.cargandoPuntos}
          onZonalesElegidas={(zonalesIds) => {
            void catalogos.cargarPuntosDeZonales(zonalesIds);
          }}
          candidatos={candidatos}
          cargandoPersonal={cargandoPersonal}
          bloqueado={bloqueadoFila(editando)}
          // La ventana o el cuadro se cerraron con el cajón abierto: por qué no se puede guardar.
          avisoContexto={avisoDeCierre(editando)}
          conLiberacion={conLiberacion}
          onCerrar={descartarEdicion}
          onGuardado={(guardado) => void alGuardarAporte(guardado)}
        />
      )}
      {/*
        «EDITAR OPERATIVO» (2026-11-16): el componente compartido con la Jornada del Día. Elige solo
        entre el cajón del operativo (personal diferido, zonas, lote del 8) y «Editar patrulla» (5/6),
        y lleva el 409 con «Recargar datos». Se monta por apertura: cada una nace limpia.
      */}
      {editando && enCajonEditar && (
        <EditarOperativoDrawer
          key={`${editando.id}-editar`}
          operativoId={editando.id}
          abierto
          operativo={editando}
          // Registro por zonas y patrulla: todos sus códigos —mismo `grupoRegistro`— de la lista cargada.
          grupo={operativos.filter((o) => o.grupoRegistro === editando.grupoRegistro)}
          bloqueado={bloqueadoFila(editando)}
          // La ventana o el cuadro se cerraron con el cajón abierto: por qué no se puede guardar.
          avisoContexto={avisoDeCierre(editando)}
          onClose={descartarEdicion}
          onGuardado={alGuardarEdicion}
          onOperativoAlDia={empalmarEnLaLista}
        />
      )}

      <PanelOperativos
        onVerOperativo={verOperativoPorId}
        titulo="Operativos registrados"
        // Sin contador en la cabecera (plantilla visual, 2026-10-24): el total va en el pie.
        tabla={tabla}
        columnas={COLUMNAS_LISTADO}
        // Con varios días (2026-10-13), una fila de cabecera por fecha en lugar de la columna.
        agruparPorFecha={!unDia}
        cargando={cargando}
        mensajeVacio={
          cargando
            ? "Cargando operativos…"
            : tabla.filtrando
              ? // Caso 4 del plan: el filtro no encontró nada, y se ofrece la salida.
                {
                  titulo: "Ningún operativo coincide con el filtro.",
                  accion: { texto: "Limpiar filtros", onClick: limpiarFiltros },
                }
              : // Caso 5: no hay nada que filtrar, hay que registrar. Con varios días, el rango.
                unDia
                ? "No hay operativos registrados en esta fecha. Regístrelos desde «Registro de operativo»."
                : "No hay operativos en ese rango."
        }
        acciones={accionesDeFila}
        accionesFilaPatrulla={accionesDeFilaPatrulla}
        accionesRegistro={accionesDeRegistro}
        pie={
          !unDia && (
            <p className="px-2 text-right text-xs text-app-muted">
              Ordenado por fecha (más reciente primero)
            </p>
          )
        }
        // La ayuda vivía fuera del panel; desde la plantilla visual (2026-10-24), en su pie. A la
        // Dirección no se le dice que la Matriz es suya (sistema de diseño, 2026-11-14).
        nota={
          esDireccion
            ? undefined
            : "La Matriz Consolidada del Día es exclusiva de la Dirección. Esta pantalla muestra únicamente los operativos de sus formularios."
        }
        porRetirar={porRetirar}
        onConfirmarRetiro={confirmarRetiro}
        onCancelarRetiro={() => setPorRetirar(null)}
      />

      {/* Transporte requerido (2026-10-07): liberar el transporte al cambiar el tipo. */}
      {modalLiberacion}
      {/* «¿Eliminar el operativo completo?» del registro por zonas (2026-10-31). */}
      {retiroRegistro.modal}
    </section>
  );
};

export default MisOperativosPage;

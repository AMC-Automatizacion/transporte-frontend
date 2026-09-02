/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: CuadroRegistroPage.tsx
 * Responsabilidad: Pantalla P-01. Registrar un operativo y ver el resultado inmediato.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * TRES COSAS PUEDEN BLOQUEAR LA CAPTURA, Y CADA UNA SE EXPLICA DISTINTO:
 *
 *   · **No hay jornada abierta.** No es un error: nadie ha abierto el cuadro del día.
 *     Aviso informativo, no rojo.
 *   · **La ventana de carga venció** (RN-56). Aviso con la hora, y los campos
 *     deshabilitados: es el caso 9 del plan.
 *   · **El cuadro está cerrado** (RN-58). Lo dice el propio cuadro en `admiteEscritura`.
 *
 * Ninguno se descubre al guardar. Capturar un operativo completo para recibir un `423`
 * es exactamente lo que hace que la gente vuelva al WhatsApp.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LO CAPTURADO NUNCA SE PIERDE. Un `409` de las reglas de descanso muestra el motivo del
 * servidor y deja el formulario intacto: la persona rechazada no entra, y todo lo demás
 * sigue escrito.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { FormikHelpers, FormikProps } from "formik";

import CamposCalculados from "../components/cuadro/CamposCalculados.tsx";
import FormularioOperativo from "../components/cuadro/FormularioOperativo.tsx";
import PanelEdicionOperativo from "../components/cuadro/PanelEdicionOperativo.tsx";
import SelectorFormulario from "../components/cuadro/SelectorFormulario.tsx";
import {
  comoValoresDeFormulario,
  OPCION_ADICIONALES,
  VALORES_INICIALES,
  type ValoresOperativo,
} from "../utils/valoresOperativo.util.ts";
import type { PersonaAgregada } from "../components/cuadro/SelectorPersonal.tsx";
import TablaOperativos from "../components/cuadro/TablaOperativos.tsx";
import AvisoVentana from "../components/common/AvisoVentana.tsx";
import ModalConfirmacion from "../components/common/ModalConfirmacion.tsx";
import ModalExito from "../components/common/ModalExito.tsx";
import Iconos from "../components/common/Iconos.tsx";
import { useCatalogosFormulario } from "../hooks/useCatalogosFormulario.ts";
import { useCuadroDiario } from "../hooks/useCuadroDiario.ts";
import { useFormulariosPermitidos } from "../hooks/useFormulariosPermitidos.ts";
import { useUser } from "../hooks/useUser.ts";
import { useVentanaCarga } from "../hooks/useVentanaCarga.ts";
import { ROLES_DE_CARGA } from "../config/env.ts";
import type { Operativo } from "../interfaces/Operativo.ts";
import {
  nombreDePersona,
  type PersonaElegible,
} from "../interfaces/Personal.ts";
import { OperativoService } from "../services/operativo.service.ts";
import { PersonalService } from "../services/personal.service.ts";
import {
  accesoAlOperativo,
  motivoDeSoloLectura,
} from "../utils/accesoOperativo.util.ts";
import { claseDeAviso, presentarError } from "../utils/errorApi.util.ts";
import { descripcionDelRetiro } from "../utils/listadoOperativos.util.ts";
import { NOMBRE_DIRECCION } from "../utils/personal.util.ts";
import {
  fechaDeJornadaPorDefecto,
  laJornadaSeAbriraSola,
} from "../utils/jornada.util.ts";

/**
 * Códigos con los que el servidor rechaza a UNA PERSONA, no al operativo.
 *
 * Son los ocho de composición y descanso de `codigos-error.ts`. Se distinguen por el
 * código y no por el texto: interpretar cadenas de mensaje sería frágil y el propio
 * manual de estilo del proyecto lo desaconseja.
 */
const RECHAZOS_DE_PERSONAL = [
  "PERSONA_NO_DISPONIBLE",
  "CONTRATO_NO_ADMITE_TURNO",
  "PATRULLA_CONSECUTIVA",
  "TOPE_SALIDAS_PESADAS",
  "SOLAPAMIENTO_HORARIO",
  "JORNADA_MAXIMA_SUPERADA",
  "CUPO_COMPARTIDO_SUPERADO",
  "AREA_NO_ADMITIDA",
];

const CuadroRegistroPage = () => {
  /** El antetítulo nombra al departamento dueño de estos formularios. */
  const { user } = useUser();

  /**
   * La jornada que se registra es la del **día siguiente**, y se puede cambiar.
   *
   * Hasta el 2026-08-11 esta pantalla fijaba la fecha de HOY, sin selector, así que
   * pedía una jornada que nadie abre: el administrador abre la del día siguiente. El
   * resultado era el aviso «no hay una jornada abierta» con la fecha equivocada, y sin
   * forma de corregirlo desde la interfaz. La regla y por qué se propone en vez de
   * imponerse están en `jornada.util.ts`.
   */
  const [fecha, setFecha] = useState(() => fechaDeJornadaPorDefecto());

  const {
    cuadro,
    cargando: cargandoCuadro,
    puedeEscribir,
    sinJornada,
    recargar: recargarCuadro,
  } = useCuadroDiario(fecha);

  /**
   * REGLA DEL 2026-08-11. Una jornada que todavía no existe **ya no bloquea**: el primer
   * registro la abre. Antes `sinJornada` deshabilitaba el formulario, así que el
   * registro que debía abrirla era justamente el que no se podía hacer.
   */
  const jornadaPorAbrir = sinJornada && laJornadaSeAbriraSola(fecha);
  // La ventana del rol de carga bajo el que se registra, no la del primero de la lista de
  // quien entra. Ver `useVentanaCarga`.
  const ventana = useVentanaCarga(ROLES_DE_CARGA);
  const { formularios, cargando: cargandoFormularios } =
    useFormulariosPermitidos();

  const [codigoElegido, setCodigoElegido] = useState<string | null>(null);
  const catalogos = useCatalogosFormulario(codigoElegido);

  /**
   * Horario capturado, para pedir el personal elegible con él.
   *
   * CORREGIDO EL 2026-08-11. La lista se pedía sin horario, así que el servidor solo
   * podía descartar por área y por ausencia: ofrecía a personas ya ocupadas en otro
   * operativo del mismo día y el cruce no aparecía hasta intentar asignarlas, cuando el
   * operativo ya estaba creado. Con el horario, `GET /personal/elegible` aplica las seis
   * reglas de descanso y **quien se cruza deja de ofrecerse**.
   *
   * Las dos horas van juntas o no van: el servidor rechaza media pareja, y con una sola
   * no se puede formar el rango.
   */
  const [horario, setHorario] = useState({ inicio: "", fin: "" });

  /**
   * Formulario y fecha de la última consulta. Distingue recargar de cambiar de población.
   *
   * Va la FECHA además del formulario porque las ausencias dependen del día: la
   * referencia sin horario de un día no sirve para contar los ocultos de otro.
   */
  const consultaAnterior = useRef<string | null>(null);

  /**
   * Lo mismo, para la tabla de operativos: distingue cambiar de formulario de recargarlo.
   *
   * VA SEPARADA DE `consultaAnterior` aunque la clave sea la misma. Aquélla gobierna el
   * personal elegible, que **también depende del horario**; ésta, la tabla de abajo, que
   * no. Compartirlas ataría dos consultas que se disparan por motivos distintos, y la
   * primera que cambiara de dependencias rompería la otra en silencio.
   */
  const consultaDeOperativos = useRef<string | null>(null);

  const [candidatos, setCandidatos] = useState<PersonaElegible[]>([]);
  const [cargandoPersonal, setCargandoPersonal] = useState(false);
  const [personalAgregado, setPersonalAgregado] = useState<PersonaAgregada[]>(
    [],
  );
  const [avisoPersonal, setAvisoPersonal] = useState<string | null>(null);

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * QUE LA ASIGNACIÓN SE GUARDÓ, DICHO EN PALABRAS. 2026-09-01.
   *
   * En modo aporte cada persona es un `POST` inmediato, y hasta hoy el éxito **no decía
   * nada**: la persona aparecía en la bandeja y ya. Quien aporta a un formulario ajeno
   * —el DMIT en la ECU y en la 6— entra a esta pantalla a poner a una persona y se va;
   * no vuelve a comprobar, así que ése es el único momento en que puede saberlo. El
   * fallo sí hablaba, desde siempre, por `avisoPersonal`.
   *
   * VA APARTE DE `avisoPersonal` Y NO ES UN CAMPO CON TONO. Los dos pueden convivir con
   * sentido —«se agregó a X» seguido de «a Y no se le pudo, porque…»— y fundirlos en un
   * estado obligaría a elegir cuál se pierde. Se limpian juntos al empezar cada acción.
   *
   * NO APLICA AL ALTA: allí el personal viaja con el operativo al pulsar «Registrar», y
   * anunciar un guardado que todavía no ocurrió sería mentir sobre el estado del
   * servidor. Por eso lo fijan solo los dos manejadores de abajo.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const [confirmacionPersonal, setConfirmacionPersonal] = useState<
    string | null
  >(null);

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * EL MODO APORTE, desde el 2026-08-31. PER-06.
   *
   * Cuando el formulario elegido es de los que este departamento **aporta** —el DMIT en
   * los formularios 4 y 6—, esta pantalla deja de servir para registrar y pasa a servir
   * para poner personal en lo que otro departamento ya registró.
   *
   * NO SE COMPRUEBA EL ROL, y es deliberado. Quién aporta y dónde lo dice
   * `t_formulario_rol`, y llega resuelto en `acceso`. Un `if (rol === DMIT_INSTRUCTOR)`
   * sería una segunda fuente de verdad sobre permisos que empezaría a divergir el día
   * que el negocio diera un cupo a otra dirección.
   * ═══════════════════════════════════════════════════════════════════════════════
   *
   * ═══════════════════════════════════════════════════════════════════════════════
   * Y DESDE EL 2026-09-01 POR LA TARDE ESTA LISTA ES LA ÚNICA, EN LOS DOS MODOS.
   *
   * Había dos: ésta, traída del servidor para el aporte, y `registrados`, memoria de la
   * sesión para el registro. Al pedirse que el registro también muestre lo que ya lleva
   * la jornada, la segunda dejó de tener contenido propio: sería un subconjunto de la
   * primera, mantenido a mano y capaz de contradecirla.
   *
   * QUIÉN PUEDE EDITAR CADA FILA YA NO ES OBVIO, y ése es el precio. Mientras la tabla
   * solo tuvo lo recién creado por quien miraba, la propiedad estaba garantizada; ahora
   * el formulario 4 trae también lo que registró el otro departamento que escribe en él,
   * y eso lo decide `accesoAlOperativo`, no la pantalla.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const [operativosDelFormulario, setOperativosDelFormulario] = useState<
    Operativo[]
  >([]);
  const [cargandoOperativos, setCargandoOperativos] = useState(false);
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * UN SOLO ESTADO PARA LOS DOS MODOS DE ABRIR EL PANEL, Y NO DOS PARECIDOS.
   *
   * En modo aporte se abre para poner personal en un operativo ajeno (PER-06); desde el
   * 2026-09-01 se abre también para **corregir uno propio** recién registrado. Son la
   * misma pregunta —«qué operativo está abierto»— y separarlas en dos estados dejaría
   * abierto el caso de tener los dos a la vez, que no significa nada.
   *
   * Lo que cambia es `soloPersonal` y a dónde va `onGuardar`, y las dos cosas se derivan
   * de `esAporte`, que es un modo de la pantalla entera: no pueden contradecirse.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const [enEdicion, setEnEdicion] = useState<Operativo | null>(null);

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * EL BORRADOR DE LA CAPTURA, GUARDADO MIENTRAS SE CORRIGE OTRA COSA. 2026-09-01.
   *
   * Desde hoy registrar y corregir ocupan **el mismo formulario**, así que los valores
   * del operativo que se edita caen sobre los campos donde alguien podía llevar medio
   * operativo tecleado. Sin esto, pulsar «Editar» borraría ese trabajo, y la cabecera
   * de este archivo promete lo contrario: «LO CAPTURADO NUNCA SE PIERDE».
   *
   * SE GUARDA SIEMPRE, ESTÉ VACÍO O NO. Comprobar si hay algo escrito para decidir si
   * merece la pena guardarlo añade una condición que puede equivocarse —¿cuenta el
   * formulario elegido?, ¿cuenta una hora suelta?— a cambio de no guardar un objeto
   * pequeño. Restaurar un borrador vacío deja el formulario vacío, que es lo correcto.
   *
   * VA EL PERSONAL TAMBIÉN. En alta el personal vive en `personalAgregado` y no se ha
   * enviado a ningún sitio; en edición lo sirve el operativo, porque allí cada persona
   * ya está guardada. Son dos orígenes distintos para el mismo hueco de la pantalla, y
   * el de la captura hay que apartarlo con los valores o se pierde igual.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const [borrador, setBorrador] = useState<{
    valores: ValoresOperativo;
    personal: PersonaAgregada[];
    horario: { inicio: string; fin: string };
  } | null>(null);
  /** Para leer lo tecleado en el instante de cambiar de modo. Ver `refFormik`. */
  const formularioRef = useRef<FormikProps<ValoresOperativo> | null>(null);

  /** El operativo cuya baja está esperando confirmación. */
  const [porRetirar, setPorRetirar] = useState<Operativo | null>(null);
  const [guardando, setGuardando] = useState(false);
  /** Una edición o una baja en vuelo. Apaga las acciones para no repetirlas. */
  const [procesando, setProcesando] = useState(false);
  const [avisoGeneral, setAvisoGeneral] = useState<{
    texto: string;
    clase: string;
  } | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  const formularioElegido = useMemo(
    () => formularios.find((formulario) => formulario.codigo === codigoElegido),
    [formularios, codigoElegido],
  );

  /** PER-06. Este departamento aporta personal al formulario elegido, no registra en él. */
  const esAporte = formularioElegido?.acceso === "COMPARTIDO";

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * LOS OPERATIVOS DEL FORMULARIO ELEGIDO, TRAÍDOS DEL SERVIDOR.
   *
   * SE PIDEN POR CÓDIGO Y NO SE FILTRAN EN MEMORIA. `GET /operativos?formulario=ECU`
   * acepta el código y aplica PER-02 del lado del servidor. Filtrar aquí contra el texto
   * visible es exactamente lo que dejaba la pantalla vacía en la patrulla 6.
   *
   * SE PIDE TAMBIÉN EN REGISTRO, Y NO SOLO EN APORTE, DESDE EL 2026-09-01 POR LA TARDE.
   *
   * Hasta entonces la tabla de abajo era memoria de la sesión: nacía vacía y solo crecía
   * con lo que se acababa de crear en esa pestaña. Recargar la página lo borraba, y quien
   * volvía tras el almuerzo registraba a ciegas, sin ver lo que ya llevaba el día. La
   * pregunta estaba planteada en el plan de esta pantalla —«¿memoria de la sesión, o que
   * sobreviva a una recarga?»— y el negocio la resolvió a favor de lo segundo.
   *
   * ES LA MISMA LLAMADA QUE YA HACÍA EL MODO APORTE. Lo único que cambió es que dejó de
   * condicionarse; el `catch`, la paginación y el criterio de pedir por código siguen
   * siendo los que ya estaban probados.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const cargarOperativosDelFormulario = useCallback(async () => {
    if (!formularioElegido) {
      setOperativosDelFormulario([]);
      consultaDeOperativos.current = null;
      return;
    }

    /*
      ═══════════════════════════════════════════════════════════════════════════════
      CAMBIAR DE FORMULARIO VACÍA LA TABLA; RECARGARLA NO. 2026-09-01, tarde.

      Son dos cosas distintas y la diferencia se ve en pantalla. Al pulsar otra pestaña
      la respuesta tarda, y sin esto la tabla sigue mostrando los operativos del
      formulario ANTERIOR bajo el rótulo del nuevo: quien mira lee «2 · PMO» sobre una
      fila `OCF-…` y da por buena una mezcla que no existe. En una pantalla cuyo valor es
      la ojeada rápida, eso es peor que una tabla vacía medio segundo.

      Recargar la misma población es otro caso: ocurre en cada persona que se asigna, y
      vaciar ahí haría parpadear la tabla entera a cada clic.

      MISMO CRITERIO Y MISMO MECANISMO QUE `candidatos`, unas líneas más arriba: una
      referencia con la clave de la última consulta —formulario **y** fecha—, porque los
      operativos de un día no son los de otro aunque el formulario no cambie.
      ═══════════════════════════════════════════════════════════════════════════════
    */
    const clave = `${formularioElegido.codigo}|${fecha}`;
    const cambioDePoblacion = consultaDeOperativos.current !== clave;
    consultaDeOperativos.current = clave;

    if (cambioDePoblacion) setOperativosDelFormulario([]);

    setCargandoOperativos(true);

    try {
      const respuesta = await OperativoService.consultar({
        fecha,
        formulario: formularioElegido.codigo,
        pagina: 1,
        tamanio: 100,
      });
      setOperativosDelFormulario(respuesta.datos);
    } catch {
      // Una jornada que nadie abrió no es una avería: es un día sin cuadro. Lo dice el
      // mensaje de la tabla vacía, no un banner rojo sobre la pantalla de captura.
      setOperativosDelFormulario([]);
    } finally {
      setCargandoOperativos(false);
    }
  }, [formularioElegido, fecha]);

  useEffect(() => {
    void cargarOperativosDelFormulario();
  }, [cargarOperativosDelFormulario]);

  /**
   * Cambiar de formulario cierra la corrección y descarta el borrador.
   *
   * Los dos pertenecen al formulario que se abandona. Con el formulario compartido desde
   * el 2026-09-01, dejar la corrección abierta pintaría los datos de un operativo de la
   * ECU bajo la pestaña de la patrulla 6; y devolver el borrador tampoco serviría,
   * porque su zonal, su punto y su personal son de la otra población.
   */
  useEffect(() => {
    if (!enEdicion || !codigoElegido) return;
    if (enEdicion.formulario.codigo === codigoElegido) return;

    setEnEdicion(null);
    setBorrador(null);
    setHorario({ inicio: "", fin: "" });
  }, [codigoElegido, enEdicion]);

  /** El primero propio se elige solo: ahorra un clic en el noventa por ciento de los días. */
  useEffect(() => {
    if (codigoElegido || formularios.length === 0) return;

    const primero = formularios.find(
      (formulario) => formulario.acceso === "ESCRITURA",
    );
    if (primero) setCodigoElegido(primero.codigo);
  }, [formularios, codigoElegido]);

  /**
   * El personal elegible depende del formulario, de la fecha **y del horario**.
   *
   * ═══════════════════════════════════════════════════════════════════════════════
   * RECARGA SILENCIOSA AL CAMBIAR EL HORARIO. Es uno de los estados obligatorios de
   * FASE5 §8, y esta pantalla no lo implementaba: toda consulta vaciaba la lista y
   * mostraba «Consultando…». Como el horario se elige en dos desplegables, capturar un
   * operativo hacía parpadear la lista dos veces —una al fijar la hora de inicio y otra
   * al fijar la de fin—, y el parpadeo se confundía con un fallo.
   *
   * Cambiar de FORMULARIO sí vacía: es otra población, y dejar los de antes en pantalla
   * permitiría agregar a alguien que ya no corresponde a ese formulario.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  useEffect(() => {
    if (!codigoElegido) {
      setCandidatos([]);
      consultaAnterior.current = null;
      return;
    }

    let vigente = true;

    const clave = `${codigoElegido}|${fecha}`;
    const cambioDePoblacion = consultaAnterior.current !== clave;
    consultaAnterior.current = clave;

    if (cambioDePoblacion) {
      setCandidatos([]);
      setCargandoPersonal(true);
    }

    const conHorario = Boolean(horario.inicio) && Boolean(horario.fin);

    PersonalService.consultarElegibles({
      formulario: codigoElegido,
      inicio: fecha,
      ...(conHorario
        ? { horaInicio: horario.inicio, horaFin: horario.fin }
        : {}),
    })
      .then((personas) => {
        if (!vigente) return;

        setCandidatos(personas);
      })
      .catch((fallo: unknown) => {
        if (vigente) setCandidatos([]);
        if (vigente) {
          const error = presentarError(fallo);
          setAvisoGeneral({
            texto: error.mensaje,
            clase: claseDeAviso(error.trato),
          });
        }
      })
      .finally(() => {
        if (vigente) setCargandoPersonal(false);
      });

    return () => {
      vigente = false;
    };
  }, [codigoElegido, fecha, horario.inicio, horario.fin]);

  const bloqueado =
    cargandoCuadro ||
    !ventana.puedeEscribir ||
    (!puedeEscribir && !jornadaPorAbrir);

  const agregarPersona = useCallback((persona: PersonaElegible) => {
    setAvisoPersonal(null);
    setPersonalAgregado((actuales) => [
      ...actuales,
      {
        funcionarioId: persona.id,
        nombre: nombreDePersona(persona),
        // El teléfono lo resuelve el servidor al asignar (RN-34): aquí todavía no se
        // conoce, y **no se inventa**.
        telefono: null,
      },
    ]);
  }, []);

  const retirarPersona = useCallback((funcionarioId: number) => {
    setPersonalAgregado((actuales) =>
      actuales.filter((persona) => persona.funcionarioId !== funcionarioId),
    );
  }, []);

  /**
   * Sustituye una fila de la lista por la respuesta del servidor.
   *
   * LA `version` ES EL MOTIVO, no la estética. `PATCH` y `POST /personal` devuelven el
   * operativo con su versión nueva; si la fila de la tabla se queda con la vieja, el
   * siguiente guardado manda una versión caduca y el servidor responde 409 con razón.
   * Si el operativo no está en la lista —modo aporte, donde la tabla es otra— no hace
   * nada, que es lo correcto.
   */
  const empalmarEnLaLista = useCallback((actualizado: Operativo) => {
    setOperativosDelFormulario((actuales) =>
      actuales.map((fila) =>
        fila.id === actualizado.id ? actualizado : fila,
      ),
    );
  }, []);

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * PERSONAL SOBRE UN OPERATIVO QUE YA EXISTE. Modo aporte, PER-06.
   *
   * SE ESCRIBE EN EL SERVIDOR EN CADA CLIC, al revés que los dos manejadores de arriba.
   * Aquéllos componen un operativo que todavía no existe y guardan una lista en memoria
   * hasta que se pulsa «Registrar»; aquí el operativo ya está en la base y cada persona
   * es un `POST` inmediato, igual que hace P-02.
   *
   * EL CUPO NO SE COMPRUEBA AQUÍ. Son dos personas del área Instrucción en la ECU y una
   * en la patrulla 6, y lo hace cumplir el servidor con `CUPO_COMPARTIDO_SUPERADO`.
   * Repetir el número en la pantalla daría dos sitios que corregir el día que cambie.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const agregarPersonaAlOperativo = useCallback(
    async (persona: PersonaElegible) => {
      if (!enEdicion) return;

      setAvisoPersonal(null);
      setConfirmacionPersonal(null);

      try {
        const actualizado = await OperativoService.asignarPersonal(
          enEdicion.id,
          { funcionarioId: persona.id },
        );
        setEnEdicion(actualizado);
        empalmarEnLaLista(actualizado);
        /*
          EL MENSAJE NOMBRA A LA PERSONA Y AL OPERATIVO. «Guardado» a secas no distingue
          entre haber asignado a quien se quería y haber asignado a quien estaba al lado
          en la lista, que con treinta candidatos y `Enter` como atajo no es raro.
        */
        setConfirmacionPersonal(
          `Se agregó a ${nombreDePersona(persona)} al operativo ${actualizado.identificador}.`,
        );
        await cargarOperativosDelFormulario();
      } catch (fallo: unknown) {
        setAvisoPersonal(presentarError(fallo).mensaje);
      }
    },
    [enEdicion, empalmarEnLaLista, cargarOperativosDelFormulario],
  );

  const retirarPersonaDelOperativo = useCallback(
    async (funcionarioId: number) => {
      if (!enEdicion) return;

      setAvisoPersonal(null);
      setConfirmacionPersonal(null);

      /*
        EL NOMBRE SE TOMA ANTES DE LLAMAR, porque después ya no está: la respuesta trae el
        operativo **sin** esa persona. Solo se dispone del identificador del funcionario.
      */
      const retirada = enEdicion.personal.find(
        (persona) => persona.funcionarioId === funcionarioId,
      );

      try {
        const actualizado = await OperativoService.retirarPersonal(
          enEdicion.id,
          funcionarioId,
        );
        setEnEdicion(actualizado);
        empalmarEnLaLista(actualizado);
        setConfirmacionPersonal(
          retirada
            ? `Se retiró a ${retirada.nombre} del operativo ${actualizado.identificador}.`
            : `Se retiró a la persona del operativo ${actualizado.identificador}.`,
        );
        await cargarOperativosDelFormulario();
      } catch (fallo: unknown) {
        setAvisoPersonal(presentarError(fallo).mensaje);
      }
    },
    [enEdicion, empalmarEnLaLista, cargarOperativosDelFormulario],
  );

  /**
   * Cambiar de jornada vacía lo capturado y lo ya registrado.
   *
   * Las dos cosas pertenecen a un día concreto: el personal se evaluó contra las reglas
   * de descanso de esa fecha, y arrastrarlo al día siguiente ofrecería para el jueves a
   * quien se declaró elegible para el miércoles. El listado de operativos es de la
   * jornada que se acaba de abandonar, y dejarlo en pantalla haría creer que pertenece
   * a la nueva —hasta que llegue la consulta del día nuevo, que puede tardar—.
   *
   * Y CIERRA LA CORRECCIÓN, desde el 2026-09-01 por la tarde. El operativo abierto es de
   * la jornada que se abandona: con el formulario compartido, dejarlo abierto mostraría
   * los datos de un día bajo el rótulo de otro. El borrador se va con él, por lo mismo.
   */
  const cambiarJornada = useCallback((nueva: string) => {
    setFecha(nueva);
    setPersonalAgregado([]);
    setOperativosDelFormulario([]);
    setEnEdicion(null);
    setBorrador(null);
    setHorario({ inicio: "", fin: "" });
    setAvisoPersonal(null);
    setAvisoGeneral(null);
  }, []);

  const registrar = useCallback(
    async (
      valores: ValoresOperativo,
      ayudas: FormikHelpers<ValoresOperativo>,
    ) => {
      setGuardando(true);
      setAvisoGeneral(null);
      setAvisoPersonal(null);

      try {
        const operativo = await OperativoService.registrar({
          cuadroFecha: fecha,
          formularioCodigo: valores.formularioCodigo,
          horaInicio: valores.horaInicio,
          horaFin: valores.horaFin,
          zonalesIds: valores.zonalId === "" ? [] : [valores.zonalId],
          puntoEncuentroId:
            valores.punto === OPCION_ADICIONALES
              ? undefined
              : Number(valores.punto),
          puntoLibre:
            valores.punto === OPCION_ADICIONALES
              ? valores.puntoLibre
              : undefined,
          tipoControlId:
            valores.tipoControl === OPCION_ADICIONALES
              ? undefined
              : Number(valores.tipoControl),
          tipoLibre:
            valores.tipoControl === OPCION_ADICIONALES
              ? valores.tipoLibre
              : undefined,
          institucionesIds: valores.institucionesIds,
          // TODO O NADA, desde el 2026-08-11. El personal viaja con el operativo y el
          // servidor los guarda en una sola transacción. Antes se creaba el operativo y
          // se asignaba después, una petición por persona, capturando el rechazo de cada
          // una: al rechazarse alguien quedaba un operativo vacío en el cuadro y el
          // formulario se limpiaba igual, así que no había forma de corregir a esa
          // persona sin volver a teclear todo.
          personalIds: personalAgregado.map(
            (persona) => persona.funcionarioId,
          ),
          observaciones: valores.observaciones || undefined,
        });

        const ultimo = operativo;
        // ARRIBA, Y SIN VOLVER A CONSULTAR. El servidor devuelve el operativo completo,
        // así que pedir otra vez el listado sería una llamada para lo que ya tenemos; y
        // ponerlo el primero es lo que hace que quien encadena registros vea el suyo sin
        // buscarlo entre los que ya llevaba la jornada.
        setOperativosDelFormulario((actuales) => [ultimo, ...actuales]);

        // Si este registro abrió la jornada, se dice y se relee la cabecera: el estado y
        // la orden de trabajo los compone el servidor, y componerlos aquí duplicaría un
        // formato que no es nuestro. `jornadaPorAbrir` se evaluó antes de guardar, así
        // que sigue describiendo cómo estaba la jornada al empezar.
        if (jornadaPorAbrir) {
          setExito(
            `Operativo ${ultimo.identificador} registrado. Se abrió la jornada del ${fecha}.`,
          );
          recargarCuadro();
        } else {
          setExito(`Operativo ${ultimo.identificador} registrado.`);
        }

        // Se limpia todo **salvo el formulario elegido**: quien registra suele encadenar
        // varios del mismo. Volver a elegirlo cada vez cuesta un clic por operativo.
        //
        // SE DICE A QUÉ SE VUELVE, y no basta con `resetForm()` a secas desde el
        // 2026-09-01 por la tarde: `resetForm` sin argumentos repone `initialValues`, y
        // si quien registra había entrado a corregir algo, `initialValues` es el borrador
        // que se apartó entonces. El formulario se habría rellenado solo con lo que
        // acababa de registrarse.
        setBorrador(null);
        ayudas.resetForm({
          values: {
            ...VALORES_INICIALES,
            formularioCodigo: valores.formularioCodigo,
          },
        });
        setPersonalAgregado([]);
        catalogos.limpiarPuntos();
        // El horario vive fuera de Formik —lo necesita la consulta de personal—, así que
        // `resetForm` no lo alcanza. Sin esto los desplegables quedaban vacíos y la lista
        // seguía filtrada por el horario del operativo anterior, contando como ocultas a
        // personas descartadas por unas horas que ya no se veían en pantalla.
        setHorario({ inicio: "", fin: "" });
      } catch (fallo: unknown) {
        const error = presentarError(fallo);

        // El motivo se muestra JUNTO AL SELECTOR DE PERSONAL cuando el rechazo es de una
        // persona: es ahí donde hay que corregirlo, y un aviso en la cabecera obliga a
        // buscar a qué campo se refiere. Los demás fallos siguen arriba.
        if (RECHAZOS_DE_PERSONAL.includes(error.codigo)) {
          setAvisoPersonal(error.mensaje);
        } else {
          setAvisoGeneral({
            texto: error.mensaje,
            clase: claseDeAviso(error.trato),
          });
        }
        // `conservaCaptura` es cierto en todos los casos: no se limpia nada, ni el
        // personal agregado. Quien captura retira a la persona rechazada, elige otra y
        // reintenta sin volver a teclear el operativo.
      } finally {
        setGuardando(false);
      }
    },
    [fecha, personalAgregado, catalogos, jornadaPorAbrir, recargarCuadro],
  );

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * ENTRAR A CORREGIR: APARTAR EL BORRADOR Y CARGAR EL OPERATIVO. 2026-09-01, tarde.
   *
   * LO USAN LOS DOS BOTONES, el «Editar» de lo propio y el «Agregar Personal» del modo
   * aporte, porque los dos hacen la misma pregunta: qué operativo está abierto. Tenerlo
   * escrito dos veces en el JSX ya había dejado dos copias del comentario del horario.
   *
   * EL HORARIO SE SIEMBRA CON EL DEL OPERATIVO. `GET /personal/elegible` aplica las seis
   * reglas de descanso contra el rango que se le pase; sin él solo descarta por área y
   * por ausencia, y ofrecería a gente ya ocupada a esa hora. El rechazo aparecería al
   * asignar, cuando quien mira ya no entiende por qué se le ofreció.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const abrirEdicion = useCallback(
    (operativo: Operativo) => {
      setAvisoPersonal(null);
      setConfirmacionPersonal(null);
      setAvisoGeneral(null);

      // En aporte este formulario no se pinta, así que no hay captura que apartar ni
      // referencia que leer: el operativo se abre en el panel, como hasta ahora.
      if (!esAporte) {
        setBorrador({
          valores: formularioRef.current?.values ?? {
            ...VALORES_INICIALES,
            formularioCodigo: operativo.formulario.codigo,
          },
          personal: personalAgregado,
          horario,
        });
      }

      setEnEdicion(operativo);
      setHorario({ inicio: operativo.horaInicio, fin: operativo.horaFin });
    },
    [esAporte, personalAgregado, horario],
  );

  /**
   * Salir de la corrección y devolver el borrador a su sitio.
   *
   * NO SE BORRA `borrador` AQUÍ, y es lo que hace que funcione: mientras siga puesto es
   * el `valoresIniciales` del formulario, y `enableReinitialize` repone lo tecleado en
   * cuanto `enEdicion` se vacía. Se limpia al registrar, al cambiar de jornada y al
   * cambiar de formulario, que son los tres momentos en que ese borrador deja de tener
   * sentido.
   */
  const cerrarEdicion = useCallback(() => {
    setEnEdicion(null);
    setAvisoPersonal(null);
    setConfirmacionPersonal(null);

    if (borrador) {
      setPersonalAgregado(borrador.personal);
      setHorario(borrador.horario);
      return;
    }

    setHorario({ inicio: "", fin: "" });
  }, [borrador]);

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * CORREGIR SIN CAMBIAR DE PANTALLA. 2026-09-01.
   *
   * Hasta hoy la tabla de la sesión era solo lectura y para arreglar una hora mal
   * digitada había que ir a P-02. El wireframe de `FASE5` §4.1 ya dibujaba `[✎] [🗑]`
   * aquí desde el diseño; nunca se construyó ni se desmintió.
   *
   * NO SE RECARGA LA LISTA: SE EMPALMA LA RESPUESTA. Pedirla otra vez sería
   * una consulta para lo que ya se tiene: `PATCH` devuelve el operativo actualizado **con su
   * `version` nueva**. Volver a pedir el listado sería otra consulta para lo que ya
   * tenemos; y dejar la fila vieja sería peor que cosmético — el siguiente guardado
   * mandaría una versión caduca y el servidor respondería 409.
   *
   * NO RECIBE `ayudas` DESDE EL 2026-09-01 POR LA TARDE. Llamaba a `resetForm`, que con
   * un formulario compartido con la captura habría vaciado el borrador en vez de
   * devolverlo. Quien repone los campos es `cerrarEdicion`, por `enableReinitialize`.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const guardarEdicion = useCallback(
    async (valores: ValoresOperativo) => {
      if (!enEdicion) return;

      setProcesando(true);
      setAvisoGeneral(null);

      try {
        const actualizado = await OperativoService.editar(enEdicion.id, {
          version: enEdicion.version,
          horaInicio: valores.horaInicio,
          horaFin: valores.horaFin,
          zonalesIds: valores.zonalId === "" ? undefined : [valores.zonalId],
          puntoEncuentroId:
            valores.punto === OPCION_ADICIONALES || valores.punto === ""
              ? undefined
              : Number(valores.punto),
          puntoLibre:
            valores.punto === OPCION_ADICIONALES ? valores.puntoLibre : undefined,
          tipoControlId:
            valores.tipoControl === OPCION_ADICIONALES ||
            valores.tipoControl === ""
              ? undefined
              : Number(valores.tipoControl),
          tipoLibre:
            valores.tipoControl === OPCION_ADICIONALES
              ? valores.tipoLibre
              : undefined,
          institucionesIds: valores.institucionesIds,
          observaciones: valores.observaciones || undefined,
        });

        empalmarEnLaLista(actualizado);
        setExito(`Operativo ${actualizado.identificador} actualizado.`);
        cerrarEdicion();
      } catch (fallo: unknown) {
        const error = presentarError(fallo);
        setAvisoGeneral({
          texto: error.mensaje,
          clase: claseDeAviso(error.trato),
        });
      } finally {
        setProcesando(false);
      }
    },
    [enEdicion, empalmarEnLaLista, cerrarEdicion],
  );

  /**
   * PV-10. La baja borra de verdad mientras no haya orden emitida.
   *
   * Aquí es casi siempre el caso: son operativos de hace un minuto, sin órdenes, así que
   * el borrado es físico y **el secuencial vuelve a quedar libre**. Es justo lo que
   * necesita quien se equivocó al teclear y va a registrarlo otra vez. Las dos bajas no
   * son la misma noticia, y el mensaje lo dice.
   */
  const confirmarRetiro = useCallback(async () => {
    if (!porRetirar) return;

    setProcesando(true);
    setAvisoGeneral(null);

    try {
      const baja = await OperativoService.retirar(
        porRetirar.id,
        porRetirar.version,
      );

      setOperativosDelFormulario((actuales) =>
        actuales.filter((fila) => fila.id !== porRetirar.id),
      );
      // Si el operativo que se acaba de eliminar era el que estaba abierto, se cierra la
      // corrección **por el camino normal**: el borrador de la captura vuelve a los
      // campos. Vaciar `enEdicion` a secas dejaría el formulario con los datos de un
      // operativo que ya no existe.
      if (enEdicion?.id === porRetirar.id) cerrarEdicion();

      setExito(
        baja.eliminado
          ? `Operativo ${baja.identificador} eliminado. Su número queda libre para el siguiente registro.`
          : `Operativo ${baja.identificador} retirado del cuadro. No se elimina porque ya tiene ${baja.ordenesEmitidas === 1 ? "una orden emitida" : `${baja.ordenesEmitidas} órdenes emitidas`}: una orden ya comunicada no puede quedarse sin origen.`,
      );
      setPorRetirar(null);
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setAvisoGeneral({
        texto: error.mensaje,
        clase: claseDeAviso(error.trato),
      });
      setPorRetirar(null);
    } finally {
      setProcesando(false);
    }
  }, [porRetirar, enEdicion, cerrarEdicion]);

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * QUÉ PERSONAL PINTA EL FORMULARIO, SEGÚN EL MODO. 2026-09-01, tarde.
   *
   * En ALTA sale de `personalAgregado`, que es memoria: el operativo todavía no existe y
   * las personas viajan con él al pulsar «Registrar».
   *
   * En EDICIÓN sale **del operativo**, no de un estado propio, para que lo que se ve sea
   * siempre lo que el servidor acaba de confirmar. Es el mismo criterio que aplica
   * `PanelEdicionOperativo`, que sigue sirviendo al modo aporte y a P-02.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const personalDelFormulario = useMemo<PersonaAgregada[]>(
    () =>
      enEdicion
        ? enEdicion.personal.map((persona) => ({
            funcionarioId: persona.funcionarioId,
            nombre: persona.nombre,
            telefono: persona.telefono,
          }))
        : personalAgregado,
    [enEdicion, personalAgregado],
  );

  return (
    <section className="app-page-shell">
      {/*
        ═══════════════════════════════════════════════════════════════════════════════
        LA FECHA SUBE A LA DERECHA DEL TÍTULO. 2026-09-02.

        Ocupaba un renglón entero para sí sola, pegada al margen izquierdo, con el resto
        del ancho vacío: a 1440 px eran unos mil píxeles sin usar y una fila menos para el
        formulario, que es lo que esta pantalla existe para llenar deprisa (regla 14).

        ES EL PATRÓN QUE YA USA P-13, y por eso no se inventa uno: mismo `header` en dos
        columnas a partir de `md`, mismo `app-page-header-actions` —que es quien alinea a
        la derecha, y solo desde 768 px— y la misma pareja de rótulo y campo. Dos pantallas
        hermanas con el selector de fecha en sitios distintos obligan a buscarlo dos veces.

        EN MÓVIL SIGUE APILADO, y debe: `flex-col` hasta `md`, y la clase deja el campo
        alineado a la izquierda por debajo de ese ancho. Alinearlo a la derecha en 375 px
        lo separaría de su etiqueta sin ganar nada.
        ═══════════════════════════════════════════════════════════════════════════════
      */}
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <p className="page-heading-kicker text-sm font-semibold uppercase tracking-[0.18em]">
            {user?.rolName ?? "Departamento"}
          </p>
          <h1 className="page-heading-title text-2xl font-semibold">
            Registro de operativo
          </h1>
          <CamposCalculados
            cuadro={cuadro}
            cargando={cargandoCuadro}
          />
        </div>

        {/* La fecha se propone —la del día siguiente— y se dice que se propone: quien
            arma el cuadro debe poder ver de qué jornada está hablando sin deducirlo. */}
        <div className="app-page-header-actions flex">
          <div className="form-control">
            <label
              className="label"
              htmlFor="fechaCuadro"
            >
              <span className="label-text text-xs font-semibold uppercase tracking-[0.12em]">
                Fecha de la jornada
              </span>
            </label>
            <input
              id="fechaCuadro"
              type="date"
              className="input input-bordered input-sm"
              value={fecha}
              onChange={(evento) => cambiarJornada(evento.target.value)}
            />
          </div>
        </div>
      </header>

      {/* Se dice ANTES de capturar, no al guardar: que la jornada nazca de un registro
          es un hecho con consecuencias —la matriz del día sale de ahí— y quien lo
          provoca debe saberlo de antemano. */}
      {jornadaPorAbrir && (
        <div
          className="alert alert-info"
          role="status"
        >
          <span>
            La jornada del {fecha} todavía no está abierta. Se abrirá sola al
            registrar el primer operativo.
          </span>
        </div>
      )}

      {sinJornada && !jornadaPorAbrir && (
        <div
          className="alert alert-warning"
          role="status"
        >
          <span>
            La jornada del {fecha} ya pasó y no puede abrirse. El cuadro se arma
            para el día siguiente.
          </span>
        </div>
      )}

      {/* Caso 9 del plan: la ventana cerrada se avisa ANTES de capturar, con su hora. */}
      {!ventana.cargando && !ventana.puedeEscribir && (
        <div className="alert alert-info">
          <span>
            {ventana.mensaje}
            {ventana.horaCierre && ` Su ventana cierra a las ${ventana.horaCierre}.`}
          </span>
        </div>
      )}

      {/*
        Y CON LA VENTANA ABIERTA, CUÁNTO QUEDA. Es la pantalla donde más importa: aquí se
        captura un operativo entero, y empezarlo a las 14H55 termina en un `423` al
        guardar con todo escrito.
      */}
      {!ventana.cargando && <AvisoVentana cuentaAtras={ventana.cuentaAtras} />}

      {cuadro && !cuadro.admiteEscritura && (
        <div className="alert alert-warning">
          <span>
            El cuadro del {cuadro.fecha} fue cerrado por la Dirección y no admite
            modificaciones.
          </span>
        </div>
      )}

      {avisoGeneral && (
        <div
          className={`alert ${avisoGeneral.clase}`}
          role="alert"
        >
          <span>{avisoGeneral.texto}</span>
        </div>
      )}

      <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-md border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
        <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="app-section-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary/95">
            Formulario
          </h2>
        </div>

        <div className="app-data-panel-body flex flex-col gap-4 px-4 pb-4 pt-3 md:px-6">
          {cargandoFormularios ? (
            <span className="badge badge-ghost badge-sm">
              Cargando formularios…
            </span>
          ) : (
            <SelectorFormulario
              formularios={formularios}
              seleccionado={codigoElegido}
              onSeleccionar={setCodigoElegido}
              /*
                ═══════════════════════════════════════════════════════════════════
                UN FORMULARIO COMPARTIDO NO SE REGISTRA AQUÍ, PERO SÍ SE RESUELVE AQUÍ.

                El departamento que aporta personal —el DMIT en los formularios 4 y 6— no
                puede crear operativos: el servidor responde 403. Lo que sí le toca es
                poner a su gente, y eso ocurre sobre un operativo que ya existe.

                HASTA EL 2026-08-31 ESTO NAVEGABA A P-02, con el formulario ya filtrado.
                Se retiró por una razón concreta: el enlace mandaba el **código** —`ECU`—
                y P-02 filtraba comparando contra el **texto visible** de la columna,
                `4. PATRULLA ECU DIURNA`. Con la ECU casaba de milagro, porque el código
                es subcadena del nombre; con la patrulla 6 —código `REACN`, nombre
                «PATRULLA REACCIÓN NOCTURNA»— **no casaba**, y la pantalla salía vacía.

                Ahora se queda en esta pantalla: el formulario se abre en lectura y los
                operativos del día se traen del servidor **por código**, que es una llave
                estable y no depende de cómo se llame el formulario.
                ═══════════════════════════════════════════════════════════════════
              */
              onAportar={setCodigoElegido}
              deshabilitado={bloqueado}
            />
          )}

          {formularioElegido && (
            <>
              {/*
                PER-06. Se dice antes que nada: sin explicación, una pantalla que no deja
                registrar se lee como una avería.
              */}
              {esAporte && (
                <div
                  className="alert alert-info"
                  role="status"
                >
                  <span>
                    Su departamento <strong>aporta personal</strong> a este
                    formulario; los operativos los registra{" "}
                    {NOMBRE_DIRECCION[formularioElegido.rolDueno]}. Abajo están
                    los operativos del día: pulse{" "}
                    <strong>Agregar Personal</strong> en el que le corresponda y
                    se abrirá <strong>su</strong> formulario, en lectura salvo el
                    personal.
                  </span>
                </div>
              )}

              {/* Caso 2 del plan: la barra toma el color que entrega el servidor. */}
              <div
                aria-hidden="true"
                className="h-1.5 w-full rounded"
                style={{ backgroundColor: formularioElegido.colorFondo }}
              />

              {/* Caso 6 del plan: el aviso del condicionante nocturno. */}
              {formularioElegido.condicionanteNocturno && (
                <p className="text-xs text-base-content/70">
                  Este formulario exige conductor obligatorio si el horario entra
                  en la franja nocturna. La DAF lo asignará antes del cierre.
                </p>
              )}

              {/*
                ═══════════════════════════════════════════════════════════════════
                EN MODO APORTE NO SE PINTA ESTE FORMULARIO, Y ES LA CORRECCIÓN DEL
                2026-08-31 POR LA TARDE.

                La primera versión sí lo pintaba, vacío y bloqueado, para que se viera
                «el formulario». El resultado era que en pantalla quedaban DOS: éste,
                vacío y sin salida, y el del operativo al pulsar «Agregar Personal».

                Sobra el vacío. Es un formulario de ALTA para algo que este departamento
                no puede crear nunca —el servidor responde 403—, así que no hay nada que
                consultar en él: todos sus campos están en blanco. El formulario útil es
                el del operativo que ya existe, con sus datos, y ése lo abre el botón.
                ═══════════════════════════════════════════════════════════════════
              */}
              {!esAporte && (
                <>
                  {/*
                    ═══════════════════════════════════════════════════════════════════
                    SE DICE QUE SE ESTÁ CORRIGIENDO, Y QUE NO SE PERDIÓ NADA. 2026-09-01.

                    El formulario es el mismo que el de captura, así que sin este aviso
                    el único indicio del cambio de modo sería el rótulo del botón. Y la
                    segunda frase importa tanto como la primera: quien lleva medio
                    operativo tecleado necesita saber **antes** de mirar los campos que
                    lo suyo sigue guardado, o deshará la corrección por las dudas.

                    VA EN PALABRAS Y NO EN COLOR (regla 6), y `role="status"` para que el
                    lector de pantalla lo anuncie al entrar en el modo.
                    ═══════════════════════════════════════════════════════════════════
                  */}
                  {enEdicion && (
                    <div
                      className="alert alert-info"
                      role="status"
                    >
                      <span>
                        Está corrigiendo el operativo{" "}
                        <strong>{enEdicion.identificador}</strong>. Lo que estaba
                        capturando quedó guardado y vuelve al cancelar o al
                        guardar los cambios.
                      </span>
                    </div>
                  )}

                  {/*
                    ═══════════════════════════════════════════════════════════════════
                    UN SOLO FORMULARIO PARA REGISTRAR Y PARA CORREGIR. 2026-09-01, tarde.

                    Hasta esta mañana «Editar» abría `PanelEdicionOperativo` **debajo de
                    la tabla**, con una segunda instancia de este mismo componente. No
                    era un formulario distinto —el panel siempre envolvió a éste—, pero
                    en pantalla había dos, y para corregir una hora mal digitada había
                    que desplazarse hasta el final de la página y volver.

                    LO QUE CAMBIA CON EL MODO SON CINCO PROPIEDADES, y todas se derivan
                    de `enEdicion`: no pueden contradecirse entre sí. El componente ya
                    admitía `valoresIniciales` desde P-02; lo único que hacía falta era
                    decidir aquí qué valores le tocan.

                    EL PANEL NO DESAPARECE: sigue sirviendo al modo aporte, más abajo, y
                    a P-02 entera, donde es la pantalla y no un añadido.
                    ═══════════════════════════════════════════════════════════════════
                  */}
                  <FormularioOperativo
                    refFormik={formularioRef}
                    formularioCodigo={formularioElegido.codigo}
                    catalogos={catalogos.catalogos}
                    puntos={catalogos.puntos}
                    cargandoPuntos={catalogos.cargandoPuntos}
                    onZonalElegida={(zonalId) => {
                      if (zonalId === null) {
                        catalogos.limpiarPuntos();
                        return;
                      }
                      void catalogos.cargarPuntosDeZonal(zonalId);
                    }}
                    onHorarioElegido={(inicio, fin) =>
                      setHorario({ inicio, fin })
                    }
                    candidatos={candidatos}
                    cargandoPersonal={cargandoPersonal}
                    personalAgregado={personalDelFormulario}
                    /*
                      EN ALTA SE ACUMULA EN MEMORIA; EN EDICIÓN SE ESCRIBE EN EL ACTO.
                      No es una inconsistencia: al registrar no existe todavía el
                      operativo al que colgar a nadie, y al corregir sí, y cada persona
                      tiene su propio veredicto de descanso y puede fallar sola.
                    */
                    onAgregarPersona={
                      enEdicion
                        ? (persona) => void agregarPersonaAlOperativo(persona)
                        : agregarPersona
                    }
                    onRetirarPersona={
                      enEdicion
                        ? (funcionarioId) =>
                            void retirarPersonaDelOperativo(funcionarioId)
                        : retirarPersona
                    }
                    avisoPersonal={avisoPersonal}
                    confirmacionPersonal={confirmacionPersonal}
                    valoresIniciales={
                      enEdicion
                        ? comoValoresDeFormulario(enEdicion)
                        : borrador?.valores
                    }
                    textoAccion={enEdicion ? "Guardar cambios" : undefined}
                    onCancelar={enEdicion ? cerrarEdicion : undefined}
                    bloqueado={bloqueado}
                    guardando={enEdicion ? procesando : guardando}
                    onGuardar={enEdicion ? guardarEdicion : registrar}
                  />
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-md border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
        <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          {/*
            ═══════════════════════════════════════════════════════════════════════
            EL TÍTULO YA NO CAMBIA CON EL MODO, PORQUE LA TABLA YA NO CAMBIA.

            Decía «Registrados en esta sesión» en registro y «Operativos de este
            formulario» en aporte, y las dos frases eran literales: eran dos listas
            distintas. Desde el 2026-09-01 por la tarde es una sola, traída del servidor
            en los dos modos, así que la segunda frase describe también al primero.

            Y LA PRIMERA HABRÍA PASADO A SER FALSA. La tabla ya no recuerda lo de esta
            sesión: trae la jornada entera del formulario, incluida la de ayer por la
            tarde y la del compañero del otro turno. Dejar el rótulo viejo sería decirle
            a quien mira que puede borrar sin mirar porque «todo esto lo puse yo».
            ═══════════════════════════════════════════════════════════════════════
          */}
          <h2 className="app-section-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary/95">
            Operativos de este formulario
          </h2>

          {/*
            ═══════════════════════════════════════════════════════════════════════
            LA VISIÓN GENERAL DEL DÍA, A UN CLIC. 2026-09-01.

            Esta tabla trae un formulario; para ver dónde encaja lo que se está
            registrando hace falta la rejilla completa de los nueve. P-13 se abrió ese día
            a los tres roles departamentales justamente para esto.

            VA COMO ENLACE Y NO COMO BOTÓN porque navega. Y **no se comprueba el rol**:
            los tres que llegan a P-01 son exactamente los tres que P-13 admite desde ese
            día, así que nadie puede ver este enlace y rebotar al pulsarlo. Repetir la
            lista aquí sería una segunda fuente de verdad sobre permisos, que es el
            defecto que el modo aporte ya evita leyendo `acceso` en lugar del rol.

            Si algún día las dos listas se separaran, `rolesDeAdministracion.spec.ts` no
            lo vería: lo vería el usuario, rebotando. Conviene recordarlo antes de abrir
            P-01 a un cuarto rol.
            ═══════════════════════════════════════════════════════════════════════
          */}
          <Link
            to="/home/cuadro/jornada"
            className="btn btn-ghost btn-sm"
          >
            Ver la Jornada del Día
          </Link>
          {/*
            EL CONTADOR ES DE LOS DOS MODOS desde que la lista lo es. Es además la única
            señal de que la tabla se está releyendo: el listado no se vacía mientras llega
            la respuesta —eso haría parpadear la tabla en cada asignación de personal—,
            así que sin esto una recarga en curso no se distinguiría de una terminada.
          */}
          <span className="badge badge-ghost badge-sm">
            {cargandoOperativos
              ? "Cargando…"
              : `${operativosDelFormulario.length} en la jornada`}
          </span>
        </div>

        <div className="app-data-panel-body px-2 pb-4 pt-2 md:px-4">
          {esAporte ? (
            <TablaOperativos
              operativos={operativosDelFormulario}
              mensajeVacio={
                cargandoOperativos
                  ? "Cargando los operativos de la jornada…"
                  : "Todavía no hay operativos de este formulario en esta jornada. Los registra el departamento dueño; cuando existan, podrá asignarles a su gente aquí."
              }
              acciones={(operativo) => (
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  onClick={() => abrirEdicion(operativo)}
                  disabled={bloqueado}
                  title={
                    bloqueado
                      ? "La ventana de carga está cerrada o el cuadro fue cerrado."
                      : undefined
                  }
                >
                  Agregar Personal
                </button>
              )}
            />
          ) : (
            <TablaOperativos
              operativos={operativosDelFormulario}
              mensajeVacio={
                cargandoOperativos
                  ? "Cargando los operativos de la jornada…"
                  : "Todavía no hay operativos de este formulario en esta jornada. El primero que registre la abre."
              }
              acciones={(operativo) => {
                /*
                  ═══════════════════════════════════════════════════════════════════
                  CORREGIR AQUÍ MISMO, SIN IR A P-02. 2026-09-01.

                  LA PROPIEDAD YA NO ESTÁ GARANTIZADA, Y ÉSE ES EL CAMBIO DE LA TARDE.

                  Cuando esta tabla solo tenía lo que quien miraba acababa de registrar,
                  todas sus filas eran suyas por construcción. Ahora trae la jornada del
                  formulario tal como la devuelve el servidor, y el formulario 4 tiene
                  **dos departamentos que registran** desde el 2026-08-25: el DMIP verá
                  ahí filas del DMIT, y viceversa.

                  `exigirPropiedad` compara `oper_creado_por_rol` con el rol de quien
                  pide, así que pulsar «Editar» en una fila ajena daría un 403 que antes
                  no existía. Se decide con `accesoAlOperativo`, que es la misma utilidad
                  que usa P-02 y **no nombra ningún rol**: cruza `creadoPorRol` con
                  `user.rolCodes`, que es plural desde el 19-AGO.

                  LOS MISMOS BOTONES QUE P-02, A PROPÓSITO: «Editar» sin icono y
                  «Eliminar» con tacho. Las dos tablas hacen lo mismo y deben leerse
                  igual; inventar aquí otra disposición obligaría a aprenderla dos veces.
                  Las dos clases están en el inventario de FASE5 §2.2 (regla 1).
                  ═══════════════════════════════════════════════════════════════════
                */
                const acceso = accesoAlOperativo(operativo, user?.rolCodes ?? []);
                const motivoAjeno = motivoDeSoloLectura(
                  acceso,
                  operativo.creadoPorRol,
                );

                /*
                  QUIEN NO PUEDE, LO VE Y SABE POR QUÉ (regla 6). No se le quitan los
                  botones: se apagan con el motivo en `title`, que es lo que ya hacen los
                  otros dos bloqueos de esta misma pantalla. Ocultarlos produciría la
                  sorpresa de no encontrar una acción que en la fila de al lado sí está.
                */
                const impedido = bloqueado || procesando || motivoAjeno !== null;
                const motivo =
                  motivoAjeno ??
                  (bloqueado
                    ? "La ventana de carga está cerrada o el cuadro fue cerrado."
                    : undefined);

                return (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      /*
                        SUBE AL FORMULARIO, NO ABRE UN PANEL, desde el 2026-09-01 por la
                        tarde. La corrección ocurre arriba, en el mismo formulario con el
                        que se registra.
                      */
                      onClick={() => abrirEdicion(operativo)}
                      disabled={impedido}
                      title={motivo}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs text-error"
                      onClick={() => setPorRetirar(operativo)}
                      disabled={impedido}
                      title={motivo}
                    >
                      {/*
                        El icono acompaña, no sustituye (regla 13). Sin `aria-label` y sin
                        color propio: FontAwesome ya pone `aria-hidden`, y el rojo lo pone
                        `text-error` del botón, que el icono hereda por `currentColor`.
                      */}
                      <Iconos nombre="eliminar" />
                      Eliminar
                    </button>
                  </div>
                );
              }}
            />
          )}
        </div>
      </div>

      {/*
        PER-06. El mismo panel de P-02, en modo solo-personal: todo llega en lectura menos
        la asignación de gente, y el botón de guardar **no se pinta** —lo decide el propio
        `FormularioOperativo`—, porque el personal se guarda en cada clic y no hay nada
        que enviar al final.

        ═══════════════════════════════════════════════════════════════════════════════
        Y DESDE EL 2026-09-01 POR LA TARDE, **SOLO** EN MODO APORTE.

        Lo propio se corrige arriba, en el formulario de captura. Aquí el panel sigue
        siendo lo correcto porque en aporte ese formulario ni siquiera se pinta: no hay
        captura con la que compartirlo, el operativo es de otro departamento y llega
        entero en lectura menos el personal.

        Por eso `soloPersonal` ya no se deriva de `esAporte` sino que es `true`: dentro de
        esta rama son lo mismo, y dejarlo escrito como condición insinuaría que el panel
        puede pintar aquí un operativo propio, que es justo lo que dejó de hacer.
        ═══════════════════════════════════════════════════════════════════════════════
      */}
      {esAporte && enEdicion && (
        <PanelEdicionOperativo
          operativo={enEdicion}
          catalogos={catalogos.catalogos}
          puntos={catalogos.puntos}
          cargandoPuntos={catalogos.cargandoPuntos}
          onZonalElegida={(zonalId) => {
            if (zonalId === null) {
              catalogos.limpiarPuntos();
              return;
            }
            void catalogos.cargarPuntosDeZonal(zonalId);
          }}
          onHorarioElegido={(inicio, fin) => setHorario({ inicio, fin })}
          candidatos={candidatos}
          cargandoPersonal={cargandoPersonal}
          onAgregarPersona={(persona) => void agregarPersonaAlOperativo(persona)}
          onRetirarPersona={(funcionarioId) =>
            void retirarPersonaDelOperativo(funcionarioId)
          }
          avisoPersonal={avisoPersonal}
          confirmacionPersonal={confirmacionPersonal}
          bloqueado={bloqueado}
          /*
            SOLO PERSONAL: el operativo es de otro departamento y PER-08 dice que aportar
            personal no es tener el formulario.
          */
          soloPersonal
          guardando={guardando || procesando}
          /*
            NO HAY NADA QUE ENVIAR AL FINAL. Cada persona se guarda en su clic, y con
            `soloPersonal` el botón ni se pinta; el manejador está por contrato.
          */
          onGuardar={() => undefined}
          onCancelar={cerrarEdicion}
        />
      )}

      {/* Caso 2 de CU-03: la confirmación nombra el operativo, no pregunta en abstracto. */}
      <ModalConfirmacion
        abierto={porRetirar !== null}
        titulo="¿Eliminar este operativo?"
        mensaje={porRetirar ? descripcionDelRetiro(porRetirar) : ""}
        textoSi="Sí, eliminar"
        textoNo="Cancelar"
        procesando={procesando}
        onConfirmar={() => void confirmarRetiro()}
        onCancelar={() => setPorRetirar(null)}
      />

      {exito && (
        <ModalExito
          abierto
          mensaje={exito}
          onClose={() => setExito(null)}
        />
      )}
    </section>
  );
};

export default CuadroRegistroPage;

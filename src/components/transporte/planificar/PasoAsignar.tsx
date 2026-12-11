/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: PasoAsignar.tsx
 * Responsabilidad: Paso 2. Cubrir los operativos: «Asignar automáticamente» y ajustar a mano lo
 *                  que haga falta, con la línea de tiempo (o la tabla) de los conductores del día.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UNA ACCIÓN PRINCIPAL: «Asignar automáticamente». Corre el optimizador de siempre —propone y
 * confirma de una vez— y ese optimizador YA trabaja solo sobre los pendientes: lo asignado a mano
 * queda fijo. Las dos opciones («Usar conductores de libre», «Compartir vehículo») van en un menú
 * con su explicación, y el contador dice cuántas están activas.
 *
 * SUGERENCIA DE LIBRES. Si quedan pendientes con la opción de libres apagada, se SIMULA (sin
 * escribir nada) qué pasaría con ella: solo si se cubren más se ofrece «Usar conductor de libre»,
 * que la enciende y vuelve a asignar. Con la ventana cerrada la simulación responde 423 y no se
 * muestra nada.
 *
 * LO QUE SE CONSERVA. Asignar, cambiar y quitar por el cajón de candidatos; propios medios y pedir
 * priorización en ese cajón; hoja de ruta y operación del vehículo bajo cada conductor; las tareas
 * de taller pendientes, con su propio botón y su cajón (`DrawerTareaTaller`, 2026-10-16).
 * UN CAJÓN A LA VEZ: abrir candidatos, tarea u operación cierra los otros dos. Se retiraron los KPIs, «Por cubrir» con arrastre y
 * «Libres del día»: la columna «Sin conductor» y la barra de progreso dicen lo mismo con menos.
 *
 * SEGÚN EL PROTOTIPO (2026-11-25, plan `transporte-backend/docs/PLAN-planificar-dia-pasos-1-2.md`;
 * cómo se asigna no cambia):
 *   · Un solo indicador de lectura en el encabezado («🔒 Solo lectura hasta las 5:45 PM»); se retiró
 *     el banner. Los botones apagados dicen «Disponible a las 5:45 PM».
 *   · «⚙ Reglas de asignación» (antes «Opciones (n)», mismas dos opciones; el tooltip lista las
 *     reglas) y «✨ Asignar sugeridos (N)» (antes «Asignar automáticamente»: el mismo optimizar +
 *     confirmar). N sale de la propuesta que se pide en vista previa (no escribe).
 *   · «Sin conductor» en lista compacta (`FilaSinConductor`): la sugerencia de la propuesta con
 *     «Desde <base> llega en N min», «estimado (DMQ)» y su motivo; «Asignar» confirma solo esa
 *     asignación (`propuestaDeUna`); «Elegir otro ▾» asigna con `tramos/asignar`, como el cajón.
 *   · Tabla: Operativo · Horario · Punto · zona · Transporte · Conductor · Vehículo · acción.
 *   · Pie: «Continuar a fin del día →», que deja continuar con pendientes y lo dice (D5).
 *
 * DESIGN SYSTEM (2026-11-26): «⚙ Reglas» abre un `ui/Popover` con dos `Toggle`; «Línea de tiempo ·
 * Tabla» es un `SegmentedControl`; la tabla es `ui/Table` con fila de filtros; avisos en `Alert` y
 * horarios en 12 horas.
 *
 * VISTA DIVIDIDA (2026-11-27, plan `transporte-backend/docs/PLAN-planificar-paso2-vista-dividida.md`;
 * reemplaza la lista apilada «Sin conductor» y `FilaSinConductor`). Todo el paso cabe en una pantalla:
 *   · Franja de resumen en una línea: «N de M operativos cubiertos» con su barra, Sin conductor,
 *     Conductores con turno, Vehículos disponibles y «Ver turnos del mes».
 *   · Izquierda, «Por asignar» (`ListaPorAsignar`): tarjetas seleccionables por horario, zona o más
 *     personas; por omisión queda elegido el primer pendiente.
 *   · Derecha, «Conductores del día»: la barra «Asignando: …» (sugerencia de la propuesta, «Asignar
 *     sugerido», «Más opciones…» al cajón y «Dejar sin conductor») y la línea de tiempo con la
 *     columna Acción: «Libre» + «Asignar» u «Ocupado» con el motivo bajo el carril.
 *   · Pie fijo (`pieFijo`, D4) con «Quedan N sin conductor» y «Continuar…».
 * CÓMO SE ASIGNA NO CAMBIÓ (D1, D2). «Libre / Ocupado» se calcula con el turno y los tramos
 * (`estadoConductorPara`) y además se piden los candidatos del operativo elegido (la consulta de
 * siempre): sin candidato DISPONIBLE del servidor, la fila no ofrece «Asignar» y dice su motivo; los
 * casos especiales (fuera de turno, de libre, compartir unidad) siguen en el cajón. «Asignar» en la
 * fila del conductor sugerido confirma la sugerencia (`propuestaDeUna`); en otra fila, `tramos/asignar`
 * con el vehículo del candidato, como «Elegir otro». «Dejar sin conductor» pide el motivo y lo guarda
 * en el servidor («Sin cubrir», flujo secuencial del 2026-12-11; antes era solo de la pantalla, D3):
 * `ModalSinCubrir`. Avisa a quien registró y el operativo deja de detener la firma de la Matriz;
 * «Quitar la marca» lo devuelve a la lista.
 *
 * AJUSTES (2026-11-30, plan `transporte-backend/docs/PLAN-planificar-paso2-ajustes.md`; solo vista):
 *   · «Tabla» oculta «Por asignar» y ocupa todo el ancho (`ds-vista-completa`); `?vista=tabla` sigue.
 *   · Bajo la barra «Asignando», «N conductores libres en ese horario» o el aviso «Ningún conductor
 *     libre de … a …» con «Ver turnos del mes» y «Dejar sin conductor». Los libres se cuentan con la
 *     misma regla que la columna Acción (`motivoDe`), así el número y las filas dicen lo mismo.
 *   · «Asignar sugeridos (0)» va en outline apagado (no primario) con el tooltip del motivo.
 *   · Franja de resumen: número grande con su etiqueta debajo, separados por un filete.
 *   · «Más opciones…» se llama «Elegir otro conductor» (el mismo cajón de candidatos).
 *   · Según `Prototipo_Planificar_Ajustes.html`: horario y personas de la barra como chips; el aviso
 *     sin libres dice cuántos conductores hay en el día; en la tabla, lo dejado sin conductor se
 *     lee «Sin cubrir» (gris) y lo pendiente «Sin conductor» (naranja).
 *   · Según `Prototipo_Planificar_Ajustes_v2.html` (plan `PLAN-planificar-paso2-tabla.md`): la tabla
 *     con «Acción» visible y el filtro de Conductor «Todos · Sin conductor · Con conductor», sin
 *     scroll interno y paginada de 25 en 25 (paginación siempre, DS v3). «Dejar sin conductor» sale
 *     una sola vez: en el aviso si no hay libres; en la barra si los hay (o mientras se calcula).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useMemo, useRef, useState, type FC } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import DrawerCandidatos from "./DrawerCandidatos.tsx";
import DrawerTareaTaller from "./DrawerTareaTaller.tsx";
import ListaPorAsignar, { Chip } from "./ListaPorAsignar.tsx";
import ModalSinCubrir from "./ModalSinCubrir.tsx";
import TarjetaPaso from "./TarjetaPaso.tsx";
import DrawerOperacionVehiculo from "../linea/DrawerOperacionVehiculo.tsx";
import LineaConductores, { type AccionConductor } from "../linea/LineaConductores.tsx";
import Alert from "../../ui/Alert.tsx";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import ButtonLink from "../../ui/ButtonLink.tsx";
import Popover from "../../ui/Popover.tsx";
import SegmentedControl from "../../ui/SegmentedControl.tsx";
import Skeleton from "../../ui/Skeleton.tsx";
import Table from "../../ui/Table.tsx";
import Toggle from "../../ui/Toggle.tsx";
import type {
  Candidato,
  OperativoJornada,
  RespuestaHuecos,
  ResumenJornadaDaf,
  Simulacion,
} from "../../../interfaces/JornadaDaf.ts";
import type {
  ConductorPlanificado,
  Planificacion,
  PropuestaOptimizacion,
  TramoPlanificado,
} from "../../../interfaces/Planificacion.ts";
import { JornadaDafService } from "../../../services/jornadaDaf.service.ts";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { TrasladosService } from "../../../services/traslados.service.ts";
import { TransporteService } from "../../../services/transporte.service.ts";
import { paresEstimadosDmq } from "../../../utils/matrizTraslados.util.ts";
import { descargarArchivo } from "../../../utils/banner.util.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";
import { mensaje, toast } from "../../../utils/mensaje.ts";
import {
  avisosDelRegistro,
  identificadorParaDaf,
  personasDelRegistro,
  tambienAtiende,
} from "../../../utils/registroDaf.util.ts";
import {
  operativosExclusivos,
  visibleEnLinea,
  type TablaTraslados,
} from "../../../utils/lineaTiempo.util.ts";
import {
  estadoConductorPara,
  gruposPorAsignar,
  libresEnFranja,
  lineaDeDetalle,
  lugarDelOperativo,
  ordenDePendientes,
  pendientesConSugerencia,
  propuestaDeUna,
  siguientePendiente,
  sugerenciasPorOperativo,
  textoLlegada,
  TEXTO_MOTIVO_SUGERENCIA,
  textoReglasActivas,
  textoSoloLectura,
  type AsignacionPropuesta,
  type OrdenPorAsignar,
} from "../../../utils/planificarDia.util.ts";
import { nombreTipoTransporte } from "../../../utils/tipoTransporte.util.ts";
import {
  compartidoConDe,
  estadoMismaUnidad,
  intencionParaLaDaf,
  invitadosDe,
  textoAsignacionAutomatica,
} from "../../../utils/compartirUnidad.util.ts";
import { formatHoraOperativo, formatHorarioOperativo } from "../../../utils/horarioOperativo.util.ts";

export type VistaConductores = "linea" | "tabla";

/** Las dos opciones del filtro de Conductor de la tabla (2026-11-30). */
const SIN_CONDUCTOR = "Sin conductor";
const CON_CONDUCTOR = "Con conductor";

/** El motivo de «Asignar sugeridos (0)» (2026-11-30). */
const MOTIVO_SIN_SUGERENCIAS = "No hay sugerencias: ningún conductor libre en esos horarios";

/** Un dato de la franja de resumen: número grande y su etiqueta debajo (2026-11-30). */
const DatoResumen: FC<{ dato: string; valor: number; etiqueta: string; aviso?: boolean }> = ({
  dato,
  valor,
  etiqueta,
  aviso = false,
}) => (
  <span className="flex flex-col border-l border-base-300 pl-4 leading-tight" data-dato={dato}>
    <b className={`text-xl font-bold ${aviso ? "text-aviso-texto" : "text-secondary"}`}>{valor}</b>
    <span className="text-xs text-app-muted">{etiqueta}</span>
  </span>
);

type PasoAsignarProps = {
  fecha: string;
  resumen: ResumenJornadaDaf;
  soloLectura: boolean;
  motivoBloqueo: string | null;
  vista: VistaConductores;
  onVista: (vista: VistaConductores) => void;
  /** Vuelve a leer la jornada y devuelve el resumen nuevo. */
  onRecargar: () => Promise<ResumenJornadaDaf | null>;
  onVolver: () => void;
  onContinuar: () => void;
  onAviso: (mensaje: string) => void;
};

const PasoAsignar: FC<PasoAsignarProps> = ({
  fecha,
  resumen,
  soloLectura,
  motivoBloqueo,
  vista,
  onVista,
  onRecargar,
  onVolver,
  onContinuar,
  onAviso,
}) => {
  const { totales } = resumen;
  const [plan, setPlan] = useState<Planificacion | null>(null);
  const [huecos, setHuecos] = useState<RespuestaHuecos | null>(null);
  const [tabla, setTabla] = useState<TablaTraslados | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [usarLibres, setUsarLibres] = useState(false);
  const [compartir, setCompartir] = useState(true);
  const [asignando, setAsignando] = useState(false);
  const [simulacion, setSimulacion] = useState<Simulacion | null>(null);
  /** La propuesta en vista previa (no escribe): la sugerencia de cada fila y la N del botón. */
  const [propuesta, setPropuesta] = useState<PropuestaOptimizacion | null>(null);
  const [asignandoFila, setAsignandoFila] = useState<number | null>(null);

  // Vista dividida (2026-11-27): orden de «Por asignar», el operativo elegido, el que se está dejando
  // sin conductor (su modal) y los candidatos del elegido (la consulta de «Elegir otro»).
  const [orden, setOrden] = useState<OrdenPorAsignar>("horario");
  const [seleccionadoId, setSeleccionadoId] = useState<number | null>(null);
  const [sinCubrirDe, setSinCubrirDe] = useState<OperativoJornada | null>(null);
  const [candidatos, setCandidatos] = useState<{
    operativoId: number;
    porConductor: Map<number, Candidato>;
  } | null>(null);
  const [asignandoConductor, setAsignandoConductor] = useState<number | null>(null);

  const [eligiendo, setEligiendo] = useState<OperativoJornada | null>(null);
  const [tarea, setTarea] = useState<TramoPlanificado | null>(null);
  const [operacion, setOperacion] = useState<{ vehiculoId: number; conductorId: number } | null>(
    null,
  );

  // Cierres estables: la pila de capas no se re-apila si `onCerrar` conserva su identidad.
  const cerrarCandidatos = useCallback(() => setEligiendo(null), []);
  const cerrarTarea = useCallback(() => setTarea(null), []);
  const cerrarOperacion = useCallback(() => setOperacion(null), []);

  // «⚙ Reglas de asignación»: un popover con sus dos interruptores.
  const botonReglas = useRef<HTMLButtonElement>(null);
  const [reglasAbiertas, setReglasAbiertas] = useState(false);
  const cerrarReglas = useCallback(() => setReglasAbiertas(false), []);

  // La planificación (tramos por conductor) se relee con cada resumen nuevo: es lo que dibuja la línea.
  useEffect(() => {
    let vigente = true;
    PlanificacionService.consultar(fecha)
      .then((datos) => {
        if (vigente) setPlan(datos);
      })
      .catch((fallo: unknown) => {
        if (!vigente) return;
        const presentado = presentarError(fallo);
        setPlan(null);
        if (presentado.estado !== 404) setError(presentado.mensaje);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, resumen]);

  // Horas libres (2026-10-14): las calcula el servidor y se releen con cada resumen, como la planificación.
  // Si fallan, la línea se dibuja sin ellas: son una ayuda, no condición para asignar.
  useEffect(() => {
    let vigente = true;
    JornadaDafService.huecos(fecha)
      .then((datos) => {
        if (vigente) setHuecos(datos);
      })
      .catch(() => {
        if (vigente) setHuecos(null);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, resumen]);

  // La tabla de traslados es de la flota: quien no la ve, ve los traslados sin juicio.
  useEffect(() => {
    let vigente = true;
    TrasladosService.obtener()
      .then((traslados) => {
        if (!vigente) return;
        const pares = traslados.pares.filter(
          (p): p is typeof p & { minutos: number } => p.minutos !== null,
        );
        // DMQ sin otra zonal (2026-11-24): el mayor tiempo desde la otra zonal, marcado estimado.
        setTabla({
          pares: [...pares, ...paresEstimadosDmq(traslados.zonales, pares)],
          reglaGeneral: traslados.reglaGeneral,
          estimadosDmq: new Set(
            traslados.zonales.filter((z) => z.esTodoElDistrito).map((z) => z.id),
          ),
        });
      })
      .catch(() => {
        if (vigente) setTabla(null);
      });
    return () => {
      vigente = false;
    };
  }, []);

  /*
   * SUGERENCIA DE LIBRES: solo con pendientes, con la opción apagada y con la ventana abierta. Es
   * una simulación: no escribe. Cualquier fallo (423 incluido) simplemente no muestra el aviso.
   */
  useEffect(() => {
    let vigente = true;
    setSimulacion(null);
    if (soloLectura || usarLibres || totales.sinConductor === 0) return undefined;
    JornadaDafService.simular(fecha, compartir)
      .then((resultado) => {
        if (vigente) setSimulacion(resultado);
      })
      .catch(() => {
        if (vigente) setSimulacion(null);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, resumen, soloLectura, usarLibres, compartir, totales.sinConductor]);

  /*
   * LA SUGERENCIA DE CADA PENDIENTE: la propuesta del optimizador de siempre, en vista previa (no
   * escribe). Con la ventana cerrada responde 423: no hay sugerencias y las filas lo dicen.
   */
  useEffect(() => {
    let vigente = true;
    setPropuesta(null);
    if (soloLectura || totales.sinConductor === 0) return undefined;
    PlanificacionService.optimizar(fecha, usarLibres, compartir)
      .then((resultado) => {
        if (vigente) setPropuesta(resultado);
      })
      .catch(() => {
        if (vigente) setPropuesta(null);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, resumen, soloLectura, usarLibres, compartir, totales.sinConductor]);

  const sinConductor = resumen.operativos.filter((o) => !o.cubierto);
  const sugerencias = useMemo(() => sugerenciasPorOperativo(propuesta), [propuesta]);
  const tareasPendientes = useMemo(
    () => plan?.tramos.filter((t) => t.tipo === "TAREA" && t.conductorId === null) ?? [],
    [plan],
  );
  const exclusivos = useMemo(
    () => (plan ? operativosExclusivos(plan) : new Set<number>()),
    [plan],
  );
  const porcentaje =
    totales.operativos === 0 ? 0 : Math.round((totales.cubiertos / totales.operativos) * 100);
  const bloqueo = soloLectura
    ? (motivoBloqueo ?? "La ventana de asignación no está abierta")
    : undefined;

  // «Sin cubrir» lo dice el servidor (2026-12-11): ya no es una marca de la pantalla.
  const pendientes = sinConductor.filter((o) => !o.sinCubrir);
  const dejadosSinConductor = sinConductor.filter((o) => o.sinCubrir);
  const grupos = gruposPorAsignar(pendientes, orden);
  const ordenIds = ordenDePendientes(grupos);
  const seleccionado =
    pendientes.find((o) => o.id === seleccionadoId) ??
    pendientes.find((o) => o.id === ordenIds[0]) ??
    null;
  const conductoresVisibles = plan
    ? plan.conductores.filter((c) => visibleEnLinea(c, plan.tramos, usarLibres))
    : [];
  const conductoresConTurno =
    totales.conductoresConTurno ??
    (plan?.conductores.filter(
      (c) => !c.ausente && (c.turno === "DIA" || c.turno === "NOCHE" || c.turno === "ECU_NOCHE"),
    ).length ?? 0);
  const conSugerencia = pendientesConSugerencia(sinConductor, propuesta);
  /** Al salir un operativo de la lista, queda elegido el siguiente. */
  const seleccionarSiguiente = (operativoId: number) =>
    setSeleccionadoId(siguientePendiente(ordenIds, operativoId));

  /*
   * LOS CANDIDATOS DEL OPERATIVO ELEGIDO (2026-11-27): la misma consulta que hacía «Elegir otro ▾»
   * (`GET /transporte/candidatos/:id`). Dicen quién es DISPONIBLE y con qué vehículo; si fallan, las
   * filas no ofrecen «Asignar» y queda «Más opciones…».
   */
  const idElegido = seleccionado?.id ?? null;
  useEffect(() => {
    let vigente = true;
    setCandidatos(null);
    if (idElegido === null || soloLectura) return undefined;
    Promise.resolve()
      .then(() => JornadaDafService.candidatos(fecha, idElegido))
      .then((respuesta) => {
        if (!vigente) return;
        setCandidatos({
          operativoId: idElegido,
          porConductor: new Map((respuesta?.candidatos ?? []).map((c) => [c.conductorId, c])),
        });
      })
      .catch(() => {
        if (vigente) setCandidatos({ operativoId: idElegido, porConductor: new Map() });
      });
    return () => {
      vigente = false;
    };
  }, [fecha, resumen, idElegido, soloLectura]);

  const asignarAutomaticamente = async (conLibres: boolean) => {
    setAsignando(true);
    try {
      const antes = totales.cubiertos;
      const propuesta = await PlanificacionService.optimizar(fecha, conLibres, compartir);
      // Una propuesta hecha solo de traslados que viajan en una unidad ya asignada (el «completo» que
      // deja y retira en su punto, 2026-10-21) también se confirma.
      if (propuesta.asignaciones.length === 0 && propuesta.compartidos.length === 0) {
        // No es un éxito: nada cambió. Información, no confirmación.
        toast.info("No hay asignaciones posibles", {
          texto: "Ningún conductor disponible puede cubrir los operativos pendientes.",
        });
        await onRecargar();
        return;
      }
      const resultado = await PlanificacionService.confirmar(fecha, propuesta);
      const nuevo = await onRecargar();
      const cubiertos = (nuevo?.totales.cubiertos ?? antes) - antes;
      onAviso(textoAsignacionAutomatica(cubiertos, resultado.compartidos));
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo asignar automáticamente" });
    } finally {
      setAsignando(false);
    }
  };

  /** «Asignar» de una fila: confirma solo la asignación que la propuesta da para ese operativo. */
  const asignarSugerencia = async (operativo: OperativoJornada, sugerencia: AsignacionPropuesta) => {
    if (!propuesta) return;
    setAsignandoFila(operativo.id);
    setAsignandoConductor(sugerencia.conductorId);
    try {
      const resultado = await PlanificacionService.confirmar(fecha, propuestaDeUna(propuesta, sugerencia));
      if (resultado.aplicadas === 0 && resultado.omitidas.length > 0) {
        void mensaje.error({ titulo: "No se pudo asignar", mensaje: resultado.omitidas[0].motivo });
      } else {
        onAviso(`${identificadorParaDaf(operativo)} asignado a ${sugerencia.conductor}.`);
        seleccionarSiguiente(operativo.id);
      }
      await onRecargar();
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo asignar" });
    } finally {
      setAsignandoFila(null);
      setAsignandoConductor(null);
    }
  };

  /** «Elegir otro ▾»: la misma asignación que hace el cajón de candidatos. */
  const asignarElegido = async (operativo: OperativoJornada, candidato: Candidato) => {
    setAsignandoFila(operativo.id);
    setAsignandoConductor(candidato.conductorId);
    try {
      await PlanificacionService.asignar({
        fecha,
        operativoIds: [operativo.id],
        conductorId: candidato.conductorId,
        vehiculoId: candidato.vehiculoId,
      });
      onAviso(`${identificadorParaDaf(operativo)} asignado a ${candidato.nombre}.`);
      seleccionarSiguiente(operativo.id);
      await onRecargar();
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo asignar" });
    } finally {
      setAsignandoFila(null);
      setAsignandoConductor(null);
    }
  };

  /** «Usar conductor de libre»: enciende la opción y vuelve a asignar sobre los pendientes. */
  const usarLibresSugeridos = () => {
    setUsarLibres(true);
    void asignarAutomaticamente(true);
  };

  /** Un cajón a la vez: abrir uno cierra los otros. */
  const elegirConductor = (operativo: OperativoJornada) => {
    setTarea(null);
    setOperacion(null);
    setEligiendo(operativo);
  };

  const alTramo = (tramo: TramoPlanificado) => {
    if (tramo.tipo === "TAREA") {
      setEligiendo(null);
      setOperacion(null);
      setTarea(tramo);
      return;
    }
    const operativo = resumen.operativos.find((o) => o.id === tramo.operativoId);
    if (operativo) elegirConductor(operativo);
  };

  const hojaDeRuta = async (vehiculoId: number) => {
    try {
      const pdf = await PlanificacionService.hojaDeRuta(fecha, vehiculoId);
      const placa = plan?.vehiculos.find((v) => v.id === vehiculoId)?.placa ?? vehiculoId;
      descargarArchivo(pdf, `hoja-ruta-${placa}-${fecha}.pdf`);
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo descargar la hoja de ruta" });
    }
  };

  const quitarActivacion = async (conductorId: number) => {
    try {
      await PlanificacionService.desactivar(fecha, conductorId);
      await onRecargar();
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo quitar la activación" });
    }
  };

  const conductoresParaTarea = plan
    ? plan.conductores.filter((c) => visibleEnLinea(c, plan.tramos, usarLibres))
    : [];
  const vehiculoOperacion = operacion
    ? plan?.vehiculos.find((v) => v.id === operacion.vehiculoId)
    : undefined;

  /** «Dejar sin conductor» (2026-12-11): pide el motivo en `ModalSinCubrir`, que lo guarda. */
  const dejarSinConductor = (operativo: OperativoJornada) => setSinCubrirDe(operativo);

  const alDejarSinConductor = (operativo: OperativoJornada) => {
    setSinCubrirDe(null);
    seleccionarSiguiente(operativo.id);
    toast.info("Operativo sin cubrir", {
      texto: `${identificadorParaDaf(operativo)} queda sin conductor. Se avisó a quien lo registró.`,
    });
    void onRecargar();
  };

  /** «Quitar la marca»: vuelve a esperar conductor y vehículo. */
  const volverALista = async (operativoId: number) => {
    try {
      await TransporteService.quitarSinCubrir(operativoId);
      setSeleccionadoId(operativoId);
      await onRecargar();
    } catch (fallo: unknown) {
      toast.error("No se pudo quitar la marca", { texto: presentarError(fallo).mensaje });
    }
  };

  /**
   * La columna «Acción» de un conductor para el operativo elegido: «Libre» + «Asignar», u «Ocupado»
   * con «Asignar» apagado y el motivo bajo el carril. El motivo sale del turno y los tramos y, si eso
   * no lo ocupa, del candidato del servidor (que puede decir «Fuera de su turno», «De libre»…).
   */
  const consultados =
    seleccionado && candidatos?.operativoId === seleccionado.id ? candidatos.porConductor : null;

  /** Por qué un conductor no está libre para el operativo elegido; `null` si lo está. */
  const motivoDe = (operativo: OperativoJornada, conductor: ConductorPlanificado): string | null => {
    if (!plan) return null;
    const sugerido = sugerencias.get(operativo.id)?.conductorId === conductor.id;
    const local = estadoConductorPara(operativo, conductor, plan.tramos, plan);
    if (!local.libre) return local.motivo;
    if (sugerido || !consultados) return null;
    const candidato = consultados.get(conductor.id);
    if (!candidato) return "No está disponible para este operativo.";
    if (candidato.categoria !== "DISPONIBLE" || !candidato.asignable) return candidato.motivo;
    return null;
  };

  /** Cuántos conductores de la línea están libres para el elegido (`null` sin plan o sin elegido). */
  const libresDelElegido =
    seleccionado && plan
      ? conductoresVisibles.filter((c) => motivoDe(seleccionado, c) === null).length
      : null;

  const accionDe = (conductor: ConductorPlanificado): AccionConductor | null => {
    if (!seleccionado || !plan) return null;
    const sugerencia = sugerencias.get(seleccionado.id);
    const sugerido = sugerencia?.conductorId === conductor.id;
    const candidato = consultados?.get(conductor.id);
    const motivo = motivoDe(seleccionado, conductor);
    const libre = motivo === null;
    const nombre = identificadorParaDaf(seleccionado);
    return {
      sugerido,
      motivo,
      accion: (
        <>
          {libre ? (
            <Badge variante="success">Libre</Badge>
          ) : (
            <Badge variante="error">Ocupado</Badge>
          )}
          <Button
            variante="primary"
            tamano="sm"
            cargando={asignandoFila === seleccionado.id && asignandoConductor === conductor.id}
            motivoDeshabilitado={
              bloqueo ??
              motivo ??
              (sugerido || candidato ? null : "Consultando la disponibilidad del conductor…")
            }
            aria-label={`Asignar ${nombre} a ${conductor.nombre}`}
            onClick={() => {
              if (sugerido && sugerencia) void asignarSugerencia(seleccionado, sugerencia);
              else if (candidato) void asignarElegido(seleccionado, candidato);
            }}
          >
            Asignar
          </Button>
        </>
      ),
    };
  };

  /** La acción de una fila de la tabla según su estado. */
  const accionDeFila = (operativo: OperativoJornada) => {
    const sugerencia = sugerencias.get(operativo.id);
    if (operativo.cubierto)
      return (
        <Button
          variante="softError"
          tamano="sm"
          title="Abre la asignación para quitarla (con su confirmación)"
          onClick={() => elegirConductor(operativo)}
        >
          Quitar
        </Button>
      );
    if (sugerencia)
      return (
        <Button
          variante="soft"
          tamano="sm"
          cargando={asignandoFila === operativo.id}
          motivoDeshabilitado={bloqueo ?? null}
          onClick={() => void asignarSugerencia(operativo, sugerencia)}
        >
          Asignar sugerido
        </Button>
      );
    return (
      <Button variante="soft" tamano="sm" onClick={() => elegirConductor(operativo)}>
        Asignar
      </Button>
    );
  };

  /** Las columnas de la tabla de operativos (la vista «Tabla»). */
  const columnas: ColumnDef<OperativoJornada>[] = [
    {
      id: "operativo",
      header: "Operativo",
      accessorFn: (operativo) => identificadorParaDaf(operativo),
      meta: { filtro: { tipo: "texto" } },
      cell: ({ row: { original: operativo } }) => (
        <span className="flex flex-col gap-0.5">
          <span className="app-id">{identificadorParaDaf(operativo)}</span>
          {personasDelRegistro(operativo.registro) && (
            <span className="text-xs text-ayuda">{personasDelRegistro(operativo.registro)}</span>
          )}
          {avisosDelRegistro(operativo.registro).map((aviso) => (
            <span
              key={aviso}
              className="text-xs font-semibold text-app-strong"
              data-testid={`aviso-registro-${operativo.id}`}
            >
              Aviso: {aviso}
            </span>
          ))}
        </span>
      ),
    },
    {
      id: "horario",
      header: "Horario",
      meta: { claseCelda: "whitespace-nowrap" },
      cell: ({ row: { original: operativo } }) => formatHorarioOperativo(operativo.horaInicio, operativo.horaFin),
    },
    {
      id: "lugar",
      header: "Punto · zona",
      accessorFn: (operativo) => lugarDelOperativo(operativo),
      meta: { filtro: { tipo: "texto" } },
      cell: ({ row: { original: operativo } }) => (
        <span className="flex flex-col gap-0.5">
          <span>{lugarDelOperativo(operativo)}</span>
          {tambienAtiende(operativo.registro) && (
            <span className="text-xs text-ayuda">{tambienAtiende(operativo.registro)}</span>
          )}
        </span>
      ),
    },
    {
      id: "transporte",
      header: "Transporte",
      accessorFn: (operativo) => nombreTipoTransporte(operativo.tipoTransporte),
      meta: { filtro: { tipo: "opciones" } },
      cell: ({ row: { original: operativo } }) => (
        <span className="flex flex-col items-start gap-0.5">
          <span>{nombreTipoTransporte(operativo.tipoTransporte)}</span>
          {compartidoConDe(operativo) ? (
            <Badge variante="outline">
              {estadoMismaUnidad(operativo) ?? `Compartido con ${compartidoConDe(operativo)}`}
            </Badge>
          ) : (
            intencionParaLaDaf(operativo) && (
              <span className="text-xs text-ayuda">{intencionParaLaDaf(operativo)}</span>
            )
          )}
        </span>
      ),
    },
    {
      id: "conductor",
      header: "Conductor",
      accessorFn: (operativo) => operativo.conductores.map((c) => c.nombre).join(", "),
      meta: { filtro: { tipo: "opciones", opciones: [SIN_CONDUCTOR, CON_CONDUCTOR] } },
      filterFn: (fila, _columna, valor) =>
        valor === SIN_CONDUCTOR
          ? fila.original.conductores.length === 0
          : fila.original.conductores.length > 0,
      cell: ({ row: { original: operativo } }) =>
        operativo.conductores.length > 0 ? (
          operativo.conductores.map((c) => c.nombre).join(", ")
        ) : operativo.sinCubrir ? (
          <Badge variante="ghost" title={`Sin cubrir: ${operativo.sinCubrir}`}>
            Sin cubrir
          </Badge>
        ) : (
          <Badge variante="warning">Sin conductor</Badge>
        ),
    },
    {
      id: "vehiculo",
      header: "Vehículo",
      cell: ({ row: { original: operativo } }) =>
        operativo.placas.length > 0 ? <span className="app-id">{operativo.placas.join(", ")}</span> : "—",
    },
    {
      id: "accion",
      header: "Acción",
      meta: { claseCelda: "whitespace-nowrap text-right" },
      cell: ({ row: { original: operativo } }) => accionDeFila(operativo),
    },
  ];

  const sinSugerencias = Boolean(propuesta) && conSugerencia === 0;
  const sugerenciaElegida = seleccionado ? sugerencias.get(seleccionado.id) : undefined;
  const llegada = sugerenciaElegida?.llegada;

  return (
    <TarjetaPaso
      numero={2}
      titulo="Asignar conductores"
      // Descripción FIJA del paso (2026-10-08): el detalle de conductores, vehículos y avisos va en
      // la franja de resumen.
      descripcion="El sistema reparte los operativos y usted ajusta lo que haga falta."
      pieFijo
      extremo={
        <>
          {soloLectura && (
            <span role="status">
              <Badge variante="ghost" data-solo-lectura="">
                {textoSoloLectura(motivoBloqueo)}
              </Badge>
            </span>
          )}
          <Button
            ref={botonReglas}
            variante="outline"
            title={textoReglasActivas(usarLibres, compartir)}
            aria-haspopup="dialog"
            aria-expanded={reglasAbiertas}
            onClick={() => setReglasAbiertas((actual) => !actual)}
          >
            ⚙ Reglas de asignación
          </Button>
          <Popover
            ancla={botonReglas}
            abierto={reglasAbiertas}
            onCerrar={cerrarReglas}
            kicker="Asignar conductores"
            titulo="Reglas de asignación"
          >
            <div className="flex flex-col gap-3">
              <Toggle
                etiqueta="Usar conductores de libre"
                descripcion="Incluye a quienes hoy tienen día libre. Úselo solo si faltan conductores."
                checked={usarLibres}
                onChange={(e) => setUsarLibres(e.target.checked)}
              />
              <Toggle
                etiqueta="Compartir vehículo"
                descripcion="Un vehículo puede atender operativos de la misma zona que coinciden en hora. Nunca un macrooperativo."
                checked={compartir}
                onChange={(e) => setCompartir(e.target.checked)}
              />
            </div>
          </Popover>
          <Button
            variante={sinSugerencias ? "outline" : "primary"}
            cargando={asignando}
            tooltip={sinSugerencias ? MOTIVO_SIN_SUGERENCIAS : undefined}
            motivoDeshabilitado={
              bloqueo ??
              (totales.sinConductor === 0
                ? "No quedan operativos sin conductor."
                : sinSugerencias
                  ? MOTIVO_SIN_SUGERENCIAS
                  : null)
            }
            onClick={() => void asignarAutomaticamente(usarLibres)}
          >
            {asignando ? "Asignando…" : `✨ Asignar sugeridos${propuesta ? ` (${conSugerencia})` : ""}`}
          </Button>
        </>
      }
      pie={
        <>
          <Button variante="outline" onClick={onVolver}>
            ← Volver
          </Button>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {totales.sinConductor > 0 && (
              <span className="text-13 font-semibold text-aviso-texto" role="status">
                ⚠ Quedan {totales.sinConductor} sin conductor
              </span>
            )}
            <Button
              variante="primary"
              motivoDeshabilitado={
                totales.cubiertos === 0 ? "Cubra al menos un operativo para continuar." : null
              }
              onClick={onContinuar}
            >
              {totales.sinConductor > 0
                ? `Continuar con ${totales.sinConductor} sin cubrir →`
                : "Continuar a Fin del día →"}
            </Button>
          </div>
        </>
      }
    >
      {/* Franja de resumen en una línea. El número va en texto (regla 6); el detalle, en el title. */}
      <div
        className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-card border border-base-300 bg-base-100 px-4 py-2"
        data-franja-resumen
      >
        <div className="flex min-w-60 flex-1 items-center gap-3" title={lineaDeDetalle(totales)}>
          <span className="whitespace-nowrap text-13 text-app-strong">
            <span className="text-lg font-semibold text-secondary">{totales.cubiertos}</span> de{" "}
            {totales.operativos} operativos cubiertos
          </span>
          <progress
            className={`progress w-full max-w-72 ${porcentaje === 100 ? "progress-success" : "progress-primary"}`}
            value={totales.cubiertos}
            max={Math.max(totales.operativos, 1)}
            aria-label={`${totales.cubiertos} de ${totales.operativos} operativos cubiertos`}
          />
        </div>
        <DatoResumen
          dato="sin-conductor"
          valor={totales.sinConductor}
          etiqueta="Sin conductor"
          aviso={totales.sinConductor > 0}
        />
        <DatoResumen dato="con-turno" valor={conductoresConTurno} etiqueta="Conductores con turno" />
        <DatoResumen dato="vehiculos" valor={totales.vehiculosDisponibles} etiqueta="Vehículos disponibles" />
        <ButtonLink
          to={`/home/administracion/turnos-conductores?fecha=${fecha}`}
          variante="outline"
          tamano="sm"
        >
          Ver turnos del mes
        </ButtonLink>
      </div>

      {simulacion?.sugerencia.aplica && (
        <Alert
          variante="warning"
          accion={
            <Button variante="outline" tamano="sm" cargando={asignando} onClick={usarLibresSugeridos}>
              Usar conductor de libre
            </Button>
          }
        >
          No alcanzan los conductores de turno para {simulacion.sugerencia.pendientesSinLibres}{" "}
          {simulacion.sugerencia.pendientesSinLibres === 1 ? "operativo" : "operativos"}. Hay{" "}
          {simulacion.sugerencia.libres.length}{" "}
          {simulacion.sugerencia.libres.length === 1 ? "conductor" : "conductores"} de libre (
          {simulacion.sugerencia.libres.map((l) => l.nombre).join(", ")}) que podrían cubrirlos.
        </Alert>
      )}

      {error && (
        <Alert variante="error" titulo="No se pudo cargar el plan del día">
          {error}
        </Alert>
      )}

      <div
        className={`ds-vista-dividida ${vista === "tabla" ? "ds-vista-completa" : ""}`}
        data-vista-dividida
      >
        {vista === "linea" && (
          <ListaPorAsignar
            grupos={grupos}
          total={pendientes.length}
          orden={orden}
          onOrden={setOrden}
          seleccionadoId={seleccionado?.id ?? null}
          onSeleccionar={setSeleccionadoId}
          libresEnGrupo={(grupo) =>
            orden === "horario" && plan && grupo.operativos[0]
              ? libresEnFranja(grupo.operativos[0], conductoresVisibles, plan.tramos, plan)
              : null
          }
          tareasPendientes={tareasPendientes}
          onTarea={alTramo}
          dejados={dejadosSinConductor}
          onVolverALista={(operativoId) => void volverALista(operativoId)}
          bloqueo={bloqueo}
            todoCubierto={sinConductor.length === 0}
          />
        )}

        <section className="ds-columna-dividida" aria-labelledby="conductores-dia-titulo">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="conductores-dia-titulo" className="text-sm font-semibold text-secondary">
              Conductores del día
            </h3>
            <SegmentedControl
              id="vista-conductores"
              etiqueta="Vista de los conductores"
              etiquetaOculta
              opciones={[
                { valor: "linea", nombre: "Línea de tiempo" },
                { valor: "tabla", nombre: "Tabla" },
              ]}
              valor={vista}
              onCambiar={(valor) => onVista(valor === "tabla" ? "tabla" : "linea")}
            />
          </div>

          {vista === "linea" && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-card border px-3 py-2 ${
                seleccionado ? "border-primary/40 bg-info-fondo" : "border-base-300 bg-base-100"
              }`}
              data-barra-asignando
            >
              {seleccionado ? (
                <>
                  <div className="flex min-w-0 flex-col gap-0.5 text-13">
                    <span className="text-app-strong">
                      <span className="font-semibold">Asignando:</span>{" "}
                      <span className="app-id font-semibold">{identificadorParaDaf(seleccionado)}</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5" data-chips-asignando>
                      <Chip>{formatHorarioOperativo(seleccionado.horaInicio, seleccionado.horaFin)}</Chip>
                      {seleccionado.personas > 0 && <Chip>{`${seleccionado.personas} pers.`}</Chip>}
                      <span className="text-xs text-app-muted">{lugarDelOperativo(seleccionado)}</span>
                    </span>
                    {sugerenciaElegida && (
                      <span className="flex flex-wrap items-center gap-x-2 text-xs text-app-strong" data-sugerencia>
                        <span>
                          Sugerido: <b>{sugerenciaElegida.conductor}</b>
                          {sugerenciaElegida.placa ? (
                            <>
                              {" · "}
                              <span className="app-id">{sugerenciaElegida.placa}</span>
                            </>
                          ) : (
                            " · sin vehículo"
                          )}
                        </span>
                        {textoLlegada(llegada) && <span className="text-app-muted">· {textoLlegada(llegada)}</span>}
                        {llegada?.estimadoDmq && (
                          <Badge variante="warning" title="El tiempo con DMQ es el mayor desde la otra zonal (Traslados).">
                            estimado (DMQ)
                          </Badge>
                        )}
                        {llegada && <span className="text-app-muted">· {TEXTO_MOTIVO_SUGERENCIA[llegada.motivo]}</span>}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {sugerenciaElegida && (
                      <Button
                        variante="primary"
                        tamano="sm"
                        cargando={asignandoFila === seleccionado.id}
                        motivoDeshabilitado={bloqueo ?? null}
                        aria-label={`Asignar la sugerencia a ${identificadorParaDaf(seleccionado)}`}
                        onClick={() => void asignarSugerencia(seleccionado, sugerenciaElegida)}
                      >
                        Asignar sugerido
                      </Button>
                    )}
                    <Button variante="outline" tamano="sm" onClick={() => elegirConductor(seleccionado)}>
                      Elegir otro conductor
                    </Button>
                    {libresDelElegido !== 0 && (
                      <Button
                        variante="softError"
                        tamano="sm"
                        motivoDeshabilitado={bloqueo}
                        onClick={() => dejarSinConductor(seleccionado)}
                      >
                        Dejar sin conductor
                      </Button>
                    )}
                  </div>
                  {libresDelElegido !== null &&
                    (libresDelElegido > 0 ? (
                      <span
                        className="basis-full text-13 font-semibold text-exito-texto"
                        role="status"
                        data-libres-elegido
                      >
                        ✓ {libresDelElegido}{" "}
                        {libresDelElegido === 1 ? "conductor libre" : "conductores libres"} en ese horario
                      </span>
                    ) : (
                      <Alert
                        variante="warning"
                        compacto
                        className="basis-full"
                        accion={
                          <span className="flex flex-wrap gap-1.5">
                            <ButtonLink
                              to={`/home/administracion/turnos-conductores?fecha=${fecha}`}
                              variante="outline"
                              tamano="sm"
                            >
                              Ver turnos del mes
                            </ButtonLink>
                            <Button
                        variante="softError"
                        tamano="sm"
                        motivoDeshabilitado={bloqueo}
                        onClick={() => dejarSinConductor(seleccionado)}
                      >
                              Dejar sin conductor
                            </Button>
                          </span>
                        }
                      >
                        <span data-sin-libres>
                          <b>
                            Ningún conductor libre de {formatHoraOperativo(seleccionado.horaInicio)} a{" "}
                            {formatHoraOperativo(seleccionado.horaFin)}.
                          </b>{" "}
                          {conductoresVisibles.length === 1
                            ? "El conductor del día no está disponible a esa hora."
                            : `Los ${conductoresVisibles.length} conductores del día no están disponibles a esa hora.`}
                        </span>
                      </Alert>
                    ))}
                </>
              ) : (
                <span className="text-13 text-app-muted">No hay operativos pendientes.</span>
              )}
            </div>
          )}

          <div className="ds-columna-scroll pr-1" data-columna-conductores>
            {!plan && !error && <Skeleton filas={4} etiqueta="Cargando los conductores…" />}

            {plan && vista === "linea" && (
              <LineaConductores
                fecha={fecha}
                plan={plan}
                conductores={resumen.conductores}
                huecos={huecos}
                tabla={tabla}
                incluirLibres={usarLibres}
                exclusivos={exclusivos}
                soloLectura={soloLectura}
                seleccion={seleccionado}
                accionDe={accionDe}
                onTramo={alTramo}
                onHojaRuta={(id) => void hojaDeRuta(id)}
                onOperacion={(vehiculoId, conductorId) => {
                  setEligiendo(null);
                  setTarea(null);
                  setOperacion({ vehiculoId, conductorId });
                }}
                onQuitarActivacion={(id) => void quitarActivacion(id)}
              />
            )}

            {vista === "tabla" && (
              <Table
                etiqueta="Operativos del día"
                columnas={columnas}
                datos={resumen.operativos}
                idFila={(operativo) => String(operativo.id)}
                filtros
                paginacion={{ tamano: 25, etiqueta: "operativos" }}
                vacio={{ titulo: "No hay operativos que pidan transporte en esta jornada." }}
              />
            )}
          </div>
        </section>
      </div>

      {eligiendo && (
        <DrawerCandidatos
          fecha={fecha}
          operativo={eligiendo}
          soloLectura={soloLectura}
          motivoBloqueo={motivoBloqueo}
          usarLibres={usarLibres}
          invitados={invitadosDe(eligiendo.identificador, resumen.operativos)}
          onCerrar={cerrarCandidatos}
          onHecho={(mensaje) => {
            seleccionarSiguiente(eligiendo.id);
            setEligiendo(null);
            onAviso(mensaje);
            void onRecargar();
          }}
        />
      )}

      <ModalSinCubrir
        operativo={sinCubrirDe}
        onCerrar={() => setSinCubrirDe(null)}
        onGuardado={() => sinCubrirDe && alDejarSinConductor(sinCubrirDe)}
      />

      {tarea && (
        <DrawerTareaTaller
          key={tarea.id}
          tarea={tarea}
          conductores={conductoresParaTarea}
          bloqueo={bloqueo}
          onCerrar={cerrarTarea}
          onHecho={(mensaje) => {
            setTarea(null);
            onAviso(mensaje);
            void onRecargar();
          }}
        />
      )}

      {operacion && (
        <DrawerOperacionVehiculo
          fecha={fecha}
          vehiculoId={operacion.vehiculoId}
          placa={vehiculoOperacion?.placa ?? ""}
          conductorId={operacion.conductorId}
          conductor={
            plan?.conductores.find((c) => c.id === operacion.conductorId)?.nombre ?? ""
          }
          avisoCombustible={vehiculoOperacion?.avisoCombustible ?? false}
          onCerrar={cerrarOperacion}
        />
      )}
    </TarjetaPaso>
  );
};

export default PasoAsignar;

/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Asignación de transporte (línea de tiempo por conductor)
 * Archivo: LineaTiempoTransporte.tsx
 * Responsabilidad: La vista de asignación por TRAMOS: KPIs, «Por cubrir», la línea de tiempo
 *                  05H00→05H00 por conductor, libres del día, el optimizador y el fin del día.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL NEGOCIO REAL NO ES «UN OPERATIVO, UN CONDUCTOR». Un conductor ENCADENA operativos en el día y
 * la DAF va llenando sus huecos; los PMO solo piden dejar y/o retirar. Por eso aquí se asignan
 * TRAMOS: un bloque (la cadena de un funcionario o un operativo suelto) se elige en «Por cubrir»,
 * el servidor dice para CADA conductor si puede (✓), con aviso (⚠) o no (✕) y por qué, y un clic
 * —o soltar el bloque sobre su fila— lo asigna.
 *
 * LA DAF SIGUE ESCRIBIENDO SOLO TRANSPORTE (regla 9): los tramos van por sus propios endpoints; el
 * operativo deriva su conductor y placa del primer tramo, en el servidor.
 *
 * VENTANA CERRADA = SOLO LECTURA: no se asigna, no se quita, no se activa ni se optimiza. Se puede
 * mirar, descargar la hoja de ruta y consultar el fin del día.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useMemo, useState, type FC } from "react";
import { Link } from "react-router-dom";

import DrawerFinDelDia from "./DrawerFinDelDia.tsx";
import DrawerOperacionVehiculo from "./DrawerOperacionVehiculo.tsx";
import FilaConductorLinea from "./FilaConductorLinea.tsx";
import KpiCapacidad from "./KpiCapacidad.tsx";
import ModalPropuesta from "./ModalPropuesta.tsx";
import PanelPorCubrir from "./PanelPorCubrir.tsx";
import Iconos from "../../common/Iconos.tsx";
import MarcoModal from "../../common/MarcoModal.tsx";
import type {
  ConductorPlanificado,
  EvaluacionConductor,
  Planificacion,
  PropuestaOptimizacion,
  TramoPlanificado,
} from "../../../interfaces/Planificacion.ts";
import type { UbicacionFlota } from "../../../interfaces/Transporte.ts";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { TrasladosService } from "../../../services/traslados.service.ts";
import { descargarArchivo } from "../../../utils/banner.util.ts";
import {
  motivosDelServidor,
  presentarError,
} from "../../../utils/errorApi.util.ts";
import {
  calcularKpis,
  ejeDeLinea,
  esConductorActivo,
  franjaEnLinea,
  esLibreDelDia,
  marcasHorarias,
  NOMBRE_TIPO_TRAMO,
  operativosExclusivos,
  porcentajeEnEje,
  porCubrir,
  textoExclusivos,
  trasladosDe,
  type ItemPorCubrir,
  type TablaTraslados,
} from "../../../utils/lineaTiempo.util.ts";

type LineaTiempoTransporteProps = {
  fecha: string;
  soloLectura: boolean;
  ubicaciones: UbicacionFlota[];
  /**
   * Por qué la pantalla está en solo lectura (2026-10-06): «disponible a las 15H00», «ventana
   * cerrada»… Va en el `title` de todo botón deshabilitado: nunca un botón gris sin explicación.
   */
  motivoBloqueo?: string | null;
  /** Si el perfil tiene `flota:capacidad:ver`: muestra la capacidad calculada con Confirmar/Corregir. */
  verCapacidad?: boolean;
};

/** «2026-10-07» → «07/10». */
const diaMes = (fecha: string): string => {
  const [, mes, dia] = fecha.split("-");
  return `${dia}/${mes}`;
};

type Aviso = { texto: string; motivos?: string[]; error: boolean } | null;

const LineaTiempoTransporte: FC<LineaTiempoTransporteProps> = ({
  fecha,
  soloLectura,
  ubicaciones,
  motivoBloqueo = null,
  verCapacidad = false,
}) => {
  const [plan, setPlan] = useState<Planificacion | null>(null);
  const [tabla, setTabla] = useState<TablaTraslados | null>(null);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState<Aviso>(null);

  const [seleccion, setSeleccion] = useState<ItemPorCubrir | null>(null);
  const [evaluaciones, setEvaluaciones] = useState<Map<number, EvaluacionConductor>>(
    new Map(),
  );
  const [evaluando, setEvaluando] = useState(false);
  const [vehiculoElegido, setVehiculoElegido] = useState<number | "">("");
  const [asignando, setAsignando] = useState(false);

  const [tramoMenu, setTramoMenu] = useState<TramoPlanificado | null>(null);
  const [activando, setActivando] = useState<ConductorPlanificado | null>(null);
  const [motivoActivacion, setMotivoActivacion] = useState("");

  // Encendidos por defecto (2026-10-06): es lo que la analista hace casi siempre.
  const [activarLibres, setActivarLibres] = useState(true);
  const [compartirCarro, setCompartirCarro] = useState(true);
  const [propuesta, setPropuesta] = useState<PropuestaOptimizacion | null>(null);
  const [optimizando, setOptimizando] = useState(false);

  const [verFinDelDia, setVerFinDelDia] = useState(false);
  const [operacion, setOperacion] = useState<{
    vehiculoId: number;
    conductorId: number;
  } | null>(null);

  /*
   * CIERRES ESTABLES. `usePanelAccesible` (MarcoModal/DrawerLateral) re-ejecuta su efecto de foco
   * cuando cambia la identidad de `onCerrar`: con una flecha en línea, cada tecla escrita en el
   * motivo de la activación sacaba el foco del campo. Por eso se memorizan.
   */
  const cerrarTramoMenu = useCallback(() => setTramoMenu(null), []);
  const cerrarActivacion = useCallback(() => setActivando(null), []);
  const cerrarPropuesta = useCallback(() => setPropuesta(null), []);
  const cerrarFinDelDia = useCallback(() => setVerFinDelDia(false), []);
  const cerrarOperacion = useCallback(() => setOperacion(null), []);

  const recargar = useCallback(async () => {
    try {
      setPlan(await PlanificacionService.consultar(fecha));
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setPlan(null);
      if (error.estado !== 404) setAviso({ texto: error.mensaje, error: true });
    }
  }, [fecha]);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setSeleccion(null);
    setEvaluaciones(new Map());
    void Promise.all([
      PlanificacionService.consultar(fecha).catch((fallo: unknown) => {
        const error = presentarError(fallo);
        if (vigente && error.estado !== 404) {
          setAviso({ texto: error.mensaje, error: true });
        }
        return null;
      }),
      // La tabla de traslados es de administración de flota: quien no la ve, ve los traslados
      // dibujados sin juicio (salvo el cruce, que no necesita tabla).
      TrasladosService.obtener().catch(() => null),
    ]).then(([planificacion, traslados]) => {
      if (!vigente) return;
      setPlan(planificacion);
      setTabla(
        traslados
          ? {
              pares: traslados.pares.filter(
                (p): p is typeof p & { minutos: number } => p.minutos !== null,
              ),
              reglaGeneral: traslados.reglaGeneral,
            }
          : null,
      );
      setCargando(false);
    });
    return () => {
      vigente = false;
    };
  }, [fecha]);

  const tramosDe = useCallback(
    (conductorId: number) =>
      plan?.tramos.filter((t) => t.conductorId === conductorId) ?? [],
    [plan],
  );

  const activos = useMemo(
    () => (plan ? plan.conductores.filter((c) => esConductorActivo(c, plan.tramos)) : []),
    [plan],
  );
  const libres = useMemo(
    () => (plan ? plan.conductores.filter((c) => esLibreDelDia(c, plan.tramos)) : []),
    [plan],
  );
  const grupos = useMemo(() => (plan ? porCubrir(plan) : new Map()), [plan]);
  const avisosLinea = useMemo(
    () =>
      plan
        ? activos.reduce(
            (suma, c) =>
              suma +
              trasladosDe(tramosDe(c.id), plan.inicioJornada, tabla).filter(
                (s) => s.noLlega,
              ).length,
            0,
          )
        : 0,
    [plan, activos, tramosDe, tabla],
  );
  const kpis = plan ? calcularKpis(plan, avisosLinea) : null;
  // Macrooperativo (2026-10-07): los que piden vehículo exclusivo, para marcarlos en la línea.
  const exclusivos = useMemo(
    () => (plan ? operativosExclusivos(plan) : new Set<number>()),
    [plan],
  );

  const seleccionar = useCallback(
    async (item: ItemPorCubrir) => {
      if (!plan) return;
      setSeleccion(item);
      setVehiculoElegido("");
      setAviso(null);
      setEvaluando(true);
      try {
        const lista = await PlanificacionService.evaluar(
          fecha,
          item.operativoIds,
          item.tramoIds.length > 0 ? item.tramoIds : undefined,
        );
        setEvaluaciones(new Map(lista.map((e) => [e.conductorId, e])));
      } catch (fallo: unknown) {
        setEvaluaciones(new Map());
        setAviso({ texto: presentarError(fallo).mensaje, error: true });
      } finally {
        setEvaluando(false);
      }
    },
    [fecha, plan],
  );

  /** El vehículo sugerido: el elegido a mano, el que propone el servidor, el que se llevó o el habitual. */
  const vehiculoPara = (conductorId: number): number | null => {
    if (vehiculoElegido !== "") return vehiculoElegido;
    const evaluacion = evaluaciones.get(conductorId);
    if (evaluacion?.vehiculoId) return evaluacion.vehiculoId;
    const llevado = plan?.vehiculos.find((v) => v.llevadoPor === conductorId);
    if (llevado) return llevado.id;
    return plan?.conductores.find((c) => c.id === conductorId)?.vehiculoHabitualId ?? null;
  };

  const asignar = async (conductorId: number, item: ItemPorCubrir | null = seleccion) => {
    if (!item || soloLectura) return;
    setAsignando(true);
    setAviso(null);
    try {
      if (item.tareaId !== undefined) {
        await PlanificacionService.asignarTarea(item.tareaId, conductorId);
      } else {
        await PlanificacionService.asignar({
          fecha,
          operativoIds: item.operativoIds,
          ...(item.tramoIds.length > 0 ? { tramoIds: item.tramoIds } : {}),
          conductorId,
          vehiculoId: vehiculoPara(conductorId),
        });
      }
      const nombre = plan?.conductores.find((c) => c.id === conductorId)?.nombre;
      setAviso({
        texto: `${item.identificadores.join(", ")} asignado a ${nombre ?? "el conductor"}.`,
        error: false,
      });
      setSeleccion(null);
      setEvaluaciones(new Map());
      await recargar();
    } catch (fallo: unknown) {
      setAviso({
        texto: presentarError(fallo).mensaje,
        motivos: motivosDelServidor(fallo),
        error: true,
      });
    } finally {
      setAsignando(false);
    }
  };

  /** Soltar un bloque sobre la fila de un conductor: lo asigna (sin pasar por la selección). */
  const soltar = (conductorId: number, clave: string) => {
    if (!plan) return;
    if (clave.startsWith("tramo-")) {
      const tramo = plan.tramos.find((t) => `tramo-${t.id}` === clave);
      if (!tramo) return;
      void moverTramo(tramo, conductorId);
      return;
    }
    const item = [...grupos.values()].flat().find((i) => i.clave === clave);
    if (item) void asignar(conductorId, item);
  };

  const quitarTramo = async (tramo: TramoPlanificado) => {
    setTramoMenu(null);
    setAviso(null);
    try {
      await PlanificacionService.quitar(tramo.id);
      setAviso({ texto: `Se quitó el conductor de ${tramo.identificador ?? "la tarea"}.`, error: false });
      await recargar();
    } catch (fallo: unknown) {
      setAviso({ texto: presentarError(fallo).mensaje, error: true });
    }
  };

  /**
   * MOVER = quitar y volver a asignar. Con un destino (soltar sobre otra fila) se hace de una vez; sin
   * él, el tramo queda elegido en «Por cubrir» y el servidor evalúa a los conductores.
   */
  const moverTramo = async (tramo: TramoPlanificado, destino?: number) => {
    setTramoMenu(null);
    if (soloLectura) return;
    try {
      await PlanificacionService.quitar(tramo.id);
      const item: ItemPorCubrir = {
        clave: `m-${tramo.id}`,
        operativoIds: tramo.operativoId !== null ? [tramo.operativoId] : [],
        tramoIds: [tramo.id],
        ...(tramo.tipo === "TAREA" ? { tareaId: tramo.id } : {}),
        identificadores: [tramo.identificador ?? tramo.descripcion ?? "Tarea"],
        horario: `${tramo.horaInicio} – ${tramo.horaFin}`,
        tipo: NOMBRE_TIPO_TRAMO[tramo.tipo],
        funcionarios: [],
        departamento: "",
        enCadena: false,
        zonal: tramo.zonalOrigen?.nombre ?? "",
        inicio: 0,
        exclusivo:
          tramo.operativoId !== null && exclusivos.has(tramo.operativoId),
        liberado: false,
      };
      await recargar();
      if (destino !== undefined) {
        await asignar(destino, item);
      } else {
        await seleccionar(item);
      }
    } catch (fallo: unknown) {
      setAviso({ texto: presentarError(fallo).mensaje, error: true });
    }
  };

  const confirmarActivacion = async () => {
    if (!activando || motivoActivacion.trim() === "") return;
    try {
      await PlanificacionService.activar(fecha, activando.id, motivoActivacion.trim());
      setAviso({ texto: `${activando.nombre} queda activado (horas extra).`, error: false });
      setActivando(null);
      setMotivoActivacion("");
      await recargar();
    } catch (fallo: unknown) {
      setAviso({ texto: presentarError(fallo).mensaje, error: true });
    }
  };

  const quitarActivacion = async (conductorId: number) => {
    try {
      await PlanificacionService.desactivar(fecha, conductorId);
      await recargar();
    } catch (fallo: unknown) {
      setAviso({ texto: presentarError(fallo).mensaje, error: true });
    }
  };

  const optimizar = async () => {
    setOptimizando(true);
    setAviso(null);
    try {
      setPropuesta(
        await PlanificacionService.optimizar(fecha, activarLibres, compartirCarro),
      );
    } catch (fallo: unknown) {
      setAviso({ texto: presentarError(fallo).mensaje, error: true });
    } finally {
      setOptimizando(false);
    }
  };

  const hojaDeRuta = async (vehiculoId: number) => {
    try {
      const pdf = await PlanificacionService.hojaDeRuta(fecha, vehiculoId);
      const placa = plan?.vehiculos.find((v) => v.id === vehiculoId)?.placa ?? vehiculoId;
      descargarArchivo(pdf, `hoja-ruta-${placa}-${fecha}.pdf`);
    } catch (fallo: unknown) {
      setAviso({ texto: presentarError(fallo).mensaje, error: true });
    }
  };

  if (cargando) {
    return <p className="py-6 text-center text-sm">Cargando la planificación…</p>;
  }
  // SIN OPERATIVOS NO HAY LÍNEA DE TIEMPO (2026-10-06): una grilla vacía de conductores no dice
  // nada. Se muestra el estado vacío con lo que hace falta para que lleguen.
  const estadoVacio = (
    <p className="py-6 text-center text-sm text-base-content/70" role="status">
      Cuando el cuadro del {diaMes(fecha)} esté aprobado, aquí verá los operativos para
      asignar.
    </p>
  );
  if (!plan || plan.operativos.length === 0) return estadoVacio;

  // EJE (2026-10-06): de 1 h antes del primer tramo a 1 h después del último, mínimo 06H00–24H00.
  const eje = ejeDeLinea(
    [
      ...plan.tramos.map((t) => franjaEnLinea(t.horaInicio, t.horaFin, plan.inicioJornada)),
      ...plan.operativos.map((o) =>
        franjaEnLinea(o.horaInicio, o.horaFin, plan.inicioJornada),
      ),
    ],
    plan.inicioJornada,
  );
  const marcas = marcasHorarias(plan.inicioJornada, 3, eje);
  // El motivo del botón deshabilitado: la ventana (sin operativos ya no se llega aquí: estado vacío).
  const motivoOptimizar = soloLectura
    ? `Cubrir al máximo: ${motivoBloqueo ?? "la ventana de asignación no está abierta"}`
    : undefined;
  const motivoEscritura = soloLectura
    ? (motivoBloqueo ?? "La ventana de asignación no está abierta")
    : undefined;
  const vehiculoOperacion = operacion
    ? plan.vehiculos.find((v) => v.id === operacion.vehiculoId)
    : undefined;

  return (
    <div className="flex flex-col gap-4">
      {kpis && (
        <div className="stats stats-vertical w-full border border-base-300 sm:stats-horizontal">
          <div className="stat">
            <div className="stat-title">Operativos cubiertos</div>
            <div className="stat-value text-2xl">
              {kpis.cubiertos} de {kpis.total}
            </div>
            <div className="stat-desc">
              {kpis.total === 0
                ? "sin operativos aún"
                : kpis.cubiertos === kpis.total
                  ? "todos cubiertos"
                  : `faltan ${kpis.total - kpis.cubiertos}`}
            </div>
            {/* Macrooperativo (2026-10-07): para detectar abuso de la casilla. */}
            <div className="stat-desc">{textoExclusivos(kpis)}</div>
          </div>
          <div className="stat">
            <div className="stat-title">Conductores en uso</div>
            <div className="stat-value text-2xl">
              {kpis.conductoresEnUso}
              {kpis.libresActivados > 0 ? ` (+${kpis.libresActivados} libres activados)` : ""}
            </div>
            <div className="stat-desc">
              {kpis.conductoresEnUso === 0 ? "ninguno asignado todavía" : "con al menos un tramo"}
            </div>
          </div>
          {/*
            Capacidad CALCULADA (sustituye al formulario manual de P-15). Solo con el permiso
            `flota:capacidad:ver`, que es el del endpoint; sin él queda el conteo del plan.
          */}
          {verCapacidad ? (
            <KpiCapacidad
              fecha={fecha}
              soloLectura={soloLectura}
              motivoBloqueo={motivoBloqueo}
            />
          ) : (
            <div className="stat">
              <div className="stat-title">Vehículos hábiles</div>
              <div className="stat-value text-2xl">{kpis.vehiculosHabiles}</div>
              <div className="stat-desc">
                Flota {kpis.flota} − taller {kpis.enTaller}
              </div>
            </div>
          )}
          <div className="stat">
            <div className="stat-title">Avisos</div>
            <div className={`stat-value text-2xl ${kpis.avisos > 0 ? "text-warning" : ""}`}>
              {kpis.avisos}
            </div>
            <div className="stat-desc">
              {kpis.avisos === 0 ? "sin traslados con problema" : "Traslados que no llegan o cruces"}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="label cursor-pointer gap-2">
          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={activarLibres}
            onChange={(e) => setActivarLibres(e.target.checked)}
          />
          <span className="label-text text-xs">Activar libres</span>
        </label>
        <label className="label cursor-pointer gap-2">
          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={compartirCarro}
            onChange={(e) => setCompartirCarro(e.target.checked)}
          />
          <span className="label-text text-xs">Compartir carro</span>
        </label>
        <button
          type="button"
          className="btn btn-primary btn-sm gap-1"
          onClick={() => void optimizar()}
          disabled={soloLectura || optimizando}
          title={motivoOptimizar}
        >
          <Iconos nombre="optimizar" />
          {optimizando ? "Calculando…" : "Cubrir al máximo"}
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm gap-1"
          onClick={() => setVerFinDelDia(true)}
        >
          <Iconos nombre="finDelDia" /> Fin del día
        </button>
      </div>

      {aviso && (
        <div className={`alert ${aviso.error ? "alert-error" : "alert-success"}`} role={aviso.error ? "alert" : "status"}>
          <div className="flex flex-col gap-1">
            <span>{aviso.texto}</span>
            {aviso.motivos?.map((motivo) => (
              <span key={motivo} className="text-xs">
                ✕ {motivo}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[20rem_1fr]">
        <div className="flex flex-col gap-4">
          <PanelPorCubrir
            grupos={grupos}
            seleccionado={seleccion?.clave ?? null}
            soloLectura={soloLectura}
            onSeleccionar={(item) => void seleccionar(item)}
          />

          <section
            className="flex flex-col gap-2 rounded-2xl border border-base-300 p-3"
            aria-label="Libres del día"
          >
            <h3 className="app-section-heading text-sm font-semibold uppercase text-primary/95">
              Libres del día ({libres.length})
            </h3>
            {libres.length === 0 ? (
              <p className="text-xs text-base-content/70">No hay conductores libres.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {libres.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 text-xs">
                    <span>{c.nombre}</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      disabled={soloLectura}
                      title={motivoEscritura}
                      onClick={() => {
                        setActivando(c);
                        setMotivoActivacion("");
                      }}
                      aria-label={`Activar a ${c.nombre}`}
                    >
                      + activar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="flex min-w-0 flex-col gap-2" aria-label="Línea de tiempo por conductor">
          {seleccion && (
            <div className="flex flex-wrap items-center gap-2 rounded-box bg-primary/5 p-2 text-xs">
              <span className="font-semibold">
                Bloque elegido: {seleccion.identificadores.join(", ")} · {seleccion.horario}
              </span>
              {evaluando && <span role="status">Evaluando conductores…</span>}
              {seleccion.tareaId === undefined && (
                <label className="flex items-center gap-1">
                  Vehículo
                  <select
                    className="select select-bordered select-xs"
                    value={vehiculoElegido}
                    onChange={(e) =>
                      setVehiculoElegido(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    aria-label="Vehículo para el bloque"
                  >
                    <option value="">Sugerido por conductor</option>
                    {plan.vehiculos
                      .filter((v) => !v.enTaller)
                      .map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.placa}
                          {v.asientos ? ` · ${v.asientos} asientos` : ""}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => {
                  setSeleccion(null);
                  setEvaluaciones(new Map());
                }}
              >
                Quitar selección
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <div className="min-w-[40rem]">
              <div className="grid grid-cols-1 md:grid-cols-[16rem_1fr]">
                <span className="text-xs text-base-content/60">Conductor</span>
                <div className="relative h-5 text-xs text-base-content/60" aria-hidden="true">
                  {marcas.map((marca) => (
                    <span
                      key={marca.minuto}
                      className="absolute"
                      style={{ left: `${porcentajeEnEje(marca.minuto, eje)}%` }}
                    >
                      {marca.texto}
                    </span>
                  ))}
                </div>
              </div>
              <ul className="flex flex-col">
                {activos.length === 0 && (
                  <li className="flex flex-wrap items-center gap-2 py-4 text-sm text-base-content/70">
                    <span>Ningún conductor tiene turno el {diaMes(fecha)}.</span>
                    <Link
                      to={`/home/administracion/turnos-conductores?fecha=${fecha}`}
                      className="btn btn-outline btn-sm"
                    >
                      Cargar turnos del mes
                    </Link>
                  </li>
                )}
                {activos.map((conductor) => (
                  <FilaConductorLinea
                    key={conductor.id}
                    conductor={conductor}
                    tramos={tramosDe(conductor.id)}
                    exclusivos={exclusivos}
                    inicioJornada={plan.inicioJornada}
                    ventanaTurno={
                      conductor.turno &&
                      conductor.turno !== "LIBRE" &&
                      conductor.turno !== "ADMINISTRATIVO"
                        ? (plan.ventanasTurno?.[conductor.turno] ?? null)
                        : null
                    }
                    ventanaNombramiento={plan.ventanaNombramiento ?? null}
                    tabla={tabla}
                    evaluacion={seleccion ? evaluaciones.get(conductor.id) : undefined}
                    soloLectura={soloLectura}
                    asignando={asignando}
                    onAsignar={(id) => void asignar(id)}
                    onTramo={setTramoMenu}
                    onSoltar={soltar}
                    onHojaRuta={(id) => void hojaDeRuta(id)}
                    onOperacion={(vehiculoId, conductorId) =>
                      setOperacion({ vehiculoId, conductorId })
                    }
                    onQuitarActivacion={(id) => void quitarActivacion(id)}
                    eje={eje}
                    marcas={marcas.map((marca) => marca.minuto)}
                  />
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      {tramoMenu && (
        <MarcoModal
          abierto
          etiqueta="Tramo asignado"
          titulo={tramoMenu.identificador ?? tramoMenu.descripcion ?? "Tarea"}
          antetitulo={`${NOMBRE_TIPO_TRAMO[tramoMenu.tipo]} · ${tramoMenu.horaInicio}–${tramoMenu.horaFin}`}
          ancho="sm"
          onCerrar={cerrarTramoMenu}
          pie={
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTramoMenu(null)}>
                Cerrar
              </button>
              {tramoMenu.conductorId !== null && (
                <>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm text-error"
                    disabled={soloLectura}
                    title={motivoEscritura}
                    onClick={() => void quitarTramo(tramoMenu)}
                  >
                    Quitar
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={soloLectura}
                    title={motivoEscritura}
                    onClick={() => void moverTramo(tramoMenu)}
                  >
                    Mover
                  </button>
                </>
              )}
            </div>
          }
        >
          <p className="text-sm">
            {tramoMenu.conductor ? `Conductor: ${tramoMenu.conductor}` : "Sin conductor"}
            {tramoMenu.placa ? ` · ${tramoMenu.placa}` : ""}
          </p>
        </MarcoModal>
      )}

      {activando && (
        <MarcoModal
          abierto
          etiqueta="Activar conductor libre"
          titulo={`Activar a ${activando.nombre}`}
          antetitulo="Horas extra"
          ancho="sm"
          onCerrar={cerrarActivacion}
          pie={
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivando(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={motivoActivacion.trim() === ""}
                onClick={() => void confirmarActivacion()}
              >
                Activar
              </button>
            </div>
          }
        >
          <label className="flex flex-col gap-1 text-sm">
            Motivo (obligatorio)
            <textarea
              className="textarea textarea-bordered textarea-sm"
              value={motivoActivacion}
              onChange={(e) => setMotivoActivacion(e.target.value)}
              aria-label="Motivo de la activación"
            />
          </label>
        </MarcoModal>
      )}

      {propuesta && (
        <ModalPropuesta
          fecha={fecha}
          propuesta={propuesta}
          exclusivos={exclusivos}
          soloLectura={soloLectura}
          motivoBloqueo={motivoBloqueo}
          onCerrar={cerrarPropuesta}
          onAplicada={() => void recargar()}
        />
      )}

      {verFinDelDia && (
        <DrawerFinDelDia
          fecha={fecha}
          ubicaciones={ubicaciones}
          conductores={plan.conductores}
          soloLectura={soloLectura}
          motivoBloqueo={motivoBloqueo}
          onHojaRuta={(id) => void hojaDeRuta(id)}
          onCerrar={cerrarFinDelDia}
        />
      )}

      {operacion && (
        <DrawerOperacionVehiculo
          fecha={fecha}
          vehiculoId={operacion.vehiculoId}
          placa={vehiculoOperacion?.placa ?? ""}
          conductorId={operacion.conductorId}
          conductor={
            plan.conductores.find((c) => c.id === operacion.conductorId)?.nombre ?? ""
          }
          avisoCombustible={vehiculoOperacion?.avisoCombustible ?? false}
          onCerrar={cerrarOperacion}
        />
      )}

      <p className="text-xs text-base-content/60">
        La hoja de ruta es el insumo de la orden de movilización: la orden de movilización
        oficial y su número se emiten en el sistema de órdenes de movilización.
      </p>
    </div>
  );
};

export default LineaTiempoTransporte;

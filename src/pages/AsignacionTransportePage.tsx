/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Asignación de transporte
 * Archivo: AsignacionTransportePage.tsx
 * Responsabilidad: Pantalla P-03. Resolver el transporte de la jornada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SOLO LA DAF. La ruta la protege `RutaProtegida` y el servidor la protege con
 * `@Roles(DAF)` en endpoints propios bajo `/transporte`. **Ningún otro perfil monta este
 * componente**: no se oculta el panel, no se descarga.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LA VENTANA CIERRA LA ESCRITURA, NO LA CONSULTA. `VentanaCargaGuard` deja pasar toda
 * petición de lectura, así que la bandeja se ve a cualquier hora. Lo que cambia con la
 * hora es si se puede escribir, y **cuál de dos frases** acompaña al aviso:
 *
 *   · Antes de las 15H00 → aún no es su turno (caso 7). No ha perdido nada.
 *   · Después de las 16H30 → la ventana ya cerró (caso 8).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * DE DÓNDE SALE LA LISTA DE VEHÍCULOS. PV-33, cerrado el 2026-08-31.
 *
 * La da `GET /transporte/vehiculos?fecha=`, y llega **entera**. Hasta esa fecha la DAF no
 * tenía ningún endpoint para listar la flota —`GET /administracion/vehiculos` es del
 * `ADMINISTRADOR`— y la lista se componía con los vehículos habituales de los conductores
 * disponibles: un vehículo que no fuera habitual de nadie era inasignable desde aquí, y ni
 * siquiera se veía.
 *
 * Las placas que hoy no se pueden usar **vienen igual**, marcadas y con su motivo, y se
 * pintan deshabilitadas. Es el criterio de la regla 14: quien no puede ser convocado se
 * muestra, no se oculta.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Y SE PUEDE DESHACER. P-07 del análisis funcional del 2026-08-28.
 *
 * La bandeja solo listaba pendientes y no había ninguna transición de salida: una vez
 * asignado o declarado por propios medios, corregirse exigía una sentencia en la base. El
 * interruptor «Ver también los resueltos» trae las filas ya decididas, y desde el panel se
 * las devuelve a pendiente.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import AntesDeAsignar from "../components/transporte/AntesDeAsignar.tsx";
import BandejaTransporte from "../components/transporte/BandejaTransporte.tsx";
import CamposCalculados from "../components/cuadro/CamposCalculados.tsx";
import IndicadorFlota from "../components/transporte/IndicadorFlota.tsx";
import LineaTiempoTransporte from "../components/transporte/linea/LineaTiempoTransporte.tsx";
import TablaJornadaConductores from "../components/transporte/TablaJornadaConductores.tsx";
import ModalExito from "../components/common/ModalExito.tsx";
import PanelAsignacionTransporte from "../components/transporte/PanelAsignacionTransporte.tsx";
import PanelDestinos, {
  DOMICILIO,
} from "../components/transporte/PanelDestinos.tsx";
import Paginacion from "../components/common/Paginacion.tsx";
import { useCuadroDiario } from "../hooks/useCuadroDiario.ts";
import { useVentanaCarga } from "../hooks/useVentanaCarga.ts";
import { usePermiso } from "../hooks/usePermiso.ts";
import { useFechaDaf } from "../context/FechaDafContext.tsx";
import { ROLES_DE_TRANSPORTE } from "../config/env.ts";
import type {
  CapacidadFlota,
  ConductorDisponible,
  DestinoVehiculo,
  OperativoPendiente,
  UbicacionFlota,
  VehiculoDeLaFlota,
} from "../interfaces/Transporte.ts";
import { TransporteService } from "../services/transporte.service.ts";
import { claseDeAviso, presentarError } from "../utils/errorApi.util.ts";
import { comoHoraInstitucional } from "../utils/horario.util.ts";
import { paginar } from "../utils/listadoOperativos.util.ts";
import { coincideEnBandeja, SIN_PENDIENTES } from "../utils/flota.util.ts";
import { ANTETITULO_DAF } from "../utils/daf.util.ts";
import {
  momentoRespectoDeVentana,
  textoDeVentana,
} from "../utils/ventanaCarga.util.ts";

const AsignacionTransportePage = () => {
  /**
   * La misma jornada que arma P-01: la del **día siguiente**, y se puede cambiar.
   *
   * La DAF asigna esta tarde el transporte de los operativos de mañana, sobre el mismo
   * cuadro que los departamentos acaban de cargar. Fijar hoy dejaba la bandeja vacía
   * sin explicar por qué. Ver `jornada.util.ts`.
   *
   * Desde el 2026-10-06 es la FECHA DE TRABAJO COMPARTIDA de la DAF (`useFechaDaf`): la de
   * `?fecha=` si viene, si no la última elegida en cualquier pantalla del grupo.
   */
  const { fecha, setFecha } = useFechaDaf();
  const [params, setParams] = useSearchParams();
  const verCapacidad = usePermiso("flota:capacidad:ver");
  const verJornada = usePermiso("transporte:jornada:ver");

  const { cuadro, cargando: cargandoCuadro } = useCuadroDiario(fecha);
  // La ventana de la DAF, no la del primer rol de la lista de quien entra. Sin este
  // argumento, una cuenta con varios roles recibía la ventana de otro departamento y la
  // bandeja se bloqueaba sola justo en la hora y media de la DAF. Ver `useVentanaCarga`.
  const ventana = useVentanaCarga(ROLES_DE_TRANSPORTE);

  const [pendientes, setPendientes] = useState<OperativoPendiente[]>([]);
  // ¿Está DESPLEGADA la lista «Antes de asignar»? Entonces no se repiten banner ni chip de jornada.
  const [listaVisible, setListaVisible] = useState(false);
  const [conductores, setConductores] = useState<ConductorDisponible[]>([]);
  const [vehiculos, setVehiculos] = useState<VehiculoDeLaFlota[]>([]);
  const [capacidad, setCapacidad] = useState<CapacidadFlota | null>(null);
  const [cargando, setCargando] = useState(true);
  const [cargandoConductores, setCargandoConductores] = useState(true);

  /** P-07. Con esto puesto, la bandeja trae también lo ya decidido, para corregirlo. */
  const [verResueltos, setVerResueltos] = useState(false);

  /** RN-DAF-03. Dónde queda cada vehículo al terminar la jornada. */
  const [ubicaciones, setUbicaciones] = useState<UbicacionFlota[]>([]);
  const [destinos, setDestinos] = useState<DestinoVehiculo[]>([]);
  const [avisoDestino, setAvisoDestino] = useState<string | null>(null);

  const [seleccionado, setSeleccionado] = useState<OperativoPendiente | null>(
    null,
  );
  const [guardando, setGuardando] = useState(false);
  const [avisoPanel, setAvisoPanel] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; clase: string } | null>(
    null,
  );
  const [exito, setExito] = useState<string | null>(null);

  /**
   * DOS VISTAS (Fase 4, 2026-10-06). La LÍNEA DE TIEMPO por conductor es la principal: asigna por
   * tramos, encadena operativos y cierra el día. La TABLA heredada se conserva como pestaña para no
   * perder sus funciones (asignación clásica, propios medios, devolver a pendiente P-07 y el destino
   * del vehículo RN-DAF-03, que en la línea de tiempo pasa a «Fin del día»).
   */
  // La vista va en la URL (`?vista=tabla`): así la antigua «Jornada de los conductores» redirige
  // aquí abierta en su pestaña, y recargar no la pierde.
  const vista: "linea" | "tabla" = params.get("vista") === "tabla" ? "tabla" : "linea";
  const setVista = (nueva: "linea" | "tabla") => {
    const siguiente = new URLSearchParams(params);
    if (nueva === "tabla") siguiente.set("vista", "tabla");
    else siguiente.delete("vista");
    setParams(siguiente, { replace: true });
  };

  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(0);
  const [tamanio, setTamanio] = useState(10);

  const momento = momentoRespectoDeVentana(ventana.ventana);
  const soloLectura = !ventana.puedeEscribir;
  const horaApertura = ventana.ventana?.horaApertura
    ? comoHoraInstitucional(ventana.ventana.horaApertura)
    : null;
  // UN SOLO HORARIO (2026-10-06): el motivo de la apertura lo calcula el servidor de las horas reales.
  const motivoApertura = ventana.ventana?.motivoApertura ?? null;
  const estadoVentana = textoDeVentana(
    momento,
    ventana.cuentaAtras,
    horaApertura,
    ventana.horaCierre,
    motivoApertura,
  );
  /** El `title` de todo botón deshabilitado por la ventana: nunca un gris sin motivo. */
  const motivoBloqueo = soloLectura
    ? momento === "ANTES" && horaApertura
      ? `Disponible a las ${horaApertura}`
      : estadoVentana.texto
    : null;

  const cargarBandeja = useCallback(async () => {
    setCargando(true);

    try {
      const [filas, flota] = await Promise.all([
        TransporteService.consultarPendientes(fecha, verResueltos),
        TransporteService.consultarCapacidad(fecha),
      ]);
      setPendientes(filas);
      setCapacidad(flota);
      setAviso(null);
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setPendientes([]);
      setCapacidad(null);
      // Un 404 es una jornada que nadie abrió, no una avería.
      if (error.estado !== 404) {
        setAviso({ texto: error.mensaje, clase: claseDeAviso(error.trato) });
      }
    } finally {
      setCargando(false);
    }
  }, [fecha, verResueltos]);

  useEffect(() => {
    void cargarBandeja();
  }, [cargarBandeja]);

  /**
   * Conductores y flota se piden juntos: los dos alimentan el mismo panel y ninguno sirve
   * sin el otro. La bandera de vigencia cancela lógicamente si la fecha cambia antes de
   * que respondan.
   */
  useEffect(() => {
    let vigente = true;
    setCargandoConductores(true);

    Promise.all([
      TransporteService.consultarConductores(fecha),
      TransporteService.consultarVehiculos(fecha),
      TransporteService.consultarUbicaciones(),
      TransporteService.consultarDestinos(fecha),
    ])
      .then(([filas, flota, zonales, declarados]) => {
        if (!vigente) return;
        setConductores(filas);
        setVehiculos(flota);
        setUbicaciones(zonales);
        setDestinos(declarados);
      })
      .catch(() => {
        if (!vigente) return;
        setConductores([]);
        setVehiculos([]);
        setUbicaciones([]);
        setDestinos([]);
      })
      .finally(() => {
        if (vigente) setCargandoConductores(false);
      });

    return () => {
      vigente = false;
    };
  }, [fecha]);

  const coincidentes = useMemo(
    () => pendientes.filter((operativo) => coincideEnBandeja(operativo, busqueda)),
    [pendientes, busqueda],
  );

  const pagina0 = useMemo(
    () => paginar(coincidentes, pagina, tamanio),
    [coincidentes, pagina, tamanio],
  );

  useEffect(() => {
    if (pagina0.pagina !== pagina) setPagina(pagina0.pagina);
  }, [pagina0.pagina, pagina]);

  /**
   * Tras resolver un operativo se recarga la bandeja y **el panel se cierra**: la fila que
   * lo alimentaba ya no está pendiente, y dejarla en pantalla invitaría a asignarla otra
   * vez. Es el caso 5 del plan.
   */
  const alResolver = useCallback(
    async (mensaje: string) => {
      setExito(mensaje);
      setSeleccionado(null);
      setAvisoPanel(null);
      await cargarBandeja();
    },
    [cargarBandeja],
  );

  /**
   * Cambiar de jornada cierra el panel y vuelve a la primera página.
   *
   * El operativo seleccionado es de la bandeja que se abandona: dejarlo abierto mientras
   * detrás se carga otra jornada permitiría asignar conductor a un operativo que ya no
   * está en pantalla.
   */
  const cambiarJornada = useCallback((nueva: string) => {
    setFecha(nueva);
    setSeleccionado(null);
    setAvisoPanel(null);
    setPagina(0);
  }, [setFecha]);

  const asignar = useCallback(
    async (conductorId: number, vehiculoId: number) => {
      if (!seleccionado) return;

      setGuardando(true);
      setAvisoPanel(null);

      try {
        const resultado = await TransporteService.asignar(seleccionado.id, {
          conductorId,
          vehiculoId,
        });
        await alResolver(
          `Transporte asignado a ${resultado.identificador}: ${
            resultado.conductor?.nombreCompleto ?? "conductor"
          } · ${resultado.vehiculo?.placa ?? "vehículo"}.`,
        );
      } catch (fallo: unknown) {
        // Caso 4: las reglas de descanso del conductor llegan en el 409, con el nombre y
        // el motivo. La selección se conserva: el panel sigue abierto tal como estaba.
        setAvisoPanel(presentarError(fallo).mensaje);
      } finally {
        setGuardando(false);
      }
    },
    [seleccionado, alResolver],
  );

  const declararPropiosMedios = useCallback(async () => {
    if (!seleccionado) return;

    setGuardando(true);
    setAvisoPanel(null);

    try {
      const resultado = await TransporteService.declararPropiosMedios(
        seleccionado.id,
      );
      await alResolver(
        `${resultado.identificador} se cubrirá por propios medios. No se asignó vehículo.`,
      );
    } catch (fallo: unknown) {
      setAvisoPanel(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  }, [seleccionado, alResolver]);

  /**
   * P-07. Devuelve el operativo a pendiente.
   *
   * Cierra el panel igual que las otras dos acciones: la fila cambió de estado y el panel
   * que la mostraba quedó describiendo algo que ya no es. Con el interruptor de resueltos
   * apagado, además, la fila desaparece de la bandeja.
   */
  const desasignar = useCallback(async () => {
    if (!seleccionado) return;

    setGuardando(true);
    setAvisoPanel(null);

    try {
      const resultado = await TransporteService.desasignar(seleccionado.id);
      await alResolver(
        `${resultado.identificador} vuelve a quedar pendiente de transporte.`,
      );
    } catch (fallo: unknown) {
      setAvisoPanel(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  }, [seleccionado, alResolver]);

  /** RN-DAF-03. Lo declarado, indexado para que el panel resuelva cada fila en O(1). */
  const destinosPorVehiculo = useMemo(
    () => new Map(destinos.map((destino) => [destino.vehiculoId, destino])),
    [destinos],
  );

  /**
   * Declara el destino de un vehículo. El desplegable entrega texto.
   *
   * Volver a «Sin declarar» no se envía: el contrato no tiene forma de expresar «retira lo
   * declarado» —`ck_destino_sujeto` exige zonal o domicilio— y borrar la fila sería otra
   * operación. Se deja anotado en lugar de inventarla.
   */
  const declararDestino = useCallback(
    async (vehiculoId: number, valor: string) => {
      if (valor === "") return;

      setGuardando(true);
      setAvisoDestino(null);

      try {
        await TransporteService.declararDestino(vehiculoId, fecha, {
          domicilio: valor === DOMICILIO,
          ubicacionId: valor === DOMICILIO ? null : Number(valor),
        });

        setDestinos(await TransporteService.consultarDestinos(fecha));
      } catch (fallo: unknown) {
        setAvisoDestino(presentarError(fallo).mensaje);
      } finally {
        setGuardando(false);
      }
    },
    [fecha],
  );

  return (
    <section className="app-page-shell">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <p className="page-heading-kicker font-semibold uppercase">
            {ANTETITULO_DAF}
          </p>
          <h1 className="page-heading-title">
            Asignación de transporte
          </h1>
          {/* Con «Antes de asignar» desplegada, el chip de jornada repetiría su primer punto. */}
          {!listaVisible && (
            <CamposCalculados
              cuadro={cuadro}
              cargando={cargandoCuadro}
            />
          )}
        </div>

        {/* La misma jornada que P-01, y por el mismo motivo: una bandeja vacía puede
            serlo porque no hay pendientes o porque se está mirando el día equivocado. */}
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

      {/*
        «ANTES DE ASIGNAR» (2026-10-06): cuadro, turnos, ventana (con su cuenta atrás) y
        conductores completos, cada uno en texto y con el enlace para resolverlo.
      */}
      <AntesDeAsignar
        fecha={fecha}
        momento={momento}
        cuentaAtras={ventana.cuentaAtras}
        horaApertura={horaApertura}
        horaCierre={ventana.horaCierre}
        motivoApertura={motivoApertura}
        cargandoVentana={ventana.cargando}
        onListaVisible={setListaVisible}
      />

      {/*
        UN SOLO AVISO DE ESTADO (2026-10-06). Antes eran tres apilados —«Edición restringida»,
        «Aún no es el turno de la DAF» / «ya cerró» y la cuenta atrás— que decían cosas
        distintas del mismo hecho. Casos 7 y 8 se siguen distinguiendo: antes de abrir no se ha
        perdido nada (info); después de cerrar, sí (error). La regla de RN-40 va en la misma frase.
      */}
      {/* Con la lista desplegada, la ventana ya está dicha en ella: no se repite aquí (2026-10-06). */}
      {!ventana.cargando && !listaVisible && (
        <div
          className={`alert ${
            !soloLectura
              ? "alert-info"
              : momento === "ANTES"
                ? "alert-info"
                : "alert-error"
          }`}
          role="status"
        >
          <span>
            {/*
              UN SOLO HORARIO (2026-10-06). Antes se añadía al final `ventana.mensaje`, que era el
              texto libre de «Ventanas y parámetros» y decía otras horas («15H00 a 16H30») que la
              lista. Ahora el mensaje lo compone el servidor de las horas reales y es el único horario.
            */}
            {soloLectura
              ? `${momento === "ANTES" ? "Aún no es el turno de la DAF: solo lectura." : "La ventana de asignación ya cerró: solo lectura."}${ventana.mensaje ? ` ${ventana.mensaje}` : ""}`
              : `${estadoVentana.texto}.`}{" "}
            De cada operativo solo se completa el conductor y la placa; el resto lo cargó el
            departamento responsable.
          </span>
        </div>
      )}

      {/* Caso 9: se avisa, no se bloquea. */}
      {capacidad?.hayAdvertencia && capacidad.advertencia && (
        <div
          className="alert alert-warning"
          role="status"
        >
          <span>{capacidad.advertencia}</span>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Vista de la asignación"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={vista === "linea"}
          onClick={() => setVista("linea")}
          className={`btn btn-sm ${vista === "linea" ? "btn-primary" : "btn-ghost"}`}
        >
          Línea de tiempo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={vista === "tabla"}
          onClick={() => setVista("tabla")}
          className={`btn btn-sm ${vista === "tabla" ? "btn-primary" : "btn-ghost"}`}
        >
          Vista de tabla
        </button>
      </div>

      {vista === "linea" && (
        <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
          <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="app-section-heading text-sm font-semibold uppercase text-primary/95">Planificación del día</h2>
          </div>
          <div className="app-data-panel-body px-2 pb-4 pt-2 md:px-4">
            <LineaTiempoTransporte
              key={fecha}
              fecha={fecha}
              soloLectura={soloLectura}
              ubicaciones={ubicaciones}
              motivoBloqueo={motivoBloqueo}
              verCapacidad={verCapacidad}
            />
          </div>
        </div>
      )}

      {/* La antigua P-14 vive aquí desde el 2026-10-06, con su mismo permiso de lectura. */}
      {vista === "tabla" && verJornada && <TablaJornadaConductores fecha={fecha} />}

      {vista === "tabla" && aviso && (
        <div
          className={`alert ${aviso.clase}`}
          role="alert"
        >
          <span>{aviso.texto}</span>
        </div>
      )}

      {vista === "tabla" && seleccionado && (
        <PanelAsignacionTransporte
          // Cambiar de fila vuelve a montar el panel: así la selección del operativo
          // anterior no sobrevive un instante sobre el nuevo.
          key={seleccionado.id}
          operativo={seleccionado}
          conductores={conductores}
          vehiculos={vehiculos}
          cargandoConductores={cargandoConductores}
          soloLectura={soloLectura}
          guardando={guardando}
          aviso={avisoPanel}
          onAsignar={(conductorId, vehiculoId) =>
            void asignar(conductorId, vehiculoId)
          }
          onPropiosMedios={() => void declararPropiosMedios()}
          onDesasignar={() => void desasignar()}
          onCancelar={() => {
            setSeleccionado(null);
            setAvisoPanel(null);
          }}
        />
      )}

      {vista === "tabla" && (
      <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
        <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="app-section-heading text-sm font-semibold uppercase text-primary/95">
            Planificaciones recibidas
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <IndicadorFlota
              capacidad={capacidad}
              cargando={cargando}
            />
            <span className="badge badge-ghost badge-sm">
              {cargando
                ? "Cargando…"
                : `${pendientes.length} ${
                    pendientes.length === 1 ? "pendiente" : "pendientes"
                  }`}
            </span>
          </div>
        </div>

        <div className="app-data-panel-body flex flex-col gap-3 px-2 pb-4 pt-2 md:px-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              className="input input-bordered input-sm w-full sm:max-w-xs"
              placeholder="Buscar…"
              aria-label="Buscar en la bandeja"
              value={busqueda}
              onChange={(evento) => {
                setBusqueda(evento.target.value);
                setPagina(0);
              }}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setBusqueda("");
                setPagina(0);
              }}
              disabled={busqueda === ""}
            >
              Limpiar filtros
            </button>

            {/*
              P-07. Sin esto no hay nada que corregir: la bandeja por omisión solo trae
              pendientes, y un operativo mal asignado desaparecía de la vista en cuanto se
              guardaba.
            */}
            <label className="label cursor-pointer gap-2">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                checked={verResueltos}
                onChange={(evento) => {
                  setVerResueltos(evento.target.checked);
                  setSeleccionado(null);
                  setPagina(0);
                }}
              />
              <span className="label-text text-xs">
                Ver también los ya resueltos
              </span>
            </label>
          </div>

          <BandejaTransporte
            operativos={pagina0.filas}
            seleccionadoId={seleccionado?.id ?? null}
            onSeleccionar={(operativo) => {
              setSeleccionado(operativo);
              setAvisoPanel(null);
            }}
            soloLectura={soloLectura}
            mensajeVacio={
              cargando
                ? "Cargando la bandeja…"
                : busqueda !== ""
                  ? "Ningún operativo coincide con la búsqueda."
                  : // Caso 10: no queda nada por resolver, y se dice así.
                    SIN_PENDIENTES
            }
          />

          {coincidentes.length > 0 && (
            <Paginacion
              page={pagina0.pagina}
              pageSize={tamanio}
              total={pagina0.total}
              onPage={setPagina}
              onPageSize={setTamanio}
              etiqueta="operativos"
            />
          )}
        </div>
      </div>
      )}

      {/* RN-DAF-03. Va DESPUÉS de la bandeja: primero se resuelve quién lleva qué, y
          después dónde queda cada vehículo al terminar. Es el orden de la hoja de la DAF. */}
      {vista === "tabla" && (
      <PanelDestinos
        vehiculos={vehiculos}
        ubicaciones={ubicaciones}
        destinos={destinosPorVehiculo}
        soloLectura={soloLectura}
        guardando={guardando}
        aviso={avisoDestino}
        onDeclarar={(vehiculoId, valor) =>
          void declararDestino(vehiculoId, valor)
        }
      />
      )}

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

export default AsignacionTransportePage;

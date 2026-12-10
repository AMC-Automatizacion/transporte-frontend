/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de flota
 * Archivo: AdminFlotaPage.tsx
 * Responsabilidad: Pantalla P-12 «Flota y garajes»: lo que la DAF puede asignar al planificar el
 *                  día —vehículos, conductores y dónde se guarda la flota—.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-20
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * POR QUÉ EXISTE. Los endpoints de la flota estaban en el servidor desde M-17 y hasta el
 * 2026-08-20 **solo se podían usar con curl** (limitación L-11), con la flota en cero (PV-03):
 * la DAF no podía asignar transporte a ningún operativo.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REDISEÑO DEL 2026-10-14: INDICADORES + PESTAÑAS + CAJÓN.
 *
 *   · Cuatro indicadores del servidor (`GET /administracion/flota/resumen`), clicables: cada
 *     uno abre su pestaña con su filtro, que se ve como ficha y se quita aparte.
 *   · Tres pestañas en lugar de tres tablas apiladas, con la pestaña y el filtro en la URL
 *     (`?tab=vehiculos|conductores|garajes&filtro=…`). `?conductor=<id>` —el enlace desde
 *     «Planificar el día»— sigue abriendo la ficha de ese conductor.
 *   · Barra común: buscador, Activos | De baja | Todos (Vigentes en garajes), **arranca en
 *     Activos** —antes arrancaba en «Todos» con los dados de baja mezclados—, contador y alta.
 *   · Alta y edición en un cajón por registro (`DrawerVehiculo`, `DrawerConductor`,
 *     `DrawerGaraje`); `MensajeModal` solo para confirmar la baja y el descarte.
 *   · La baja SE DESHACE («Reactivar»), y antes de confirmarla se pregunta al servidor qué
 *     pasaría (`impacto-baja`): con transporte asignado desde hoy no se ofrece —el servidor la
 *     rechazaría con 409—, y la de un vehículo nombra a los conductores que quedarán sin él (D3).
 *   · Tras guardar: aviso breve y fila resaltada.
 *
 * AJUSTES DEL 2026-10-15:
 *   · Placa normalizada (`PMA-3370`) al guardar, buscar, comparar y mostrar.
 *   · «Documentos por vencer» dice cuántos no tienen fechas y abre «Con alertas de documentos»
 *     (vencidos, por vencer y sin fechas), ficha junto al buscador.
 *   · PAGINADO en el navegador, igual en las tres pestañas: 10 filas por omisión (10/25/50),
 *     `?page=&size=` en la URL. Desde el 2026-11-25 cambiar de pestaña vuelve a la página 1 (D4;
 *     antes cada pestaña recordaba la suya); el paginador sale completo aunque todo quepa en una
 *     (2026-11-27). Buscar, cambiar el segmentado o la ficha vuelve a la primera; guardar lleva a
 *     la página de la fila; una baja que vacía la página retrocede. Cada pestaña lleva solo su
 *     contador (el del panel se retiró el 2026-11-27).
 *   · Sin `?fecha=`: el menú ya no la pone en este enlace y, si llega, se quita.
 *
 * MANTENIMIENTO EN VEHÍCULOS, PESTAÑAS Y BAJA REAL (2026-10-20, plan «flota-mantenimiento-baja»):
 *   · Pestañas Conductores · Vehículos · Garajes autorizados; **por omisión, Conductores**.
 *   · Cinco indicadores, en ese orden: Conductores activos · Vehículos activos · **En taller hoy**
 *     (ámbar si hay; abre Vehículos en Lista con la ficha «Solo en taller ese día») · Documentos por
 *     vencer · Sin conductor habitual. «Datos incompletos» de los conductores dejó de ser tarjeta: es
 *     un enlace en la pestaña Conductores que pone el mismo filtro (`?filtro=incompletos`).
 *   · Vehículos: «Estado el día» (hoy en Quito por omisión) y [Lista | Calendario semanal]
 *     (`?vista=calendario`). La lista suma «Disponibilidad»; el calendario (`CalendarioTaller`) va
 *     placa × 7 días. Los dos leen `FlotaService.disponibilidad` (una consulta por fecha).
 *   · «Programar mantenimiento» (`DrawerMantenimiento`, permiso `flota:mantenimiento`) se abre desde
 *     la fila; la página «Mantenimiento de vehículos» se retiró y su ruta trae aquí.
 *   · LA BAJA YA NO SE BLOQUEA ANTES DE PREGUNTAR: confirma con `MensajeModal` peligro y decide el
 *     servidor; su 409 (con el motivo real, D2) queda en el MISMO modal. Hecha, aviso breve «X dado
 *     de baja» con [Deshacer] (reactiva). La espera de la baja es de 15 s (`flota.service.ts`).
 *
 * PLANTILLA VISUAL (2026-10-24): `EncabezadoPagina` y `PanelTabla` con las pestañas en la cabecera
 * azul (`Pestanas sobreBarra`, sin números) y «+ Nuevo …» a su derecha. La barra blanca lleva el
 * buscador, la ficha del indicador, el segmentado, lo propio de Vehículos y, a la derecha, «Ver datos
 * incompletos»; el contador «X de Y» se retiró (el total está en el paginador). La ayuda de cada
 * pestaña pasó a la nota del pie.
 *
 * PROTOTIPO DE FLOTA (2026-11-24, `transporte-backend/docs/PLAN-flota-garajes-prototipo.md`):
 *   · Seis tarjetas con chevron a la derecha (2026-11-25, opción A; la acción, «Ver conductores»,
 *     va en el title). Una sola marcada a la vez: las de navegación (Conductores / Vehículos activos)
 *     con su pestaña en «Activos» y sin filtro de tarjeta, y entonces un segundo clic no hace nada;
 *     las de filtro con su filtro puesto en la pestaña actual, y un segundo clic lo quita. Bajo la
 *     fila, el chip «Filtro: <tarjeta> ✕». Antes, con «Ver →» (la marcada lleva el anillo azul):
 *     Conductores activos (con «cubren X de Y vehículos» y la barra de cobertura), Vehículos
 *     activos, En taller hoy, Documentos por vencer (matrícula, SOAT o licencia; D4: abre Vehículos
 *     o, si solo hay licencias, Conductores), Sin fechas de documentos y Sin conductor habitual.
 *   · Chips naranjas con su número junto a Activos / De baja / Todos (`ChipFiltroFlota`): Datos
 *     incompletos (D2: faltantes o licencia sin vencimiento), Sin conductor, Sin fechas y Sin zonal.
 *     Los filtros que solo pone una tarjeta salen como chip con «✕» mientras están puestos. Se
 *     retiraron la ficha y el enlace «Ver datos incompletos».
 *   · Pestañas con su número (activos o vigentes), 25 filas por omisión y, en Vehículos, un solo
 *     banner con los que no tienen fechas o conductor y «Disponibilidad del» en una línea.
 *   · Un kilometraje que sube más que `kmSaltoConfirmar` se confirma antes de guardar (D3).
 *   · «Asignar zonal» abre el cajón del garaje con la zonal enfocada.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): es la pantalla de ejemplo del DS. `HeaderPage` con
 * «+ Nuevo …» en sus acciones; seis `KpiCard` con su icono de 42 px y su tono; el aviso de Vehículos
 * en `Alert` con su acción; `DataPanel` con las pestañas en la cabecera, el contador de lo filtrado
 * y el buscador; las tablas en `ui/Table` con la fila de filtros, `RowActions` y la paginación (que
 * sigue en la URL); la baja y el salto de kilometraje con `mensaje.confirmar`, y la eliminación en
 * `ModalEliminarFlota` (modal de confirmación que pide escribir el nombre o la placa).
 *
 * Contrato: `transporte-backend/docs/CONTRATO-flota-y-garajes.md`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import Alert from "../components/ui/Alert.tsx";
import Button from "../components/ui/Button.tsx";
import DataPanel from "../components/ui/DataPanel.tsx";
import FilterBar from "../components/ui/FilterBar.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import Input from "../components/ui/Input.tsx";
import KpiCard from "../components/ui/KpiCard.tsx";
import SegmentedControl from "../components/ui/SegmentedControl.tsx";
import Tabs from "../components/ui/Tabs.tsx";
import type { PaginacionControlada } from "../components/ui/Table.tsx";
import CalendarioTaller from "../components/flota/CalendarioTaller.tsx";
import DrawerConductor from "../components/flota/DrawerConductor.tsx";
import DrawerMantenimiento from "../components/flota/DrawerMantenimiento.tsx";
import DrawerGaraje from "../components/flota/DrawerGaraje.tsx";
import DrawerVehiculo from "../components/flota/DrawerVehiculo.tsx";
import PanelTurnosConductor from "../components/flota/PanelTurnosConductor.tsx";
import TablaConductores from "../components/flota/TablaConductores.tsx";
import TablaGarajes from "../components/flota/TablaGarajes.tsx";
import ModalEliminarFlota from "../components/flota/ModalEliminarFlota.tsx";
import TablaVehiculos from "../components/flota/TablaVehiculos.tsx";
import ChipFiltroFlota from "../components/flota/ChipFiltroFlota.tsx";
import { CONFIG_CONDUCTORES } from "../components/flota/configTurnosConductores.ts";
import { TurnosConductoresService } from "../services/turnosConductores.service.ts";
import { turnoBase } from "../utils/turnosConductores.util.ts";
import type {
  DisponibilidadDeVehiculo,
  DisponibilidadFlota,
  ImpactoBaja,
  ResumenFlota,
} from "../interfaces/Flota.ts";
import type { Conductor, UbicacionFlota, Vehiculo } from "../interfaces/Transporte.ts";
import { useAusenciasDeLaFlota } from "../hooks/useAusenciasDeLaFlota.ts";
import { usePermiso } from "../hooks/usePermiso.ts";
import { PersonalService } from "../services/personal.service.ts";
import type { FilaDirectorio } from "../interfaces/DirectorioAuth.ts";
import { CatalogoCuadroService } from "../services/catalogoCuadro.service.ts";
import { FlotaService } from "../services/flota.service.ts";
import { avisoDeFallo, presentarError, type AvisoTexto } from "../utils/errorApi.util.ts";
import {
  conductorIncompleto,
  conductoresHabitualesDe,
  esGarajeVigente,
  filtrarConductores,
  filtrarGarajes,
  filtrarVehiculos,
  formatoKilometraje,
  hoyEnGuayaquil,
  normalizarPlaca,
  saltoDeKmSinConfirmar,
  sinFechasDeDocumentos,
  type FiltroEstado,
  type FiltroIndicador,
} from "../utils/flota.util.ts";
import {
  KM_MAXIMO_POR_DEFECTO,
  KM_SALTO_POR_DEFECTO,
  cambiosDeConductor,
  cuerpoAltaConductor,
  cuerpoGaraje,
  cuerpoVehiculo,
  type ValoresConductor,
  type ValoresGaraje,
  type ValoresVehiculo,
} from "../utils/formularioFlota.util.ts";
import { MS_RESALTADO, paginar } from "../utils/listadoOperativos.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";

type Pestana = "vehiculos" | "conductores" | "garajes";

const PESTANAS: {
  id: Pestana;
  titulo: string;
  ayuda: string;
  marcador: string;
  nuevo: string;
}[] = [
  {
    id: "conductores",
    titulo: "Conductores",
    ayuda:
      "Los conductores viven en su propio maestro; no se les asignan operativos, solo el transporte de ellos.",
    marcador: "Buscar cédula, nombre o placa…",
    nuevo: "+ Nuevo conductor",
  },
  {
    id: "vehiculos",
    titulo: "Vehículos",
    ayuda: "Un vehículo sin conductor habitual no se propone automáticamente al planificar el día.",
    marcador: "Buscar placa, marca o modelo…",
    nuevo: "+ Nuevo vehículo",
  },
  {
    id: "garajes",
    titulo: "Garajes autorizados",
    ayuda:
      "Destinos posibles de la flota al terminar la jornada. Los garajes con zonal se sugieren automáticamente. «Uso reciente» muestra los últimos 45 días, del más reciente al más antiguo.",
    marcador: "Buscar garaje o dirección…",
    nuevo: "+ Nuevo garaje",
  },
];

const esPestana = (valor: string | null): valor is Pestana =>
  valor === "vehiculos" || valor === "conductores" || valor === "garajes";

/** Qué filtro de indicador vale en cada pestaña. Uno ajeno en la URL se ignora. */
const INDICADORES_DE: Record<Pestana, FiltroIndicador[]> = {
  vehiculos: ["sin-conductor", "sin-fechas", "por-vencer", "en-taller"],
  conductores: ["incompletos", "licencia-por-vencer"],
  garajes: ["sin-zonal"],
};

/** Los chips de cada pestaña que se ven siempre, con su número (2026-11-24). */
const CHIPS_DE: Record<Pestana, FiltroIndicador[]> = {
  // «Sin conductor» dejó de ser un chip de aviso (2026-12-02): el conductor se elige por día.
  vehiculos: ["sin-fechas"],
  conductores: ["incompletos"],
  garajes: ["sin-zonal"],
};

const NOMBRE_INDICADOR: Record<FiltroIndicador, string> = {
  "por-vencer": "Documentos por vencer",
  "sin-fechas": "Sin fechas",
  "sin-conductor": "Sin conductor",
  incompletos: "Datos incompletos",
  "licencia-por-vencer": "Licencia por vencer",
  "sin-zonal": "Sin zonal",
  "en-taller": "Solo en taller ese día",
};

/** La vista de la pestaña Vehículos (`?vista=`): la lista o el calendario semanal de taller. */
type VistaVehiculos = "lista" | "calendario";

const VISTAS: { valor: VistaVehiculos; nombre: string }[] = [
  { valor: "lista", nombre: "Lista" },
  { valor: "calendario", nombre: "Calendario semanal" },
];

const opcionesEstado = (pestana: Pestana): { valor: FiltroEstado; nombre: string }[] => [
  { valor: "activos", nombre: pestana === "garajes" ? "Vigentes" : "Activos" },
  { valor: "inactivos", nombre: "De baja" },
  { valor: "todos", nombre: "Todos" },
];

type Edicion =
  | { tipo: "vehiculo"; registro: Vehiculo | null }
  | { tipo: "conductor"; registro: Conductor | null }
  | { tipo: "garaje"; registro: UbicacionFlota | null; enfocarZonal?: boolean };

type PorDarDeBaja =
  | { tipo: "vehiculo"; registro: Vehiculo; impacto: ImpactoBaja | null }
  | { tipo: "conductor"; registro: Conductor }
  | { tipo: "garaje"; registro: UbicacionFlota };

/** La fila recién tocada, con su pestaña: los ids de vehículos y conductores se repiten. */
type Resaltado = { tipo: Pestana; id: number } | null;

const TEXTO_BAJA: Record<PorDarDeBaja["tipo"], string> = {
  vehiculo:
    "Dejará de ofrecerse en la asignación de transporte. Su historial se conserva y puede reactivarlo después.",
  conductor:
    "Dejará de ofrecerse a la DAF. Su historial se conserva y puede reactivarlo después.",
  garaje:
    "Ya no podrá elegirse como destino de la flota al terminar la jornada. Su historial se conserva y puede reactivarlo después.",
};

/** La pestaña de cada tipo de baja. */
const PESTANA_DE: Record<PorDarDeBaja["tipo"], Pestana> = {
  vehiculo: "vehiculos",
  conductor: "conductores",
  garaje: "garajes",
};

/** Filas por página que se ofrecen; la primera es la de omisión. */
const TAMANOS = [10, 25, 50] as const;
/**
 * 10 por omisión (2026-11-25, plan `PLAN-flota-paginacion.md`, D2). Del 2026-11-24 a esta fecha fueron
 * 25: con los 19 vehículos todo cabía en una página y el paginador no se veía.
 */
const TAMANO_POR_DEFECTO = TAMANOS[0];

/** `?size=` válido, o el de omisión. */
const tamanoDeUrl = (valor: string | null): number => {
  const numero = Number(valor);
  return (TAMANOS as readonly number[]).includes(numero) ? numero : TAMANO_POR_DEFECTO;
};

/** `?page=` (desde 1 en la URL) como índice desde 0; lo que no es una página, la primera. */
const paginaDeUrl = (valor: string | null): number => {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero >= 1 ? numero - 1 : 0;
};

const porPestana = <T,>(valor: T): Record<Pestana, T> => ({
  vehiculos: valor,
  conductores: valor,
  garajes: valor,
});

const AdminFlotaPage = () => {
  const [params, setParams] = useSearchParams();
  const pestana: Pestana = esPestana(params.get("tab")) ? (params.get("tab") as Pestana) : "conductores";
  const vista: VistaVehiculos = params.get("vista") === "calendario" ? "calendario" : "lista";
  const filtroUrl = params.get("filtro") as FiltroIndicador | null;
  const indicador = filtroUrl && INDICADORES_DE[pestana].includes(filtroUrl) ? filtroUrl : null;

  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [conductores, setConductores] = useState<Conductor[]>([]);
  const [garajes, setGarajes] = useState<UbicacionFlota[]>([]);
  const [resumen, setResumen] = useState<ResumenFlota | null>(null);
  const [zonales, setZonales] = useState<{ id: number; nombre: string }[]>([]);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);

  const [busquedas, setBusquedas] = useState<Record<Pestana, string>>({
    vehiculos: "",
    conductores: "",
    garajes: "",
  });
  const [estados, setEstados] = useState<Record<Pestana, FiltroEstado>>({
    vehiculos: "activos",
    conductores: "activos",
    garajes: "activos",
  });

  /**
   * La página (desde 0) y las filas por página DE CADA PESTAÑA: al volver a una, sigue donde se
   * dejó. La de la pestaña abierta arranca de `?page=` / `?size=`.
   */
  const [paginas, setPaginas] = useState<Record<Pestana, number>>(() => ({
    ...porPestana(0),
    [pestana]: paginaDeUrl(params.get("page")),
  }));
  const [tamanos, setTamanos] = useState<Record<Pestana, number>>(() => ({
    ...porPestana<number>(TAMANO_POR_DEFECTO),
    [pestana]: tamanoDeUrl(params.get("size")),
  }));
  /**
   * La fila guardada o reactivada cuya página hay que abrir cuando llegue la lista RECARGADA: se
   * guarda la lista de antes (`origen`) para no buscarla en la vieja.
   */
  const filaPorMostrar = useRef<{ fila: NonNullable<Resaltado>; origen: unknown[] } | null>(null);
  const refTabla = useRef<HTMLDivElement>(null);

  const [edicion, setEdicion] = useState<Edicion | null>(null);
  /** Cambia en cada apertura: el cajón se monta de nuevo con sus valores iniciales. */
  const [apertura, setApertura] = useState(0);
  const [errorCajon, setErrorCajon] = useState<string | null>(null);
  /** El registro que se va a ELIMINAR (2026-11-25); `null` = modal cerrado. */
  const [eliminacion, setEliminacion] = useState<
    { tipo: "vehiculo" | "conductor" | "garaje"; id: number; nombre: string } | null
  >(null);
  const [aviso, setAviso] = useState<AvisoTexto | null>(null);
  const [resaltado, setResaltado] = useState<Resaltado>(null);
  const saltoConfirmar = resumen?.kmSaltoConfirmar ?? KM_SALTO_POR_DEFECTO;

  /**
   * Ausencias de los conductores (2026-10-16, permiso `flota:ausencias`): el distintivo de la tabla.
   * Desde el 2026-11-26 (D2) «Turnos» lleva a Turnos de conductores filtrado por ese conductor, y las
   * ausencias se registran allí con un clic en su nombre (el mismo cajón).
   */
  const puedeAusencias = usePermiso("flota:ausencias");
  /*
    «NUEVO CONDUCTOR» DESDE AUTH CENTRAL (2026-12-01, plan `PLAN-conductor-desde-auth.md`): el mismo
    directorio que «Nuevo funcionario» (`GET /administracion/directorio`), pedido una vez por visita al
    abrir el alta; «Actualizar» vuelve a preguntar. Sin el permiso, el alta sigue siendo manual.
  */
  const leeDirectorio = usePermiso("personal:directorio:ver");
  const [directorio, setDirectorio] = useState<{
    filas: FilaDirectorio[];
    disponible: boolean;
    motivo: string | null;
    cargando: boolean;
  }>({ filas: [], disponible: true, motivo: null, cargando: false });
  const directorioPedido = useRef(false);
  const cargarDirectorio = useCallback(async () => {
    setDirectorio((antes) => ({ ...antes, cargando: true }));
    try {
      const respuesta = await PersonalService.consultarDirectorio();
      setDirectorio({ filas: respuesta.personas, disponible: respuesta.disponible, motivo: respuesta.motivo, cargando: false });
    } catch (fallo: unknown) {
      setDirectorio({ filas: [], disponible: false, motivo: presentarError(fallo).mensaje, cargando: false });
    }
  }, []);
  const verTurnos = usePermiso("flota:administrar");
  const navegar = useNavigate();
  const hoyFlota = hoyEnGuayaquil();
  const { porConductor: ausenciasPorConductor } = useAusenciasDeLaFlota(puedeAusencias, hoyFlota);

  /**
   * Mantenimiento en la pestaña Vehículos (2026-10-20): «Estado el día» (hoy por omisión), la semana
   * del calendario (arranca en ese día) y la versión que sube tras cada escritura para releer.
   */
  const puedeProgramar = usePermiso("flota:mantenimiento");
  const [fechaEstado, setFechaEstado] = useState(hoyFlota);
  const [desdeSemana, setDesdeSemana] = useState(hoyFlota);
  const [versionTaller, setVersionTaller] = useState(0);
  const [estadoDia, setEstadoDia] = useState<DisponibilidadFlota | null>(null);
  const [semana, setSemana] = useState<{ datos: DisponibilidadFlota | null; error: string | null }>({
    datos: null,
    error: null,
  });
  const [enMantenimiento, setEnMantenimiento] = useState<Vehiculo | null>(null);

  /*
    TURNO BASE (2026-11-25, solo presentación): la matriz del mes de Turnos de conductores, en
    lectura, para decir «Turno base: Día» en la tabla. Si falla, la columna dice «—».
  */
  const [turnosBase, setTurnosBase] = useState<ReadonlyMap<number, string>>(new Map());
  useEffect(() => {
    let vigente = true;
    const conTurno = CONFIG_CONDUCTORES.modoConductores?.conTurno ?? [];
    const nombres = new Map(CONFIG_CONDUCTORES.estados.map((e) => [e.valor, e.nombre]));
    TurnosConductoresService.obtenerMatriz(hoyFlota.slice(0, 7))
      .then((matrizMes) => {
        if (!vigente) return;
        const mapa = new Map<number, string>();
        for (const persona of matrizMes.personas) {
          const base = turnoBase(persona.celdas, conTurno);
          if (base) mapa.set(persona.funcionarioId, nombres.get(base) ?? base);
        }
        setTurnosBase(mapa);
      })
      .catch(() => {
        // Sin la matriz, la columna dice «—»: la flota se administra igual.
      });
    return () => {
      vigente = false;
    };
  }, [hoyFlota]);

  /** `?conductor=<id>` se lee UNA vez: abre su ficha y la URL se limpia. */
  const conductorDeUrl = useRef(params.get("conductor"));

  const abrir = useCallback(
    (nueva: Edicion) => {
      setErrorCajon(null);
      setEnMantenimiento(null);
      setApertura((antes) => antes + 1);
      setEdicion(nueva);
      // El alta de un conductor empieza en el directorio de Auth: se pide la primera vez.
      if (nueva?.tipo === "conductor" && nueva.registro === null && leeDirectorio && !directorioPedido.current) {
        directorioPedido.current = true;
        void cargarDirectorio();
      }
    },
    [leeDirectorio, cargarDirectorio],
  );

  /**
   * Los tres maestros, **siempre con los de baja** (quien no encuentra un registro lo vuelve a dar
   * de alta y choca con la unicidad), y el resumen aparte: si los indicadores fallan, la flota se
   * administra igual.
   */
  /*
    `setParams` cambia de identidad con cada cambio de la URL (react-router 7). Si `cargar` dependiera
    de él, cada paso de página volvería a pedir las tres listas y el resumen (2026-11-25). Se lee de
    una referencia.
  */
  const setParamsRef = useRef(setParams);
  setParamsRef.current = setParams;
  /* «En taller» (2026-12-03, plan `PLAN-vehiculos-hoy-rotacion.md`): el KPI usa la fecha de
     «Disponibilidad del», la misma de la columna «Hoy». Se lee de una referencia por lo mismo. */
  const fechaEstadoRef = useRef(fechaEstado);
  fechaEstadoRef.current = fechaEstado;

  const cargar = useCallback(async () => {
    try {
      const [flota, personas, ubicaciones] = await Promise.all([
        FlotaService.listarVehiculos(true),
        FlotaService.listarConductores(true),
        FlotaService.listarUbicaciones(true),
      ]);
      setVehiculos(flota);
      setConductores(personas);
      setGarajes(ubicaciones);
      setAviso(null);

      if (conductorDeUrl.current) {
        const pedido = personas.find((persona) => String(persona.id) === conductorDeUrl.current);
        conductorDeUrl.current = null;
        if (pedido) abrir({ tipo: "conductor", registro: pedido });
        setParamsRef.current(
          (actuales) => {
            const siguiente = new URLSearchParams(actuales);
            siguiente.delete("conductor");
            if (pedido) {
              siguiente.set("tab", "conductores");
              siguiente.delete("filtro");
            }
            return siguiente;
          },
          { replace: true },
        );
      }
    } catch (fallo: unknown) {
      setAviso(avisoDeFallo(fallo));
    } finally {
      setCargando(false);
    }

    try {
      setResumen(await FlotaService.resumen(fechaEstadoRef.current));
    } catch {
      setResumen(null);
    }
  }, [abrir]);

  /** Al cambiar «Disponibilidad del», el KPI «En taller» se vuelve a contar con esa fecha. */
  const primeraFecha = useRef(true);
  useEffect(() => {
    if (primeraFecha.current) {
      primeraFecha.current = false;
      return undefined;
    }
    let vigente = true;
    FlotaService.resumen(fechaEstado)
      .then((datos) => {
        if (vigente) setResumen(datos);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [fechaEstado]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  /** La disponibilidad de «Estado el día». Si falla, la columna dice «—» y la flota sigue. */
  useEffect(() => {
    let vigente = true;
    FlotaService.disponibilidad(fechaEstado)
      .then((datos) => {
        if (vigente) setEstadoDia(datos);
      })
      .catch(() => {
        if (vigente) setEstadoDia(null);
      });
    return () => {
      vigente = false;
    };
  }, [fechaEstado, versionTaller]);

  /** La semana del calendario: solo se pide con la vista abierta. */
  const calendarioAbierto = pestana === "vehiculos" && vista === "calendario";
  useEffect(() => {
    if (!calendarioAbierto) return undefined;
    let vigente = true;
    FlotaService.disponibilidad(desdeSemana)
      .then((datos) => {
        if (vigente) setSemana({ datos, error: null });
      })
      .catch((fallo: unknown) => {
        if (vigente) setSemana({ datos: null, error: presentarError(fallo).mensaje });
      });
    return () => {
      vigente = false;
    };
  }, [calendarioAbierto, desdeSemana, versionTaller]);

  /** Tras programar, cambiar el estado o eliminar una parada: disponibilidad, calendario y KPIs. */
  const refrescarTaller = useCallback(() => {
    setVersionTaller((antes) => antes + 1);
    void FlotaService.resumen(fechaEstadoRef.current)
      .then(setResumen)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    // Aparte: si el catálogo de zonales falla, la flota se administra igual.
    void CatalogoCuadroService.listarZonales()
      .then((lista) => setZonales(lista.map((zonal) => ({ id: zonal.id, nombre: zonal.nombre }))))
      .catch(() => setZonales([]));
  }, []);

  /**
   * La URL dice la página de la pestaña abierta (`?page=` desde 1, `?size=`), sin los valores de
   * omisión, y nunca `?fecha=`: el menú de la DAF la añade a sus enlaces y esta pantalla no depende
   * de ninguna jornada (la baja la valida el servidor con el día de hoy en Quito). Se reemplaza la
   * entrada del historial: paginar no es navegar.
   */
  const paginaActual = paginas[pestana];
  const tamanoActual = tamanos[pestana];
  useEffect(() => {
    const page = paginaActual > 0 ? String(paginaActual + 1) : null;
    const size = tamanoActual !== TAMANO_POR_DEFECTO ? String(tamanoActual) : null;
    if (
      params.get("page") === page &&
      params.get("size") === size &&
      !params.has("fecha")
    ) {
      return;
    }
    setParams(
      (actuales) => {
        const siguiente = new URLSearchParams(actuales);
        siguiente.delete("fecha");
        if (page) siguiente.set("page", page);
        else siguiente.delete("page");
        if (size) siguiente.set("size", size);
        else siguiente.delete("size");
        return siguiente;
      },
      { replace: true },
    );
  }, [paginaActual, tamanoActual, params, setParams]);

  // El resaltado se apaga solo.
  useEffect(() => {
    if (!resaltado) return;
    const espera = window.setTimeout(() => setResaltado(null), MS_RESALTADO);
    return () => window.clearTimeout(espera);
  }, [resaltado]);
  const cerrarCajon = useCallback(() => {
    setEdicion(null);
    setErrorCajon(null);
  }, []);

  /*
    PANEL DE TURNOS (2026-12-02, plan `PLAN-flota-acciones-texto-panel-turnos.md`): «Turnos» abre el
    mes del conductor en un panel lateral sin salir de la página. Vive en `?turnos=<id>` (recargar o
    compartir lo vuelve a abrir) y cerrarlo lo quita.
  */
  const idEnTurnos = params.get("turnos");
  const conductorEnTurnos =
    verTurnos && idEnTurnos ? (conductores.find((uno) => String(uno.id) === idEnTurnos) ?? null) : null;
  const cambiarTurnosEnUrl = (id: number | null) =>
    setParams(
      (actuales) => {
        const siguiente = new URLSearchParams(actuales);
        if (id === null) siguiente.delete("turnos");
        else siguiente.set("turnos", String(id));
        return siguiente;
      },
      { replace: true },
    );

  // ─────────────────────────── Navegación ───────────────────────────

  const irA = (
    destino: Pestana,
    filtro: FiltroIndicador | null = null,
    nuevaVista: VistaVehiculos | null = null,
  ) => {
    setParams(
      (actuales) => {
        const siguiente = new URLSearchParams(actuales);
        siguiente.set("tab", destino);
        if (filtro) siguiente.set("filtro", filtro);
        else siguiente.delete("filtro");
        // La vista es de Vehículos: fuera de ella no se arrastra.
        if (destino !== "vehiculos") siguiente.delete("vista");
        else if (nuevaVista === "lista") siguiente.delete("vista");
        else if (nuevaVista === "calendario") siguiente.set("vista", "calendario");
        return siguiente;
      },
      { replace: true },
    );
  };

  const cambiarVista = (nueva: VistaVehiculos) => irA("vehiculos", indicador, nueva);

  /** «En taller»: Vehículos en Lista con su ficha, en la fecha de «Disponibilidad del» (2026-12-03). */
  const irAEnTaller = () => {
    setEstados((antes) => ({ ...antes, vehiculos: "activos" }));
    aPrimeraPagina("vehiculos");
    irA("vehiculos", "en-taller", "lista");
  };

  /** Cambiar lo que se filtra vuelve a la primera página de esa pestaña. */
  const aPrimeraPagina = (destino: Pestana) =>
    setPaginas((antes) => (antes[destino] === 0 ? antes : { ...antes, [destino]: 0 }));

  /** Un indicador abre su pestaña en «Activos», con su filtro, desde la primera página. */
  const irAIndicador = (destino: Pestana, filtro: FiltroIndicador | null) => {
    setEstados((antes) => ({ ...antes, [destino]: "activos" }));
    aPrimeraPagina(destino);
    irA(destino, filtro);
  };

  /** Quitar la ficha del indicador también vuelve a la primera página. */
  const quitarIndicador = () => {
    aPrimeraPagina(pestana);
    irA(pestana);
  };

  /** Cambiar de página lleva, con suavidad, al inicio de la tabla. */
  const cambiarPagina = (pagina: number) => {
    setPaginas((antes) => ({ ...antes, [pestana]: pagina }));
    refTabla.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  const cambiarTamano = (tamano: number) =>
    setTamanos((antes) => ({ ...antes, [pestana]: tamano }));

  // ─────────────────────────── Filas visibles ───────────────────────────

  const filtros = { busqueda: busquedas[pestana], estado: estados[pestana], indicador };

  /** La disponibilidad de «Estado el día» por vehículo, y los que están en el taller ese día. */
  const disponibilidadPorVehiculo = useMemo(
    () =>
      new Map<number, DisponibilidadDeVehiculo>(
        (estadoDia?.vehiculos ?? []).map((fila) => [fila.vehiculoId, fila]),
      ),
    [estadoDia],
  );
  const enTallerEseDia = useMemo(
    () =>
      new Set(
        (estadoDia?.vehiculos ?? [])
          .filter((fila) => fila.disponibilidad === "EN_TALLER")
          .map((fila) => fila.vehiculoId),
      ),
    [estadoDia],
  );

  const vehiculosVisibles = useMemo(
    () =>
      filtrarVehiculos(
        vehiculos,
        { busqueda: busquedas.vehiculos, estado: estados.vehiculos, indicador: pestana === "vehiculos" ? indicador : null },
        conductores,
        enTallerEseDia,
      ),
    [vehiculos, conductores, busquedas.vehiculos, estados.vehiculos, pestana, indicador, enTallerEseDia],
  );

  /** El calendario respeta el buscador: los vehículos ACTIVOS que la búsqueda deja. */
  const filasCalendario = useMemo(() => {
    if (!semana.datos) return null;
    const coinciden = new Set(
      filtrarVehiculos(vehiculos, { busqueda: busquedas.vehiculos, estado: "activos" }, conductores).map(
        (uno) => uno.id,
      ),
    );
    return semana.datos.vehiculos.filter((fila) => coinciden.has(fila.vehiculoId));
  }, [semana.datos, vehiculos, conductores, busquedas.vehiculos]);
  const conductoresVisibles = useMemo(
    () =>
      filtrarConductores(conductores, {
        busqueda: busquedas.conductores,
        estado: estados.conductores,
        indicador: pestana === "conductores" ? indicador : null,
        diasAviso: resumen?.diasAviso,
      }),
    [conductores, busquedas.conductores, estados.conductores, pestana, indicador, resumen?.diasAviso],
  );
  const garajesVisibles = useMemo(
    () =>
      filtrarGarajes(garajes, {
        busqueda: busquedas.garajes,
        estado: estados.garajes,
        indicador: pestana === "garajes" ? indicador : null,
      }),
    [garajes, busquedas.garajes, estados.garajes, pestana, indicador],
  );

  /** Los ids visibles de cada pestaña, en orden: para saber en qué página quedó una fila. */
  const idsVisibles: Record<Pestana, number[]> = useMemo(
    () => ({
      vehiculos: vehiculosVisibles.map((uno) => uno.id),
      conductores: conductoresVisibles.map((uno) => uno.id),
      garajes: garajesVisibles.map((uno) => uno.id),
    }),
    [vehiculosVisibles, conductoresVisibles, garajesVisibles],
  );

  /**
   * PAGINADO EN EL NAVEGADOR (A8): la flota son decenas de filas y ya llegan todas. `paginar` corrige
   * la página si el filtro —o una baja— la deja vacía: dar de baja la última fila de la página 3
   * vuelve a la 2, y el efecto de abajo lo lleva al estado y a la URL.
   */
  const paginaVehiculos = paginar(vehiculosVisibles, paginas.vehiculos, tamanos.vehiculos);
  const paginaConductores = paginar(conductoresVisibles, paginas.conductores, tamanos.conductores);
  const paginaGarajes = paginar(garajesVisibles, paginas.garajes, tamanos.garajes);
  const efectiva: Record<Pestana, number> = {
    vehiculos: paginaVehiculos.pagina,
    conductores: paginaConductores.pagina,
    garajes: paginaGarajes.pagina,
  };
  const paginaEfectiva = efectiva[pestana];

  // Mientras carga no se corrige: con las listas vacías, `?page=3` caería a la primera.
  useEffect(() => {
    if (cargando || paginaEfectiva === paginaActual) return;
    setPaginas((antes) => ({ ...antes, [pestana]: paginaEfectiva }));
  }, [cargando, paginaEfectiva, paginaActual, pestana]);

  /*
   * Tras guardar o reactivar, a la página donde quedó la fila (que además se resalta). Se mira UNA
   * vez, cuando llega la lista recargada; si el filtro la oculta, no se busca más.
   */
  useEffect(() => {
    const pedido = filaPorMostrar.current;
    if (!pedido) return;
    const fuente = { vehiculos, conductores, garajes }[pedido.fila.tipo];
    if (fuente === pedido.origen) return;
    filaPorMostrar.current = null;
    const objetivo = pedido.fila;
    const indice = idsVisibles[objetivo.tipo].indexOf(objetivo.id);
    if (indice < 0) return;
    const destino = Math.floor(indice / tamanos[objetivo.tipo]);
    setPaginas((antes) => (antes[objetivo.tipo] === destino ? antes : { ...antes, [objetivo.tipo]: destino }));
  }, [idsVisibles, tamanos, vehiculos, conductores, garajes]);

  const mensajeVacio = (): string => {
    if (cargando) return "Cargando…";
    if (filtros.busqueda.trim() || filtros.indicador) return "Ningún registro coincide con el filtro.";
    if (filtros.estado === "inactivos") return "No hay registros dados de baja.";
    if (pestana === "vehiculos") {
      return "No hay ningún vehículo registrado. Empiece por aquí: sin vehículos no se puede asignar uno habitual a los conductores.";
    }
    if (pestana === "conductores") {
      return "No hay ningún conductor registrado. Sin conductores, la DAF no puede asignar transporte a ningún operativo.";
    }
    return "No hay garajes registrados. Sin ellos, la DAF no puede declarar dónde queda la flota.";
  };

  // ─────────────────────────── Guardar ───────────────────────────

  /** Resalta la fila y, cuando llegue la lista recargada, abre su página. */
  const mostrarFila = (fila: NonNullable<Resaltado>) => {
    setResaltado(fila);
    filaPorMostrar.current = { fila, origen: { vehiculos, conductores, garajes }[fila.tipo] };
  };

  /** Tras un alta, la fila se ve aunque el filtro estuviera en «De baja». */
  const verActivos = (destino: Pestana) =>
    setEstados((antes) => (antes[destino] === "inactivos" ? { ...antes, [destino]: "activos" } : antes));

  const guardar = async (
    accion: () => Promise<{ id: number; texto: string; tipo: Pestana; alta: boolean }>,
  ) => {
    setProcesando(true);
    setErrorCajon(null);
    try {
      const hecha = await accion();
      if (hecha.alta) verActivos(hecha.tipo);
      toast.exito(hecha.texto);
      mostrarFila({ tipo: hecha.tipo, id: hecha.id });
      setEdicion(null);
      await cargar();
    } catch (fallo: unknown) {
      setErrorCajon(presentarError(fallo).mensaje);
    } finally {
      setProcesando(false);
    }
  };

  const guardarVehiculo = (
    original: Vehiculo | null,
    valores: ValoresVehiculo,
    confirmarSaltoKm = false,
  ) => {
    const cuerpo = cuerpoVehiculo(valores);
    if (
      original !== null &&
      !confirmarSaltoKm &&
      saltoDeKmSinConfirmar(original.kilometraje, cuerpo.kilometraje, saltoConfirmar)
    ) {
      // Un salto mayor que `kmSaltoConfirmar` se confirma antes de guardar (D3).
      void mensaje.confirmar({
        variante: "advertencia",
        titulo: "¿Confirma el kilometraje?",
        mensaje: `El kilometraje de ${normalizarPlaca(original.placa)} sube de ${formatoKilometraje(original.kilometraje ?? 0)} a ${formatoKilometraje(cuerpo.kilometraje ?? 0)}: más de ${formatoKilometraje(saltoConfirmar)} en una edición. Verifique el dato antes de guardarlo.`,
        textoPrincipal: "Guardar igual",
        textoSecundario: "Revisar el dato",
      }).then((confirmado) => {
        if (confirmado) guardarVehiculo(original, valores, true);
      });
      return;
    }
    void guardar(async () => {
      if (original === null) {
        const creado = await FlotaService.crearVehiculo(cuerpo);
        return {
          id: creado.id,
          tipo: "vehiculos",
          alta: true,
          texto: `El vehículo ${normalizarPlaca(creado.placa)} quedó registrado. Asígnelo como habitual a un conductor para que la DAF pueda usarlo.`,
        };
      }
      const guardado = await FlotaService.actualizarVehiculo(
        original.id,
        confirmarSaltoKm ? { ...cuerpo, confirmarSaltoKm: true } : cuerpo,
      );
      return { id: guardado.id, tipo: "vehiculos", alta: false, texto: `El vehículo ${normalizarPlaca(guardado.placa)} quedó guardado.` };
    });
  };

  const guardarConductor = (original: Conductor | null, valores: ValoresConductor, authId?: number) =>
    void guardar(async () => {
      if (original === null) {
        const creado = await FlotaService.crearConductor(cuerpoAltaConductor(valores, authId));
        return {
          id: creado.id,
          tipo: "conductores",
          alta: true,
          texto:
            `${creado.nombreCompleto} quedó registrado como conductor.` +
            (valores.vehiculoHabitualId
              ? " Ya se le puede asignar transporte."
              : " Todavía no tiene vehículo habitual: la DAF no podrá proponerle placa."),
        };
      }
      const guardado = await FlotaService.actualizarConductor(original.id, cambiosDeConductor(valores));
      return {
        id: guardado.id,
        tipo: "conductores",
        alta: false,
        texto: `Los datos de ${guardado.nombreCompleto} quedaron guardados.`,
      };
    });

  const guardarGaraje = (original: UbicacionFlota | null, valores: ValoresGaraje) =>
    void guardar(async () => {
      const cuerpo = cuerpoGaraje(valores);
      if (original === null) {
        const creado = await FlotaService.crearUbicacion(cuerpo);
        return {
          id: creado.id,
          tipo: "garajes",
          alta: true,
          texto: `${creado.nombre} quedó registrado como garaje autorizado.`,
        };
      }
      const guardado = await FlotaService.actualizarUbicacion(original.id, cuerpo);
      return { id: guardado.id, tipo: "garajes", alta: false, texto: `${guardado.nombre} quedó guardado.` };
    });

  // ─────────────────────────── Baja y reactivación ───────────────────────────

  /** El error de una acción (no de la carga): el mensaje estándar, con el texto del servidor. */
  const mostrarFallo = (fallo: unknown, titulo: string) => {
    void mensaje.errorDe(fallo, { titulo });
  };

  /**
   * La baja SE CONFIRMA SIEMPRE (2026-10-20, D7): lo que la impide lo decide el servidor (D2) y su
   * 409 queda en el modal. Del vehículo se pregunta antes `impacto-baja` solo para nombrar a quienes
   * quedarán sin él (D3); si esa consulta falla, se confirma igual, sin los nombres.
   */
  const pedirBaja = async (
    objetivo:
      | { tipo: "vehiculo"; registro: Vehiculo }
      | { tipo: "conductor"; registro: Conductor }
      | { tipo: "garaje"; registro: UbicacionFlota },
  ) => {
    if (objetivo.tipo !== "vehiculo") {
      preguntarBaja(objetivo);
      return;
    }
    setProcesando(true);
    try {
      const impacto = await FlotaService.impactoBaja("vehiculos", objetivo.registro.id).catch(
        () => null,
      );
      preguntarBaja({ tipo: "vehiculo", registro: objetivo.registro, impacto });
    } finally {
      setProcesando(false);
    }
  };

  /** La confirmación de la baja: `mensaje.confirmar` peligro, con el 409 en el mismo modal. */
  const preguntarBaja = (objetivo: PorDarDeBaja) => {
    void mensaje.confirmar({
      variante: "peligro",
      titulo: `¿Dar de baja ${nombreDe(objetivo)}?`,
      mensaje: mensajeBaja(objetivo),
      textoPrincipal: "Dar de baja",
      tituloError: "No se pudo dar de baja",
      onPrincipal: () => confirmarBaja(objetivo),
    });
  };

  /**
   * Si el servidor la rechaza —un 409 `RECURSO_CON_ASIGNACION` con el motivo real (traslados que no
   * terminan, un mantenimiento abierto, vehículos que duermen en el garaje)—, lanza, y el MISMO modal
   * pasa a error con el mensaje tal cual. Hecha: «X dado de baja» con [Deshacer], que reactiva.
   */
  const confirmarBaja = async (baja: PorDarDeBaja) => {
    const nombre = nombreDe(baja);
    const tipo = PESTANA_DE[baja.tipo];
    const id = baja.registro.id;
    let texto: string | undefined;
    if (baja.tipo === "vehiculo") {
      const hecha = await FlotaService.desactivarVehiculo(id);
      const sinVehiculo = (hecha.conductoresSinVehiculo ?? []).map((uno) => uno.nombreCompleto);
      texto =
        sinVehiculo.length > 0 ? `Quedaron sin vehículo habitual: ${sinVehiculo.join(", ")}.` : undefined;
    } else if (baja.tipo === "conductor") {
      await FlotaService.desactivarConductor(id);
    } else {
      await FlotaService.darDeBajaUbicacion(id);
    }
    toast.exito(`${nombre} dado de baja`, {
      texto,
      accion: { texto: "Deshacer", onClick: () => void reactivar(tipo, id, nombre) },
    });
    setResaltado({ tipo, id });
    await cargar();
    refrescarTaller();
  };

  const reactivar = async (tipo: Pestana, id: number, nombre: string) => {
    setProcesando(true);
    try {
      if (tipo === "vehiculos") await FlotaService.reactivarVehiculo(id);
      else if (tipo === "conductores") await FlotaService.reactivarConductor(id);
      else await FlotaService.reactivarUbicacion(id);
      toast.exito(
        tipo === "garajes" ? `${nombre} vuelve a estar vigente.` : `${nombre} quedó reactivado.`,
      );
      mostrarFila({ tipo, id });
      await cargar();
      refrescarTaller();
    } catch (fallo: unknown) {
      mostrarFallo(fallo, "No se pudo reactivar");
    } finally {
      setProcesando(false);
    }
  };

  /** El texto de la confirmación, con quienes quedarán sin vehículo (D3). */
  const mensajeBaja = (objetivo: PorDarDeBaja): string => {
    const base = TEXTO_BAJA[objetivo.tipo];
    if (objetivo.tipo !== "vehiculo" || !objetivo.impacto) return base;
    const quienes = objetivo.impacto.conductoresHabituales.map((uno) => uno.nombreCompleto);
    return quienes.length > 0 ? `${base} Quedarán sin vehículo habitual: ${quienes.join(", ")}.` : base;
  };

  /**
   * ELIMINAR (2026-11-25, plan `PLAN-flota-acciones-eliminar.md`): el modal pide escribir el nombre o
   * la placa. Si el servidor lo rechaza (409 `FLOTA_CON_HISTORIAL`), lanza y el texto queda en el
   * modal. Hecho: aviso, se releen las listas y el resumen (pestañas, chips y tarjetas) y la página
   * se corrige sola si quedó vacía (`paginar`).
   */
  const confirmarEliminacion = async () => {
    if (!eliminacion) return;
    await FlotaService.eliminar(eliminacion.tipo, eliminacion.id);
    toast.exito(`${eliminacion.nombre} eliminado`);
    setEliminacion(null);
    await cargar();
    refrescarTaller();
  };

  const nombreDe = (objetivo: PorDarDeBaja): string =>
    objetivo.tipo === "vehiculo"
      ? normalizarPlaca(objetivo.registro.placa)
      : objetivo.tipo === "conductor"
        ? objetivo.registro.nombreCompleto
        : objetivo.registro.nombre;

  // ─────────────────────────── Indicadores ───────────────────────────

  /** La tarjeta cuyo filtro está puesto. «Vehículos activos» no filtra nada: nunca queda marcada. */
  const kpiActiva = (destino: Pestana, filtro: FiltroIndicador) =>
    pestana === destino && indicador === filtro;

  const deBaja = resumen?.vehiculos.deBaja ?? 0;
  /** «Documentos por vencer» y «Sin fechas» separados (2026-11-24): vehículos y licencias. */
  const porVencerVehiculos = resumen?.vehiculos.documentosPorVencer ?? 0;
  const porVencerLicencias = resumen?.conductores.licenciasPorVencer ?? 0;
  const sinFechasVehiculos = resumen?.vehiculos.sinFechas ?? 0;
  const sinFechasLicencias = resumen?.conductores.licenciasSinFecha ?? 0;
  const cubiertos = resumen?.vehiculos.cubiertos ?? 0;
  const activosVehiculos = resumen?.vehiculos.activos ?? 0;
  /** D4: «Por vencer» abre Vehículos; si solo vencen licencias, Conductores. */
  /** La tarjeta cuyo filtro está puesto, por su título (el chip «Filtro: …» bajo la fila). */
  /** «En taller hoy», o «En taller el 04/12» con otra fecha en «Disponibilidad del» (2026-12-03). */
  const etiquetaTaller =
    fechaEstado === hoyFlota ? "En taller hoy" : `En taller el ${fechaEstado.slice(8, 10)}/${fechaEstado.slice(5, 7)}`;
  const tarjetaActiva = kpiActiva("vehiculos", "en-taller")
    ? etiquetaTaller
    : kpiActiva("vehiculos", "por-vencer") || kpiActiva("conductores", "licencia-por-vencer")
      ? "Documentos por vencer"
      : kpiActiva("vehiculos", "sin-fechas")
        ? "Sin fechas de documentos"
        : kpiActiva("vehiculos", "sin-conductor")
          ? "Sin conductor habitual"
          : null;
  /** Las de navegación: su pestaña abierta en «Activos» y sin filtro de tarjeta. */
  const navegacionActiva = (destino: Pestana) =>
    pestana === destino && estados[destino] === "activos" && indicador === null;
  const conductoresMarcada = navegacionActiva("conductores");
  const vehiculosMarcada = navegacionActiva("vehiculos");
  /** Pulsar la tarjeta activa quita su filtro; si no, va a lo suyo. */
  const alternarTarjeta = (activa: boolean, ir: () => void) => (activa ? quitarIndicador() : ir());

  const irAPorVencer = () =>
    porVencerVehiculos === 0 && porVencerLicencias > 0
      ? irAIndicador("conductores", "licencia-por-vencer")
      : irAIndicador("vehiculos", "por-vencer");

  /** Los números de los chips, sobre lo que ya llegó (activos y vigentes). */
  const vehiculosActivos = vehiculos.filter((uno) => uno.activo);
  const cuentaChip: Record<FiltroIndicador, number> = {
    "sin-conductor": vehiculosActivos.filter(
      (uno) => conductoresHabitualesDe(uno.id, conductores).length === 0,
    ).length,
    "sin-fechas": vehiculosActivos.filter(sinFechasDeDocumentos).length,
    incompletos: conductores.filter((uno) => uno.activo && conductorIncompleto(uno)).length,
    "sin-zonal": garajes.filter((uno) => esGarajeVigente(uno) && uno.zonalId == null).length,
    "por-vencer": porVencerVehiculos,
    "licencia-por-vencer": porVencerLicencias,
    "en-taller": resumen?.vehiculos.enTallerHoy ?? 0,
  };
  const conductoresActivos = conductores.filter((uno) => uno.activo).length;
  const vehiculosCubiertos = vehiculosActivos.filter(
    (uno) => conductoresHabitualesDe(uno.id, conductores).length > 0,
  ).length;
  /** Un chip: lo pone, o lo quita si ya estaba puesto. */
  const alternarChip = (filtro: FiltroIndicador) =>
    indicador === filtro ? quitarIndicador() : irAIndicador(pestana, filtro);

  /** La nota del pie: en Conductores, cuántos vehículos cubren. */
  const notaPestana =
    pestana === "conductores"
      ? `Los conductores viven en su propio maestro: no se les asignan operativos, solo el transporte de ellos. ${conductoresActivos} ${conductoresActivos === 1 ? "conductor cubre" : "conductores cubren"} ${vehiculosCubiertos} de ${vehiculosActivos.length} vehículos; los demás no se proponen automáticamente al planificar.`
      : null;
  const pagina = {
    vehiculos: paginaVehiculos,
    conductores: paginaConductores,
    garajes: paginaGarajes,
  }[pestana];
  const configuracion = PESTANAS.find((una) => una.id === pestana) ?? PESTANAS[0];
  const resaltadoAqui = resaltado?.tipo === pestana ? resaltado.id : null;

  /** La página de la pestaña abierta, para la tabla: la lleva esta pantalla en la URL. */
  const paginacionTabla: PaginacionControlada = {
    pagina: pagina.pagina,
    tamano: tamanoActual,
    onPagina: cambiarPagina,
    onTamano: cambiarTamano,
    opciones: [...TAMANOS],
    etiqueta: "",
  };

  return (
    <section className="app-page-shell">
      <HeaderPage
        kicker="Transporte · DAF"
        titulo="Flota y garajes"
        subtitulo="Lo que la DAF puede asignar al planificar el día: vehículos, conductores y dónde se guarda la flota."
        acciones={
          <Button
            variante="primary"
            icono="agregar"
            deshabilitado={cargando || procesando}
            onClick={() =>
              abrir(
                pestana === "vehiculos"
                  ? { tipo: "vehiculo", registro: null }
                  : pestana === "conductores"
                    ? { tipo: "conductor", registro: null }
                    : { tipo: "garaje", registro: null },
              )
            }
          >
            {configuracion.nuevo.replace("+ ", "")}
          </Button>
        }
      />

      <div
        role="group"
        aria-label="Indicadores de la flota"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6"
      >
        <KpiCard
          icono="personal"
          tono="primary"
          etiqueta="Conductores activos"
          valor={resumen?.conductores.activos ?? null}
          detalle={
            resumen ? `cubren ${cubiertos} de ${activosVehiculos} vehículos` : "Sin datos del resumen"
          }
          accion="Ver conductores"
          activa={conductoresMarcada}
          extra={
            resumen && activosVehiculos > 0 ? (
              <progress
                className="progress progress-primary ds-kpi-barra"
                value={cubiertos}
                max={activosVehiculos}
              />
            ) : null
          }
          onClick={() => {
            if (!conductoresMarcada) irAIndicador("conductores", null);
          }}
        />
        <KpiCard
          icono="flota"
          tono="success"
          etiqueta="Vehículos activos"
          valor={resumen?.vehiculos.activos ?? null}
          detalle={resumen ? `${deBaja} ${deBaja === 1 ? "dado de baja" : "dados de baja"}` : "Sin datos del resumen"}
          accion="Ver vehículos"
          activa={vehiculosMarcada}
          onClick={() => {
            if (!vehiculosMarcada) irAIndicador("vehiculos", null);
          }}
        />
        <KpiCard
          icono="mantenimiento"
          tono="warning"
          etiqueta={etiquetaTaller}
          valor={resumen?.vehiculos.enTallerHoy ?? null}
          detalle="No se ofrecen en Planificar el día"
          atencion={(resumen?.vehiculos.enTallerHoy ?? 0) > 0}
          activa={kpiActiva("vehiculos", "en-taller")}
          accion="Ver en taller"
          onClick={() => alternarTarjeta(kpiActiva("vehiculos", "en-taller"), irAEnTaller)}
        />
        <KpiCard
          icono="alerta"
          tono="error"
          etiqueta="Documentos por vencer"
          valor={resumen ? porVencerVehiculos + porVencerLicencias : null}
          detalle={`Matrícula, SOAT o licencia en ≤ ${resumen?.diasAviso ?? 30} días`}
          atencion={porVencerVehiculos + porVencerLicencias > 0}
          activa={
            kpiActiva("vehiculos", "por-vencer") || kpiActiva("conductores", "licencia-por-vencer")
          }
          accion="Ver por vencer"
          onClick={() =>
            alternarTarjeta(
              kpiActiva("vehiculos", "por-vencer") || kpiActiva("conductores", "licencia-por-vencer"),
              irAPorVencer,
            )
          }
        />
        <KpiCard
          icono="ausencias"
          tono="info"
          etiqueta="Sin fechas de documentos"
          valor={resumen ? sinFechasVehiculos + sinFechasLicencias : null}
          detalle={`${sinFechasVehiculos} ${sinFechasVehiculos === 1 ? "vehículo" : "vehículos"} · ${sinFechasLicencias} ${sinFechasLicencias === 1 ? "licencia" : "licencias"}`}
          atencion={sinFechasVehiculos + sinFechasLicencias > 0}
          activa={kpiActiva("vehiculos", "sin-fechas")}
          accion="Completar fechas"
          onClick={() =>
            alternarTarjeta(kpiActiva("vehiculos", "sin-fechas"), () =>
              irAIndicador("vehiculos", "sin-fechas"),
            )
          }
        />
        {/* Informativo (2026-12-02): el habitual solo sugiere; el conductor se elige por día. */}
        <KpiCard
          icono="personaAsignada"
          tono="info"
          etiqueta="Sin conductor habitual"
          valor={resumen?.vehiculos.sinConductorHabitual ?? null}
          detalle="El conductor se elige por día al planificar"
          activa={kpiActiva("vehiculos", "sin-conductor")}
          accion="Ver sin habitual"
          onClick={() =>
            alternarTarjeta(kpiActiva("vehiculos", "sin-conductor"), () =>
              irAIndicador("vehiculos", "sin-conductor"),
            )
          }
        />
      </div>
      {tarjetaActiva && (
        <div>
          <span
            data-chip-tarjeta
            className="inline-flex h-8 items-center gap-2 rounded-badge border border-info-borde bg-info-fondo pl-3 pr-1.5 text-13 font-semibold text-info-texto"
          >
            Filtro: {tarjetaActiva}
            <button
              type="button"
              onClick={quitarIndicador}
              aria-label={`Quitar el filtro «${tarjetaActiva}»`}
              className="flex h-5 w-5 items-center justify-center rounded-badge bg-base-100 text-info-texto hover:bg-base-200"
            >
              ✕
            </button>
          </span>
        </div>
      )}

      {aviso && (
        <Alert
          variante={aviso.variante}
          titulo="No se pudo cargar la flota"
          accion={{ texto: "Reintentar", onClick: () => void cargar() }}
        >
          {aviso.texto}
        </Alert>
      )}

      {pestana === "vehiculos" &&
        vista === "lista" &&
        !indicador &&
        estados.vehiculos !== "inactivos" &&
        cuentaChip["sin-fechas"] > 0 && (
          <Alert variante="info">
            <strong>
              {cuentaChip["sin-fechas"]} {cuentaChip["sin-fechas"] === 1 ? "vehículo" : "vehículos"} sin fechas
            </strong>{" "}
            de matrícula y SOAT. Use el filtro naranja para verlos.
          </Alert>
        )}

      <DataPanel
        etiqueta="Flota"
        cabecera={
          <Tabs
            etiqueta="Maestro"
            sobreBarra
            pestanas={PESTANAS.map((una) => ({
              id: una.id,
              titulo: una.titulo,
              cuenta: { conductores: conductoresActivos, vehiculos: vehiculosActivos.length, garajes: garajes.filter(esGarajeVigente).length }[una.id],
              etiquetaCuenta: una.id === "garajes" ? "vigentes" : "activos",
            }))}
            activa={pestana}
            onElegir={(id) => {
              // Cambiar de pestaña vuelve a su primera página (D4, 2026-11-25).
              aPrimeraPagina(id);
              irA(id);
            }}
          />
        }
        buscador={{
          valor: busquedas[pestana],
          placeholder: configuracion.marcador,
          etiqueta: configuracion.marcador.replace("…", ""),
          onCambio: (valor) => {
            setBusquedas((antes) => ({ ...antes, [pestana]: valor }));
            aPrimeraPagina(pestana);
          },
        }}
        filtros={
          <>
            {/* Estado y chips en UNA fila; «Limpiar filtros» vuelve a Activos, sin búsqueda ni ficha (2026-11-27). */}
            <FilterBar
              hayFiltros={estados[pestana] !== "activos" || busquedas[pestana] !== "" || indicador !== null}
              onLimpiar={() => {
                setEstados((antes) => ({ ...antes, [pestana]: "activos" }));
                setBusquedas((antes) => ({ ...antes, [pestana]: "" }));
                quitarIndicador();
              }}
            >
            <SegmentedControl
              id={`estado-${pestana}`}
              etiqueta="Estado"
              etiquetaOculta
              opciones={opcionesEstado(pestana)}
              valor={estados[pestana]}
              onCambiar={(valor) => {
                setEstados((antes) => ({ ...antes, [pestana]: valor as FiltroEstado }));
                aPrimeraPagina(pestana);
              }}
            />
            <div role="group" aria-label="Filtros de atención" className="flex flex-wrap items-center gap-2">
              {CHIPS_DE[pestana].map((filtro) => (
                <ChipFiltroFlota
                  key={filtro}
                  texto={NOMBRE_INDICADOR[filtro]}
                  cuenta={cuentaChip[filtro]}
                  activo={indicador === filtro}
                  onClick={() => alternarChip(filtro)}
                />
              ))}
            </div>
            </FilterBar>
            {pestana === "vehiculos" && (
              <>
                <label
                  className="flex items-center gap-2 whitespace-nowrap text-13 text-app-label"
                  htmlFor="fecha-estado"
                >
                  Disponibilidad del
                  <Input
                    id="fecha-estado"
                    type="date"
                    compacto
                    className="w-auto"
                    value={fechaEstado}
                    onChange={(evento) => {
                      if (!evento.target.value) return;
                      setFechaEstado(evento.target.value);
                      setDesdeSemana(evento.target.value);
                      aPrimeraPagina("vehiculos");
                    }}
                  />
                </label>
                <SegmentedControl
                  id="vista-vehiculos"
                  etiqueta="Vista"
                  etiquetaOculta
                  opciones={VISTAS}
                  valor={vista}
                  onCambiar={(valor) => cambiarVista(valor as VistaVehiculos)}
                />
              </>
            )}
          </>
        }
        nota={notaPestana ?? configuracion.ayuda}
        cuerpo={{
          id: `panel-${pestana}`,
          role: "tabpanel",
          "aria-labelledby": `pestana-${pestana}`,
        }}
      >
        <div ref={refTabla} className="scroll-mt-4">
          {pestana === "vehiculos" && vista === "calendario" && (
            <CalendarioTaller
              desde={desdeSemana}
              fechaElegida={fechaEstado}
              filas={filasCalendario}
              error={semana.error}
              onCambiarDesde={setDesdeSemana}
              onHoy={() => setDesdeSemana(hoyFlota)}
            />
          )}
          {pestana === "vehiculos" && vista === "lista" && (
            <TablaVehiculos
              vehiculos={vehiculosVisibles}
              conductores={conductores}
              procesando={procesando}
              cargando={cargando}
              resaltado={resaltadoAqui}
              mensajeVacio={mensajeVacio()}
              paginacion={paginacionTabla}
              disponibilidad={disponibilidadPorVehiculo}
              puedeProgramar={puedeProgramar}
              onProgramar={(registro) => {
                setEdicion(null);
                setEnMantenimiento(registro);
              }}
              onEditar={(registro) => abrir({ tipo: "vehiculo", registro })}
              onDarDeBaja={(registro) => void pedirBaja({ tipo: "vehiculo", registro })}
              onEliminar={(registro) =>
                setEliminacion({ tipo: "vehiculo", id: registro.id, nombre: normalizarPlaca(registro.placa) })
              }
              onReactivar={(registro) => void reactivar("vehiculos", registro.id, normalizarPlaca(registro.placa))}
            />
          )}
          {pestana === "conductores" && (
            <TablaConductores
              turnosBase={turnosBase}
              conductores={conductoresVisibles}
              vehiculos={vehiculos}
              procesando={procesando}
              cargando={cargando}
              resaltado={resaltadoAqui}
              mensajeVacio={mensajeVacio()}
              paginacion={paginacionTabla}
              onEditar={(registro) => abrir({ tipo: "conductor", registro })}
              onDarDeBaja={(registro) => void pedirBaja({ tipo: "conductor", registro })}
              onEliminar={(registro) =>
                setEliminacion({ tipo: "conductor", id: registro.id, nombre: registro.nombreCompleto })
              }
              onReactivar={(registro) =>
                void reactivar("conductores", registro.id, registro.nombreCompleto)
              }
              ausencias={puedeAusencias ? ausenciasPorConductor : undefined}
              onTurnos={
                verTurnos
                  ? (registro) => {
                      cerrarCajon();
                      cambiarTurnosEnUrl(registro.id);
                    }
                  : undefined
              }
            />
          )}
          {pestana === "garajes" && (
            <TablaGarajes
              garajes={garajesVisibles}
              hoy={hoyEnGuayaquil()}
              procesando={procesando}
              cargando={cargando}
              resaltado={resaltadoAqui}
              mensajeVacio={mensajeVacio()}
              paginacion={paginacionTabla}
              onEditar={(registro) => abrir({ tipo: "garaje", registro })}
              onAsignarZonal={(registro) => abrir({ tipo: "garaje", registro, enfocarZonal: true })}
              onDarDeBaja={(registro) => void pedirBaja({ tipo: "garaje", registro })}
              onEliminar={(registro) =>
                setEliminacion({ tipo: "garaje", id: registro.id, nombre: registro.nombre })
              }
              onReactivar={(registro) => void reactivar("garajes", registro.id, registro.nombre)}
            />
          )}
        </div>
      </DataPanel>

      {edicion?.tipo === "vehiculo" && (
        <DrawerVehiculo
          key={apertura}
          vehiculo={edicion.registro}
          vehiculos={vehiculos}
          diasAviso={resumen?.diasAviso ?? null}
          kmMaximo={resumen?.kmMaximo ?? KM_MAXIMO_POR_DEFECTO}
          kmSaltoConfirmar={saltoConfirmar}
          guardando={procesando}
          errorServidor={errorCajon}
          onGuardar={(valores) => guardarVehiculo(edicion.registro, valores)}
          onCerrar={cerrarCajon}
        />
      )}
      {edicion?.tipo === "conductor" && (
        <DrawerConductor
          key={apertura}
          conductor={edicion.registro}
          conductores={conductores}
          vehiculos={vehiculos}
          guardando={procesando}
          errorServidor={errorCajon}
          onGuardar={(valores, authId) => guardarConductor(edicion.registro, valores, authId)}
          onCerrar={cerrarCajon}
          directorio={
            edicion.registro === null && leeDirectorio
              ? { ...directorio, onActualizar: () => void cargarDirectorio() }
              : undefined
          }
        />
      )}
      {conductorEnTurnos && (
        <PanelTurnosConductor
          key={conductorEnTurnos.id}
          conductor={conductorEnTurnos}
          turnoBase={turnosBase.get(conductorEnTurnos.id) ?? null}
          hoy={hoyFlota}
          onCerrar={() => cambiarTurnosEnUrl(null)}
          onEditarEnTurnos={() =>
            navegar(`/home/administracion/turnos-conductores?conductor=${conductorEnTurnos.id}`)
          }
        />
      )}
      {enMantenimiento && (
        <DrawerMantenimiento
          key={enMantenimiento.id}
          vehiculo={enMantenimiento}
          desdeInicial={fechaEstado}
          zonales={zonales}
          onCambio={refrescarTaller}
          onCerrar={() => setEnMantenimiento(null)}
        />
      )}
      {edicion?.tipo === "garaje" && (
        <DrawerGaraje
          key={apertura}
          garaje={edicion.registro}
          enfocarZonal={edicion.enfocarZonal}
          garajes={garajes}
          zonales={zonales}
          guardando={procesando}
          errorServidor={errorCajon}
          onGuardar={(valores) => guardarGaraje(edicion.registro, valores)}
          onCerrar={cerrarCajon}
        />
      )}

      <ModalEliminarFlota
        key={eliminacion ? `${eliminacion.tipo}-${eliminacion.id}` : "cerrado"}
        objetivo={eliminacion}
        onEliminar={confirmarEliminacion}
        onCerrar={() => setEliminacion(null)}
      />
    </section>
  );
};

export default AdminFlotaPage;

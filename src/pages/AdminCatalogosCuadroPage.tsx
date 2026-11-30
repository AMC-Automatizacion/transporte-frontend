/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: AdminCatalogosCuadroPage.tsx
 * Responsabilidad: Pantalla P-08. Administrar áreas, zonales, puntos, tipos e instituciones de
 *                  cada formulario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES LA PANTALLA QUE DESBLOQUEA PV-01: aquí se carga la matriz zonal ↔ punto, formulario por
 * formulario, que la cascada del registro necesita.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REDISEÑO DEL 2026-10-12.
 *
 *   · CABECERA con el selector del formulario que se configura (`SelectorFormularioCabecera`, con
 *     su color). Si las áreas tienen cambios sin guardar, se pregunta antes de cambiar.
 *   · ÁREAS en una barra plegable (`PanelAreasFormulario`).
 *   · TRES PESTAÑAS (tablist de daisyUI `tabs tabs-border`), cada una con el número de activos y la
 *     misma barra: buscar, Todos | Activos | Inactivos, contador y alta (`BarraCatalogo`).
 *   · ZONALES EN ACORDEÓN (`AcordeonZonales`). Las abiertas las guarda ESTA página: «Expandir /
 *     Contraer todo», la búsqueda que abre las que coinciden y que se recuerden al cambiar de
 *     pestaña o de formulario. Por omisión, abierta solo la primera.
 *   · CREAR Y EDITAR EN UN CAJÓN (`DrawerValorCatalogo`); `MensajeModal` solo confirma.
 *   · «ELIMINAR» llega apagado con su motivo desde el servidor (`puedeEliminar`), y el banner que
 *     decía «los valores no se eliminan» —falso desde el 2026-09-24— pasa a una nota al pie.
 *   · Avisos breves (`toast`, `utils/mensaje.ts`) y resaltado de lo recién guardado durante `MS_RESALTADO`.
 *
 * AJUSTES DEL 2026-10-13: el interruptor «Solo zonales con puntos en este formulario» (encendido
 * por omisión) con un único resumen «N zonales sin puntos en este formulario · Ver / Ocultarlas»;
 * el contador dice «N zonales con puntos · X de Y puntos activos» mientras filtra.
 *
 * CADA FORMULARIO TIENE SU CONFIGURACIÓN PROPIA (2026-10-13). Al elegir un formulario se cargan
 * SOLO sus áreas, zonales, puntos, tipos e instituciones; nada se comparte, copia ni vincula entre
 * formularios, y un cambio en uno nunca toca a otro. Al cambiar de formulario se limpia la búsqueda
 * y se cierran los acordeones. Todo se lee y se escribe por `/administracion/catalogos/:codigo/…`:
 * `GET :codigo` (con los desactivados y sus usos), `GET :codigo/zonales` y
 * `GET :codigo/zonas-disponibles` (las zonas de la ciudad que una zonal nueva puede tomar).
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * «ZONAS DE LA CIUDAD», PRIMERA PESTAÑA (2026-11-05). El maestro de las zonales vive aquí y no en
 * una pantalla aparte: `PanelZonasCiudad` + `useZonasCiudad` + `DrawerZonaCiudad`. No es de ningún
 * formulario, así que con ella activa el selector y las áreas quedan apagados con la nota «Común a
 * todos los formularios», y el formulario elegido se conserva para las otras pestañas. Se entra por
 * ella si la dirección no pide otra (`?tab=`) ni un formulario (`?formulario=` abre sus puntos);
 * cambiar de pestaña escribe `?tab=` sin recargar. «Activa en los formularios 1, 7…» lleva a los
 * puntos de ese formulario, y «Agregar zonales» crea una zona encima del cajón y la deja marcada.
 * `/administracion/zonas-ciudad` redirige a `?tab=zonas`.
 *
 * PLANTILLA VISUAL (2026-10-24): `EncabezadoPagina` con el selector del formulario BAJO el título
 * (`debajo`) y sus áreas de personal en la misma línea; `PanelTabla` con las pestañas EN la
 * cabecera azul (`Pestanas sobreBarra`, sin el número de activos), las altas de la pestaña a su
 * derecha («+ Nuevo punto de encuentro» pasa de `acento` a `secundario`), la barra blanca de
 * filtros (`BarraCatalogo`) y la nota de eliminar al pie. Se retiraron los contadores («N zonales con puntos · X de Y puntos activos», «X de Y»).
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/HeaderPage` (el selector y las áreas en `debajo`),
 * `ui/DataPanel` con las pestañas (`ui/Tabs`) en la cabecera, el buscador de la pestaña en su
 * `buscador` y las altas en sus `acciones` (una sola primaria; el resto en contorno). La barra
 * blanca de filtros lleva el estado (`ui/SegmentedControl`), el interruptor de zonales (`ui/Toggle`)
 * y «Expandir / Contraer todo». Los avisos son `ui/Alert` con su acción, la carga `ui/Skeleton` y
 * las confirmaciones `ui/ConfirmDialog`. `BarraCatalogo` se retiró (era esa barra).
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import DrawerZonaCiudad from "../components/administracion/DrawerZonaCiudad.tsx";
import PanelZonasCiudad from "../components/administracion/PanelZonasCiudad.tsx";
import AcordeonZonales, {
  type Resaltado,
} from "../components/catalogos/AcordeonZonales.tsx";
import DrawerAgregarZonales from "../components/catalogos/DrawerAgregarZonales.tsx";
import DrawerValorCatalogo, {
  type EdicionCatalogo,
  type TipoCatalogo,
  type ValoresCatalogo,
} from "../components/catalogos/DrawerValorCatalogo.tsx";
import PanelAreasFormulario from "../components/catalogos/PanelAreasFormulario.tsx";
import SelectorFormularioCabecera from "../components/catalogos/SelectorFormularioCabecera.tsx";
import TablaValoresCatalogo from "../components/catalogos/TablaValoresCatalogo.tsx";
import Alert from "../components/ui/Alert.tsx";
import Button from "../components/ui/Button.tsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.tsx";
import DataPanel from "../components/ui/DataPanel.tsx";
import FilterBar from "../components/ui/FilterBar.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import SegmentedControl from "../components/ui/SegmentedControl.tsx";
import Skeleton from "../components/ui/Skeleton.tsx";
import Tabs from "../components/ui/Tabs.tsx";
import Toggle from "../components/ui/Toggle.tsx";
import { useCatalogosFormulario } from "../hooks/useCatalogosFormulario.ts";
import { useFormulariosPermitidos } from "../hooks/useFormulariosPermitidos.ts";
import { useZonasCiudad } from "../hooks/useZonasCiudad.ts";
import type {
  AreaPersonal,
  Institucion,
  PuntoEncuentro,
  TipoControl,
  Zonal,
  ZonalAdmin,
} from "../interfaces/Formulario.ts";
import { CatalogoCuadroService } from "../services/catalogoCuadro.service.ts";
import type { GuardarZonaCiudad } from "../interfaces/ZonaCiudad.ts";
import {
  clave,
  direccionCatalogos,
  estaActivo,
  formularioPedido,
  leerPedidoCatalogos,
  pestanaInicial,
  pasaEstado,
  OPCIONES_ESTADO,
  textoSinPuntos,
  tienePuntos,
  zonalesQueCoinciden,
  type FiltroEstado,
  type PestanaCatalogo,
} from "../utils/catalogos.util.ts";
import { avisoDeFallo, presentarError, varianteDeAviso, type AvisoTexto } from "../utils/errorApi.util.ts";
import { MS_RESALTADO } from "../utils/listadoOperativos.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";

type Pestana = PestanaCatalogo;
/** Las pestañas que son de un formulario: tienen buscador, filtro de estado y formulario elegido. */
type PestanaFormulario = Exclude<Pestana, "zonas">;

const PESTANAS: { id: Pestana; titulo: string }[] = [
  { id: "zonas", titulo: "Zonas de la ciudad" },
  { id: "puntos", titulo: "Puntos de encuentro y zonales" },
  { id: "tipos", titulo: "Tipos de control" },
  { id: "instituciones", titulo: "Instituciones participantes" },
];

const MARCADORES: Record<PestanaFormulario, string> = {
  puntos: "Buscar zonal o punto…",
  tipos: "Buscar tipo de control…",
  instituciones: "Buscar sigla o denominación…",
};

/** Un valor por confirmar (desactivar o eliminar). */
type Pendiente = {
  tipo: TipoCatalogo;
  id: number;
  nombre: string;
  /** Solo la zonal: cuántos puntos activos de este formulario arrastra su baja. */
  puntosActivos?: number;
};

const NOTA_ZONAS =
  "Una zona nueva no aparece sola en los formularios: agréguela a cada uno con «Agregar zonales». Para desactivarla, primero desactive su zonal en los formularios que la usan. Solo se elimina una zona que nunca se usó.";

const NOTA_ELIMINAR =
  "Solo se puede eliminar un valor que nunca se usó en un cuadro. Los que ya se usaron se desactivan: dejan de ofrecerse, pero los cuadros anteriores se siguen leyendo.";

const AdminCatalogosCuadroPage = () => {
  const {
    formularios,
    cargando: cargandoFormularios,
    recargar: recargarFormularios,
  } = useFormulariosPermitidos();
  const [codigo, setCodigo] = useState("");
  const [codigoPendiente, setCodigoPendiente] = useState<string | null>(null);
  const [areasSucias, setAreasSucias] = useState(false);

  const catalogos = useCatalogosFormulario(codigo || null, true);
  const recargar = catalogos.recargar;

  const [zonales, setZonales] = useState<ZonalAdmin[]>([]);
  /** Zonas activas del maestro que este formulario aún no tiene: las que ofrece «Agregar zonales». */
  const [zonasLibres, setZonasLibres] = useState<Zonal[]>([]);
  /** El cajón «Agregar zonales» abierto (2026-11-05). */
  const [agregandoZonales, setAgregandoZonales] = useState(false);
  const [pestana, setPestana] = useState<Pestana>(() =>
    pestanaInicial(leerPedidoCatalogos(window.location.search)),
  );
  const esZonas = pestana === "zonas";
  const zonasCiudad = useZonasCiudad(esZonas);
  /** La zona se está creando desde «Agregar zonales»: al guardarla, queda marcada allí. */
  const [zonaDesdeAgregar, setZonaDesdeAgregar] = useState(false);
  const [zonaNuevaId, setZonaNuevaId] = useState<number | null>(null);
  const [busquedas, setBusquedas] = useState<Record<PestanaFormulario, string>>({
    puntos: "",
    tipos: "",
    instituciones: "",
  });
  const [filtros, setFiltros] = useState<Record<PestanaFormulario, FiltroEstado>>({
    puntos: "activos",
    tipos: "activos",
    instituciones: "activos",
  });
  /**
   * «Solo zonales con puntos en este formulario», encendido por omisión: la mayoría de las zonales
   * no tienen puntos en cada formulario y listarlas todas escondía las que sí. Es estado de la
   * página, así que se conserva al cambiar de pestaña o de formulario.
   */
  const [soloConPuntos, setSoloConPuntos] = useState(true);
  /**
   * Zonales abiertas. `null` hasta la primera carga: entonces se abre solo la primera. Al cambiar
   * de formulario se cierran todas (son otras zonales).
   */
  const [abiertas, setAbiertas] = useState<Set<number> | null>(null);

  const [edicion, setEdicion] = useState<EdicionCatalogo | null>(null);
  const [zonalInicial, setZonalInicial] = useState<number | null>(null);
  const [errorDrawer, setErrorDrawer] = useState<string | null>(null);
  const [baja, setBaja] = useState<Pendiente | null>(null);
  const [eliminacion, setEliminacion] = useState<Pendiente | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [aviso, setAviso] = useState<AvisoTexto | null>(null);
  const [resaltado, setResaltado] = useState<{ tipo: TipoCatalogo; id: number } | null>(
    null,
  );

  /**
   * `?formulario=…&areas=abierto` (2026-10-13): se lee UNA vez al entrar, desde «Formularios del
   * cuadro». Se lee de `window.location` y no con el enrutador: la pantalla también se monta sola.
   */
  const [pedido] = useState(() => leerPedidoCatalogos(window.location.search));

  /** El pedido por la dirección o, si no, el primero: entrar a una pantalla vacía no informa. */
  useEffect(() => {
    if (!codigo && formularios.length > 0) {
      setCodigo(formularioPedido(pedido.formulario, formularios) ?? formularios[0].codigo);
    }
  }, [formularios, codigo, pedido]);

  const formulario = useMemo(
    () => formularios.find((candidato) => candidato.codigo === codigo),
    [formularios, codigo],
  );
  /**
   * El formulario cuyas zonales se están mostrando. Una respuesta que llega tarde, de un formulario
   * que ya se dejó, no pinta sus zonales sobre las del nuevo.
   */
  const codigoVigente = useRef(codigo);
  useEffect(() => {
    codigoVigente.current = codigo;
  }, [codigo]);

  const cargarZonales = useCallback(async () => {
    if (!codigo) return;
    try {
      const [lista, libres] = await Promise.all([
        CatalogoCuadroService.listarZonalesAdmin(codigo),
        CatalogoCuadroService.zonasDisponibles(codigo),
      ]);
      if (codigoVigente.current !== codigo) return;
      setZonales(lista);
      setZonasLibres(libres);
      // Primera carga: abierta solo la primera zonal.
      setAbiertas((antes) => antes ?? new Set(lista.length > 0 ? [lista[0].id] : []));
    } catch (fallo: unknown) {
      if (codigoVigente.current !== codigo) return;
      setAviso(avisoDeFallo(fallo));
    }
  }, [codigo]);

  useEffect(() => {
    void cargarZonales();
  }, [cargarZonales]);

  // El resaltado se apaga solo.
  useEffect(() => {
    if (!resaltado) return;
    const espera = window.setTimeout(() => setResaltado(null), MS_RESALTADO);
    return () => window.clearTimeout(espera);
  }, [resaltado]);

  const puntos = useMemo(() => catalogos.catalogos?.puntos ?? [], [catalogos.catalogos]);
  const tiposControl = useMemo(
    () => catalogos.catalogos?.tiposControl ?? [],
    [catalogos.catalogos],
  );
  const instituciones = useMemo(
    () => catalogos.catalogos?.instituciones ?? [],
    [catalogos.catalogos],
  );

  const existentes = useMemo(
    () => ({ zonales, puntos, tiposControl, instituciones }),
    [zonales, puntos, tiposControl, instituciones],
  );

  /**
   * La pestaña y el formulario en la dirección (`?tab=&formulario=`), sin recargar ni pasar por el
   * enrutador: la página también se monta sin él. El formulario va aunque la pestaña sea Zonas.
   */
  const escribirDireccion = (nueva: Pestana, formularioActual: string) => {
    window.history.replaceState(
      window.history.state,
      "",
      direccionCatalogos(window.location.search, {
        pestana: nueva,
        formulario: formularioActual || undefined,
      }),
    );
  };

  // ─── Formulario: cambiar, con confirmación si hay áreas sin guardar ───
  /**
   * Otro formulario es otra configuración: lo cargado del anterior se descarta, la búsqueda se
   * limpia y los acordeones se cierran. Las zonales del nuevo llegan con `cargarZonales`.
   */
  const cambiarFormulario = (nuevo: string) => {
    if (nuevo === codigo) return;
    setCodigo(nuevo);
    escribirDireccion(pestana, nuevo);
    setZonales([]);
    setZonasLibres([]);
    setBusquedas({ puntos: "", tipos: "", instituciones: "" });
    setAbiertas(new Set());
    setAviso(null);
  };

  const pedirFormulario = (nuevo: string) => {
    if (nuevo === codigo) return;
    if (areasSucias) setCodigoPendiente(nuevo);
    else cambiarFormulario(nuevo);
  };

  /** Cambia de pestaña y lo deja en la dirección (`?tab=`), sin recargar ni pasar por el enrutador. */
  const elegirPestana = (nueva: Pestana) => {
    setPestana(nueva);
    escribirDireccion(nueva, codigo);
  };

  // ─── Acordeón ───
  const zonalesConPuntos = useMemo(
    () => zonales.filter((zonal) => tienePuntos(zonal.id, puntos)),
    [zonales, puntos],
  );
  const zonalesListadas = soloConPuntos ? zonalesConPuntos : zonales;
  const cuantasSinPuntos = zonales.length - zonalesConPuntos.length;

  const abiertasEfectivas = useMemo(() => {
    const base = new Set(abiertas ?? []);
    if (busquedas.puntos.trim()) {
      for (const id of zonalesQueCoinciden(zonales, puntos, busquedas.puntos)) base.add(id);
    }
    return base;
  }, [abiertas, busquedas.puntos, zonales, puntos]);

  // Se parte de lo que SE VE (incluidas las que abrió la búsqueda), para que cerrar funcione.
  const alternarZonal = (id: number) => {
    const siguiente = new Set(abiertasEfectivas);
    if (siguiente.has(id)) siguiente.delete(id);
    else siguiente.add(id);
    setAbiertas(siguiente);
  };

  const abrirZonal = (id: number) =>
    setAbiertas((antes) => new Set([...(antes ?? []), id]));

  // ─── Alta y edición ───
  const abrir = (nueva: EdicionCatalogo, zonal: number | null = null) => {
    setZonalInicial(zonal);
    setErrorDrawer(null);
    setEdicion(nueva);
  };

  const cerrarDrawer = useCallback(() => {
    setEdicion(null);
    setAgregandoZonales(false);
    setZonaNuevaId(null);
    setErrorDrawer(null);
  }, []);

  const abrirAgregarZonales = () => {
    setErrorDrawer(null);
    setZonaNuevaId(null);
    setAgregandoZonales(true);
  };

  /** «+ Crear zona nueva» en «Agregar zonales»: el cajón de la zona, encima. */
  const crearZonaDesdeAgregar = () => {
    setZonaDesdeAgregar(true);
    zonasCiudad.abrir(null);
  };

  const cerrarZona = () => {
    setZonaDesdeAgregar(false);
    zonasCiudad.cerrar();
  };

  /** Guarda la zona; si se creó desde «Agregar zonales», recarga las disponibles y la marca allí. */
  const guardarZona = async (datos: GuardarZonaCiudad) => {
    const guardada = await zonasCiudad.guardar(datos);
    if (guardada && zonaDesdeAgregar) {
      setZonaDesdeAgregar(false);
      setZonaNuevaId(guardada.id);
      await cargarZonales();
    }
  };

  /** Agrega las zonas marcadas, todas en una sola vez; el 409 o el 400 se muestran en el cajón. */
  const agregarZonales = useCallback(
    async (zonaIds: number[]) => {
      if (!formulario) return;
      setProcesando(true);
      setErrorDrawer(null);
      try {
        const agregadas = await CatalogoCuadroService.agregarZonales(formulario.codigo, zonaIds);
        setAbiertas((antes) => new Set([...(antes ?? []), ...agregadas.map((zonal) => zonal.id)]));
        if (agregadas.length > 0) setResaltado({ tipo: "zonal", id: agregadas[0].id });
        // Nacen sin puntos: con el interruptor encendido no se verían las que se acaban de agregar.
        setSoloConPuntos(false);
        setAgregandoZonales(false);
        toast.exito(
          agregadas.length === 1
            ? `Zonal «${agregadas[0].nombre}» agregada.`
            : `${agregadas.length} zonales agregadas.`,
        );
        await cargarZonales();
      } catch (fallo: unknown) {
        setErrorDrawer(presentarError(fallo).mensaje);
      } finally {
        setProcesando(false);
      }
    },
    [formulario, cargarZonales],
  );

  const guardar = useCallback(
    async (valores: ValoresCatalogo, agregarOtro: boolean): Promise<boolean> => {
      if (!edicion || !formulario) return false;
      const codigoForm = formulario.codigo;
      setProcesando(true);
      setErrorDrawer(null);
      try {
        let mensaje = "";

        {
          if (edicion.tipo === "punto") {
            const zonalId = valores.zonalId ?? 0;
            let idPunto: number;
            if (edicion.fila) {
              idPunto = edicion.fila.id;
              await CatalogoCuadroService.actualizarPunto(codigoForm, idPunto, {
                nombre: valores.nombre,
                zonalId,
              });
              mensaje = "Punto de encuentro actualizado.";
            } else {
              const creado = await CatalogoCuadroService.crearPunto(codigoForm, {
                nombre: valores.nombre,
                zonalId,
              });
              idPunto = creado.id;
              mensaje = `Punto «${valores.nombre}» agregado.`;
            }
            abrirZonal(zonalId);
            setResaltado({ tipo: "punto", id: idPunto });
            await cargarZonales();
          } else if (edicion.tipo === "tipoControl") {
            let idTipo: number;
            if (edicion.fila) {
              idTipo = edicion.fila.id;
              await CatalogoCuadroService.actualizarTipoControl(codigoForm, idTipo, {
                nombre: valores.nombre,
              });
              mensaje = "Tipo de control actualizado.";
            } else {
              const creado = await CatalogoCuadroService.crearTipoControl(codigoForm, {
                nombre: valores.nombre,
              });
              idTipo = creado.id;
              mensaje = `Tipo de control «${valores.nombre}» agregado.`;
            }
            setResaltado({ tipo: "tipoControl", id: idTipo });
          } else {
            let idInst: number;
            const datos = { sigla: valores.sigla, nombre: valores.nombre };
            if (edicion.fila) {
              idInst = edicion.fila.id;
              await CatalogoCuadroService.actualizarInstitucion(codigoForm, idInst, datos);
              mensaje = "Institución actualizada.";
            } else {
              const creada = await CatalogoCuadroService.crearInstitucion(codigoForm, datos);
              idInst = creada.id;
              mensaje = `Institución «${valores.sigla}» agregada.`;
            }
            setResaltado({ tipo: "institucion", id: idInst });
          }
          recargar();
        }

        toast.exito(mensaje);
        if (!agregarOtro) setEdicion(null);
        return true;
      } catch (fallo: unknown) {
        // El duplicado (409) y los demás rechazos se muestran en el cajón, sin perder lo escrito.
        setErrorDrawer(presentarError(fallo).mensaje);
        return false;
      } finally {
        setProcesando(false);
      }
    },
    [edicion, formulario, recargar, cargarZonales],
  );

  // ─── Desactivar, activar, eliminar ───
  const desactivar = useCallback(async () => {
    if (!baja || !codigo) return;
    // Si el servidor lo rechaza, lanza: el error queda en el modal de la confirmación.
    const resultado =
      baja.tipo === "punto"
        ? await CatalogoCuadroService.desactivarPunto(codigo, baja.id)
        : baja.tipo === "tipoControl"
          ? await CatalogoCuadroService.desactivarTipoControl(codigo, baja.id)
          : baja.tipo === "institucion"
            ? await CatalogoCuadroService.desactivarInstitucion(codigo, baja.id)
            : await CatalogoCuadroService.desactivarZonal(codigo, baja.id);
    setBaja(null);
    // El servidor redacta cuántos operativos anteriores lo usan: se dice tal cual (regla 7).
    toast.exito(resultado.mensaje);
    if (baja.tipo === "zonal" || baja.tipo === "punto") await cargarZonales();
    recargar();
  }, [baja, codigo, recargar, cargarZonales]);

  const eliminar = useCallback(async () => {
    if (!eliminacion || !codigo) return;
    // Si falla (409 CATALOGO_EN_USO), lanza: el motivo del servidor, tal cual, en el mismo modal.
    const resultado =
      eliminacion.tipo === "punto"
        ? await CatalogoCuadroService.eliminarPunto(codigo, eliminacion.id)
        : eliminacion.tipo === "tipoControl"
          ? await CatalogoCuadroService.eliminarTipoControl(codigo, eliminacion.id)
          : eliminacion.tipo === "institucion"
            ? await CatalogoCuadroService.eliminarInstitucion(codigo, eliminacion.id)
            : await CatalogoCuadroService.eliminarZonal(codigo, eliminacion.id);
    setEliminacion(null);
    toast.exito(resultado.mensaje);
    if (eliminacion.tipo === "zonal" || eliminacion.tipo === "punto") await cargarZonales();
    recargar();
  }, [eliminacion, codigo, recargar, cargarZonales]);

  /** Reactivar: reversible y sin destruir nada, así que no pide confirmación (PV-36). */
  const activar = useCallback(
    async (tipo: TipoCatalogo, id: number, nombre: string) => {
      if (!codigo) return;
      setProcesando(true);
      try {
        if (tipo === "punto")
          await CatalogoCuadroService.actualizarPunto(codigo, id, { activo: true });
        else if (tipo === "tipoControl")
          await CatalogoCuadroService.actualizarTipoControl(codigo, id, { activo: true });
        else if (tipo === "institucion")
          await CatalogoCuadroService.actualizarInstitucion(codigo, id, { activo: true });
        else await CatalogoCuadroService.actualizarZonal(codigo, id, { activo: true });
        toast.exito(`«${nombre}» vuelve a ofrecerse al registrar operativos.`);
        setResaltado({ tipo, id });
        if (tipo === "zonal" || tipo === "punto") await cargarZonales();
        recargar();
      } catch (fallo: unknown) {
        void mensaje.errorDe(fallo, { titulo: `No se pudo activar «${nombre}»` });
      } finally {
        setProcesando(false);
      }
    },
    [codigo, recargar, cargarZonales],
  );

  /**
   * Áreas. RECARGA LOS FORMULARIOS: las áreas viajan en `GET /formularios/permitidos`. El rechazo
   * (operativos con personal de esa área) se muestra tal cual (regla 7).
   */
  const guardarAreas = useCallback(
    async (areas: AreaPersonal[]) => {
      if (!formulario) return;
      setProcesando(true);
      try {
        await CatalogoCuadroService.reemplazarAreas(formulario.codigo, areas);
        toast.exito(`Áreas de ${formulario.numero}. ${formulario.nombre} guardadas.`);
        recargarFormularios();
      } catch (fallo: unknown) {
        void mensaje.errorDe(fallo, { titulo: "No se pudieron guardar las áreas" });
      } finally {
        setProcesando(false);
      }
    },
    [formulario, recargarFormularios],
  );

  const busqueda = pestana === "zonas" ? "" : busquedas[pestana];
  const filtro = pestana === "zonas" ? "todos" : filtros[pestana];
  const termino = clave(busqueda);

  const tiposVisibles = tiposControl.filter(
    (tipo) =>
      pasaEstado(estaActivo(tipo), filtros.tipos) &&
      (clave(busquedas.tipos) === "" || clave(tipo.nombre).includes(clave(busquedas.tipos))),
  );
  const institucionesVisibles = instituciones.filter(
    (inst) =>
      pasaEstado(estaActivo(inst), filtros.instituciones) &&
      (clave(busquedas.instituciones) === "" ||
        clave(`${inst.sigla} ${inst.nombre}`).includes(clave(busquedas.instituciones))),
  );

  const resaltadoZonas: Resaltado =
    resaltado && (resaltado.tipo === "zonal" || resaltado.tipo === "punto")
      ? { tipo: resaltado.tipo, id: resaltado.id }
      : null;

  const cargando = catalogos.cargando || cargandoFormularios;

  const todasAbiertas =
    zonalesListadas.length > 0 &&
    zonalesListadas.every((zonal) => abiertasEfectivas.has(zonal.id));

  return (
    <section className="app-page-shell">
      <HeaderPage
        kicker="Administración"
        titulo="Catálogos del cuadro"
        subtitulo={
          esZonas
            ? "La lista maestra de zonas. Cada formulario agrega las que usa."
            : "Opciones que verá el registro de operativos. Cada formulario tiene las suyas."
        }
        // El formulario que se configura gobierna toda la pantalla: va junto al título (2026-10-24),
        // con sus áreas de personal en la misma línea. Las zonas de la ciudad no son de ningún
        // formulario: con esa pestaña no se muestra, y el elegido sigue en `codigo` (2026-11-06).
        debajo={
          esZonas ? undefined : (
            <div className="flex flex-wrap items-start gap-6">
              <SelectorFormularioCabecera
                formularios={formularios}
                seleccionado={codigo}
                onSeleccionar={pedirFormulario}
                deshabilitado={procesando}
              />
              <PanelAreasFormulario
                areas={formulario?.areas ?? []}
                cargando={cargando}
                procesando={procesando}
                onGuardar={(areas) => void guardarAreas(areas)}
                onCambiosPendientes={setAreasSucias}
                desplegadoInicial={pedido.areasAbiertas}
              />
            </div>
          )
        }
      />

      {catalogos.error && (
        <Alert
          variante={varianteDeAviso(catalogos.error.trato)}
          titulo="No se pudieron cargar los catálogos"
          accion={{ texto: "Reintentar", onClick: recargar }}
        >
          {catalogos.error.mensaje}
        </Alert>
      )}

      {esZonas && zonasCiudad.aviso && (
        <Alert
          variante={zonasCiudad.aviso.variante}
          titulo="No se pudieron cargar las zonas"
          accion={{ texto: "Reintentar", onClick: () => void zonasCiudad.cargar() }}
        >
          {zonasCiudad.aviso.texto}
        </Alert>
      )}

      {aviso && (
        <Alert
          variante={aviso.variante}
          titulo="No se pudieron cargar las zonales"
          accion={{ texto: "Reintentar", onClick: () => void cargarZonales() }}
        >
          {aviso.texto}
        </Alert>
      )}

      <DataPanel
        etiqueta="Catálogos del formulario"
        cabecera={
          <Tabs
            etiqueta="Catálogo"
            sobreBarra
            pestanas={PESTANAS.map((p) => ({ id: p.id, titulo: p.titulo }))}
            activa={pestana}
            onElegir={(nueva) => elegirPestana(nueva)}
          />
        }
        buscador={
          esZonas
            ? undefined
            : {
                valor: busqueda,
                onCambio: (texto) => setBusquedas((antes) => ({ ...antes, [pestana]: texto })),
                placeholder: MARCADORES[pestana],
                etiqueta: MARCADORES[pestana].replace(/…$/, ""),
              }
        }
        acciones={
          <>
            {esZonas && (
              <Button
                variante="primary"
                deshabilitado={zonasCiudad.cargando || zonasCiudad.guardando}
                onClick={() => zonasCiudad.abrir(null)}
              >
                + Nueva zona
              </Button>
            )}
            {pestana === "puntos" && (
              <>
                <Button
                  variante="outline"
                  deshabilitado={procesando || !formulario}
                  onClick={() => abrir({ tipo: "punto", fila: null })}
                >
                  + Nuevo punto de encuentro
                </Button>
                <Button
                  variante="primary"
                  deshabilitado={procesando || !formulario}
                  onClick={abrirAgregarZonales}
                >
                  + Agregar zonales
                </Button>
              </>
            )}
            {pestana === "tipos" && (
              <Button
                variante="primary"
                deshabilitado={procesando || !formulario}
                onClick={() => abrir({ tipo: "tipoControl", fila: null })}
              >
                + Nuevo tipo de control
              </Button>
            )}
            {pestana === "instituciones" && (
              <Button
                variante="primary"
                deshabilitado={procesando || !formulario}
                onClick={() => abrir({ tipo: "institucion", fila: null })}
              >
                + Nueva institución
              </Button>
            )}
          </>
        }
        filtros={
          esZonas ? undefined : (
            <>
              <FilterBar
                hayFiltros={filtro !== "activos" || busquedas[pestana] !== "" || (pestana === "puntos" && !soloConPuntos)}
                onLimpiar={() => {
                  setFiltros((antes) => ({ ...antes, [pestana]: "activos" }));
                  setBusquedas((antes) => ({ ...antes, [pestana]: "" }));
                  if (pestana === "puntos") setSoloConPuntos(true);
                }}
              >
                <SegmentedControl
                  id={`${pestana}-estado`}
                  etiqueta="Estado"
                  etiquetaOculta
                  opciones={OPCIONES_ESTADO}
                  valor={filtro}
                  onCambiar={(valor) =>
                    setFiltros((antes) => ({ ...antes, [pestana]: valor as FiltroEstado }))
                  }
                />
              </FilterBar>
              {pestana === "puntos" && (
                <div className="flex flex-wrap items-center gap-3">
                  <Toggle
                    etiqueta="Solo zonales con puntos en este formulario"
                    checked={soloConPuntos}
                    onChange={(evento) => setSoloConPuntos(evento.target.checked)}
                  />
                  <Button
                    variante="outline"
                    onClick={() =>
                      setAbiertas(
                        todasAbiertas
                          ? new Set()
                          : new Set(zonalesListadas.map((zonal) => zonal.id)),
                      )
                    }
                  >
                    {todasAbiertas ? "Contraer todo" : "Expandir todo"}
                  </Button>
                </div>
              )}
            </>
          )
        }
        nota={esZonas ? NOTA_ZONAS : NOTA_ELIMINAR}
        cuerpo={{
          id: `panel-${pestana}`,
          role: "tabpanel",
          "aria-labelledby": `pestana-${pestana}`,
        }}
      >
        {esZonas ? (
          <PanelZonasCiudad
            zonas={zonasCiudad.zonas}
            cargando={zonasCiudad.cargando}
            procesandoId={zonasCiudad.procesandoId}
            resaltadoId={zonasCiudad.resaltadoId}
            onEditar={zonasCiudad.abrir}
            onDesactivar={(zona) => void zonasCiudad.desactivar(zona)}
            onReactivar={(zona) => void zonasCiudad.reactivar(zona)}
            onEliminar={(zona) => void zonasCiudad.eliminar(zona)}
          />
        ) : cargando && !catalogos.catalogos ? (
          <Skeleton filas={5} etiqueta="Cargando catálogos…" />
        ) : pestana === "puntos" ? (
          <div className="flex flex-col gap-2">
            {cuantasSinPuntos > 0 && (
              <Alert
                variante="info"
                accion={{
                  texto: soloConPuntos ? "Ver todas" : "Ocultarlas",
                  onClick: () => setSoloConPuntos(!soloConPuntos),
                }}
              >
                {textoSinPuntos(cuantasSinPuntos, soloConPuntos)}
              </Alert>
            )}
            <AcordeonZonales
              zonales={zonalesListadas}
              puntos={puntos}
              busqueda={busqueda}
              filtro={filtro}
              abiertas={abiertasEfectivas}
              onAlternar={alternarZonal}
              resaltado={resaltadoZonas}
              procesando={procesando}
              onAgregarPunto={(zonalId) => abrir({ tipo: "punto", fila: null }, zonalId)}
              onDesactivarZonal={(zonal) =>
                setBaja({
                  tipo: "zonal",
                  id: zonal.id,
                  nombre: zonal.nombre,
                  puntosActivos: zonal.puntosActivos,
                })
              }
              onActivarZonal={(zonal) => void activar("zonal", zonal.id, zonal.nombre)}
              onEliminarZonal={(zonal) =>
                setEliminacion({ tipo: "zonal", id: zonal.id, nombre: zonal.nombre })
              }
              onEditarPunto={(punto: PuntoEncuentro) => abrir({ tipo: "punto", fila: punto })}
              onDesactivarPunto={(punto) =>
                setBaja({ tipo: "punto", id: punto.id, nombre: punto.nombre })
              }
              onActivarPunto={(punto) => void activar("punto", punto.id, punto.nombre)}
              onEliminarPunto={(punto) =>
                setEliminacion({ tipo: "punto", id: punto.id, nombre: punto.nombre })
              }
            />
          </div>
        ) : pestana === "tipos" ? (
          <TablaValoresCatalogo<TipoControl>
            etiqueta="Tipos de control"
            filas={tiposVisibles}
            columnas={[{ titulo: "Nombre", valor: (tipo) => tipo.nombre, fuerte: true }]}
            nombreDe={(tipo) => tipo.nombre}
            mensajeVacio={
              termino
                ? `Ningún tipo de control coincide con «${busqueda.trim()}».`
                : "Este formulario no tiene tipos de control con este filtro."
            }
            resaltadoId={resaltado?.tipo === "tipoControl" ? resaltado.id : null}
            procesando={procesando}
            onEditar={(tipo) => abrir({ tipo: "tipoControl", fila: tipo })}
            onDesactivar={(tipo) =>
              setBaja({ tipo: "tipoControl", id: tipo.id, nombre: tipo.nombre })
            }
            onActivar={(tipo) => void activar("tipoControl", tipo.id, tipo.nombre)}
            onEliminar={(tipo) =>
              setEliminacion({ tipo: "tipoControl", id: tipo.id, nombre: tipo.nombre })
            }
          />
        ) : (
          <TablaValoresCatalogo<Institucion>
            etiqueta="Instituciones participantes"
            filas={institucionesVisibles}
            columnas={[
              { titulo: "Sigla", valor: (inst) => inst.sigla, fuerte: true },
              { titulo: "Denominación", valor: (inst) => inst.nombre },
            ]}
            nombreDe={(inst) => inst.sigla}
            mensajeVacio={
              termino
                ? `Ninguna institución coincide con «${busqueda.trim()}».`
                : "Este formulario no tiene instituciones con este filtro."
            }
            resaltadoId={resaltado?.tipo === "institucion" ? resaltado.id : null}
            procesando={procesando}
            onEditar={(inst) => abrir({ tipo: "institucion", fila: inst })}
            onDesactivar={(inst) =>
              setBaja({ tipo: "institucion", id: inst.id, nombre: `${inst.sigla} · ${inst.nombre}` })
            }
            onActivar={(inst) =>
              void activar("institucion", inst.id, `${inst.sigla} · ${inst.nombre}`)
            }
            onEliminar={(inst) =>
              setEliminacion({
                tipo: "institucion",
                id: inst.id,
                nombre: `${inst.sigla} · ${inst.nombre}`,
              })
            }
          />
        )}
      </DataPanel>

      <DrawerValorCatalogo
        edicion={edicion}
        formulario={formulario}
        zonales={zonales}
        zonalInicial={zonalInicial}
        existentes={existentes}
        guardando={procesando}
        errorServidor={errorDrawer}
        onGuardar={guardar}
        onCerrar={cerrarDrawer}
      />

      {agregandoZonales && (
        <DrawerAgregarZonales
          formulario={formulario}
          zonasDisponibles={zonasLibres}
          guardando={procesando}
          errorServidor={errorDrawer}
          onAgregar={(zonaIds) => void agregarZonales(zonaIds)}
          onCrearZona={crearZonaDesdeAgregar}
          zonaNuevaId={zonaNuevaId}
          onCerrar={cerrarDrawer}
        />
      )}

      {/* Después de «Agregar zonales», para quedar encima cuando se abre desde él. */}
      {zonasCiudad.enEdicion !== undefined && (
        <DrawerZonaCiudad
          key={zonasCiudad.enEdicion?.id ?? "nueva"}
          zona={zonasCiudad.enEdicion}
          zonas={zonasCiudad.zonas}
          guardando={zonasCiudad.guardando}
          errorServidor={zonasCiudad.errorServidor}
          onGuardar={(datos) => void guardarZona(datos)}
          onCerrar={cerrarZona}
        />
      )}

      <ConfirmDialog
        abierto={codigoPendiente !== null}
        variante="peligro"
        titulo="¿Cambiar de formulario?"
        mensaje="Las áreas de personal tienen cambios sin guardar y se perderán."
        textoPrincipal="Cambiar y descartar"
        textoSecundario="Seguir aquí"
        onPrincipal={() => {
          if (codigoPendiente) cambiarFormulario(codigoPendiente);
          setCodigoPendiente(null);
          setAreasSucias(false);
        }}
        onSecundario={() => setCodigoPendiente(null)}
      />

      {/* La confirmación dice qué pasa de verdad, no «¿está seguro?». */}
      <ConfirmDialog
        abierto={baja !== null}
        variante="peligro"
        titulo={baja?.tipo === "zonal" ? `¿Desactivar ${baja.nombre}?` : "¿Desactivar este valor?"}
        mensaje={
          baja?.tipo === "zonal"
            ? `Sus ${baja.puntosActivos ?? 0} puntos de este formulario dejarán de ofrecerse en el registro. Los demás formularios no cambian, y los cuadros anteriores se siguen leyendo.`
            : baja
              ? `«${baja.nombre}» dejará de ofrecerse al registrar operativos. Los cuadros anteriores que lo usaron se siguen leyendo, y puede reactivarlo después.`
              : ""
        }
        textoPrincipal="Sí, desactivar"
        tituloError="No se pudo desactivar"
        onPrincipal={desactivar}
        onSecundario={() => setBaja(null)}
      />

      <ConfirmDialog
        abierto={eliminacion !== null}
        variante="peligro"
        titulo={eliminacion ? `¿Eliminar «${eliminacion.nombre}»?` : "¿Eliminar?"}
        mensaje="Nunca se usó en un cuadro, así que se borra definitivamente."
        textoPrincipal="Sí, eliminar"
        tituloError="No se pudo eliminar"
        onPrincipal={eliminar}
        onSecundario={() => setEliminacion(null)}
      />
    </section>
  );
};

export default AdminCatalogosCuadroPage;

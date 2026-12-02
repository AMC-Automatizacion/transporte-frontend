/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: AdminCatalogosCuadroPage.tsx
 * Responsabilidad: Pantalla P-08. Administrar las zonas de la ciudad (comunes) y, de cada
 *                  formulario, sus áreas, zonales, puntos, tipos e instituciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES LA PANTALLA QUE DESBLOQUEA PV-01: aquí se carga la matriz zonal ↔ punto, formulario por
 * formulario, que la cascada del registro necesita.
 *
 * CADA FORMULARIO TIENE SU CONFIGURACIÓN PROPIA (2026-10-13): al elegir uno se cargan SOLO sus áreas,
 * zonales, puntos, tipos e instituciones, por `/administracion/catalogos/:codigo/…`. Un formulario no
 * crea zonales: AGREGA zonas de «Zonas de la ciudad» (2026-11-05), la lista maestra común.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * DOS NIVELES (2026-12-01, plan `transporte-backend/docs/PLAN-catalogos-dos-niveles.md`, D1–D3 = A;
 * reemplaza las cuatro pestañas juntas, el selector de la cabecera y el acordeón de zonales).
 *
 *   · Un segmentado bajo el título: «Por formulario» | «Zonas de la ciudad · común a todos», en
 *     `?nivel=formulario|zonas`. El viejo `?tab=zonas` abre Zonas de la ciudad.
 *   · POR FORMULARIO: a la izquierda los formularios con su resumen (`ListaFormularios`,
 *     `useResumenFormularios`, D1), en `?formulario=`. A la derecha la tarjeta «Configurando el
 *     formulario» con sus áreas (`PanelAreasFormulario`, con «N personas activas», D2) y el
 *     `DataPanel` con Puntos de encuentro · Tipos de control · Instituciones y su contador (`?tab=`),
 *     el buscador y la alta de la pestaña. Puntos va en lista + detalle (`ZonalesYPuntos`): la zonal
 *     elegida es estado de esta página; tras agregar zonales queda elegida la primera nueva.
 *   · «Quitar zonal del formulario» (D3): sin uso la elimina; con uso la desactiva. La confirmación
 *     dice cuál de las dos.
 *   · ZONAS DE LA CIUDAD: `PanelZonasCiudad` con su «Uso» en dos líneas.
 *   · Columna «Uso» y acciones en una fila en todas las tablas (`AccionesCatalogo`); la nota al pie
 *     se conserva.
 *
 * LO QUE NO CAMBIÓ: el guardado de cada valor (`DrawerValorCatalogo`), las bajas, la eliminación (409
 * con el motivo del servidor en el mismo modal), la reactivación sin confirmar (PV-36) y las áreas
 * guardadas como conjunto, con la pregunta si se cambia de formulario con áreas sin guardar.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import DrawerZonaCiudad from "../components/administracion/DrawerZonaCiudad.tsx";
import PanelZonasCiudad from "../components/administracion/PanelZonasCiudad.tsx";
import DrawerAgregarZonales from "../components/catalogos/DrawerAgregarZonales.tsx";
import DrawerValorCatalogo, {
  type EdicionCatalogo,
  type TipoCatalogo,
  type ValoresCatalogo,
} from "../components/catalogos/DrawerValorCatalogo.tsx";
import ListaFormularios from "../components/catalogos/ListaFormularios.tsx";
import PanelAreasFormulario from "../components/catalogos/PanelAreasFormulario.tsx";
import TablaValoresCatalogo from "../components/catalogos/TablaValoresCatalogo.tsx";
import ZonalesYPuntos from "../components/catalogos/ZonalesYPuntos.tsx";
import CuadroFormulario from "../components/formularios/CuadroFormulario.tsx";
import Alert from "../components/ui/Alert.tsx";
import Badge from "../components/ui/Badge.tsx";
import Button from "../components/ui/Button.tsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.tsx";
import DataPanel from "../components/ui/DataPanel.tsx";
import FilterBar from "../components/ui/FilterBar.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import SegmentedControl from "../components/ui/SegmentedControl.tsx";
import Skeleton from "../components/ui/Skeleton.tsx";
import Tabs from "../components/ui/Tabs.tsx";
import { useCatalogosFormulario } from "../hooks/useCatalogosFormulario.ts";
import { useFormulariosPermitidos } from "../hooks/useFormulariosPermitidos.ts";
import { useResumenFormularios } from "../hooks/useResumenFormularios.ts";
import { useZonasCiudad } from "../hooks/useZonasCiudad.ts";
import type {
  AreaPersonal,
  AreasDeFormulario,
  Institucion,
  PuntoEncuentro,
  TipoControl,
  Zonal,
  ZonalAdmin,
} from "../interfaces/Formulario.ts";
import type { GuardarZonaCiudad } from "../interfaces/ZonaCiudad.ts";
import { CatalogoCuadroService } from "../services/catalogoCuadro.service.ts";
import {
  clave,
  direccionCatalogos,
  estaActivo,
  formularioPedido,
  leerPedidoCatalogos,
  pasaEstado,
  OPCIONES_ESTADO,
  quitarZonalElimina,
  type FiltroEstado,
  type NivelCatalogos,
  type PestanaCatalogo,
} from "../utils/catalogos.util.ts";
import { avisoDeFallo, presentarError, varianteDeAviso, type AvisoTexto } from "../utils/errorApi.util.ts";
import { MS_RESALTADO } from "../utils/listadoOperativos.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";
import { nombreEnTitulo } from "../utils/texto.util.ts";

type Pestana = PestanaCatalogo;

const MARCADORES: Record<Pestana, string> = {
  puntos: "Buscar zonal o punto…",
  tipos: "Buscar tipo de control…",
  instituciones: "Buscar sigla o denominación…",
};

const OPCIONES_NIVEL: { valor: NivelCatalogos; nombre: string }[] = [
  { valor: "formulario", nombre: "Por formulario" },
  { valor: "zonas", nombre: "Zonas de la ciudad · común a todos" },
];

/** Un valor por confirmar (desactivar o eliminar). */
type Pendiente = {
  tipo: TipoCatalogo;
  id: number;
  nombre: string;
  /** Solo la zonal: cuántos puntos activos de este formulario arrastra su baja. */
  puntosActivos?: number;
};

/** «Ver en Formularios ›» del selector de áreas (la página se monta también sin enrutador). */
const RUTA_FORMULARIOS = "/home/administracion/formularios-cuadro";

const NOTA_ZONAS =
  "Una zona nueva no aparece sola en los formularios: agréguela a cada uno con «Agregar zonales». Para desactivarla, primero desactive su zonal en los formularios que la usan. Solo se elimina una zona que nunca se usó.";

const NOTA_ELIMINAR =
  "Solo se puede eliminar lo que nunca se usó en un cuadro. Lo usado se desactiva: deja de ofrecerse, pero los cuadros anteriores se siguen leyendo.";

/** «1 zonal agregada: …» / «3 zonales agregadas: …». */
const textoZonalesAgregadas = (cuantas: number): string =>
  `${cuantas === 1 ? "1 zonal agregada" : `${cuantas} zonales agregadas`}: agregue al menos un punto para que aparezca en el registro.`;

const AdminCatalogosCuadroPage = () => {
  const {
    formularios,
    cargando: cargandoFormularios,
    recargar: recargarFormularios,
  } = useFormulariosPermitidos();

  /**
   * `?nivel=&formulario=&tab=&areas=abierto`: se lee UNA vez al entrar. Se lee de `window.location`
   * y no con el enrutador: la pantalla también se monta sola.
   */
  const [pedido] = useState(() => leerPedidoCatalogos(window.location.search));
  const [nivel, setNivel] = useState<NivelCatalogos>(pedido.nivel);
  const [pestana, setPestana] = useState<Pestana>(pedido.pestana);
  const [codigo, setCodigo] = useState("");
  const [codigoPendiente, setCodigoPendiente] = useState<string | null>(null);
  const [areasSucias, setAreasSucias] = useState(false);

  const catalogos = useCatalogosFormulario(codigo || null, true);
  const recargar = catalogos.recargar;

  const [zonales, setZonales] = useState<ZonalAdmin[]>([]);
  /** Zonas activas del maestro que este formulario aún no tiene: las que ofrece «Agregar zonales». */
  const [zonasLibres, setZonasLibres] = useState<Zonal[]>([]);
  const [agregandoZonales, setAgregandoZonales] = useState(false);
  /** La zonal elegida en «Puntos de encuentro»; `null` = la primera de la lista. */
  const [zonalElegida, setZonalElegida] = useState<number | null>(null);
  /** Sube tras cada cambio: vuelve a pedir el resumen de los formularios (D1). */
  const [versionResumen, setVersionResumen] = useState(0);

  const esZonas = nivel === "zonas";
  // La lista maestra también la usa «Agregar zonales» («usada en N formularios»).
  const zonasCiudad = useZonasCiudad(esZonas || agregandoZonales);
  /** La zona se está creando desde «Agregar zonales»: al guardarla, queda marcada allí. */
  const [zonaDesdeAgregar, setZonaDesdeAgregar] = useState(false);
  const [zonaNuevaId, setZonaNuevaId] = useState<number | null>(null);
  const [busquedas, setBusquedas] = useState<Record<Pestana, string>>({
    puntos: "",
    tipos: "",
    instituciones: "",
  });
  const [filtros, setFiltros] = useState<Record<Pestana, FiltroEstado>>({
    puntos: "activos",
    tipos: "activos",
    instituciones: "activos",
  });

  const [edicion, setEdicion] = useState<EdicionCatalogo | null>(null);
  const [zonalInicial, setZonalInicial] = useState<number | null>(null);
  const [errorDrawer, setErrorDrawer] = useState<string | null>(null);
  const [baja, setBaja] = useState<Pendiente | null>(null);
  const [eliminacion, setEliminacion] = useState<Pendiente | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [aviso, setAviso] = useState<AvisoTexto | null>(null);
  const [resaltado, setResaltado] = useState<{ tipo: TipoCatalogo; id: number } | null>(null);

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
  const codigos = useMemo(() => formularios.map((uno) => uno.codigo), [formularios]);
  const resumenes = useResumenFormularios(codigos, versionResumen);
  const formulariosPorZona = useMemo(
    () => new Map(zonasCiudad.zonas.map((zona) => [zona.id, zona.uso.formularios])),
    [zonasCiudad.zonas],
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
  const tiposControl = useMemo(() => catalogos.catalogos?.tiposControl ?? [], [catalogos.catalogos]);
  const instituciones = useMemo(() => catalogos.catalogos?.instituciones ?? [], [catalogos.catalogos]);

  const existentes = useMemo(
    () => ({ zonales, puntos, tiposControl, instituciones }),
    [zonales, puntos, tiposControl, instituciones],
  );

  /*
   * LA DIRECCIÓN SIEMPRE DICE LA VISTA (2026-12-01, `PLAN-catalogos-ajustes-v2.md`): nivel, formulario y
   * pestaña, también al entrar sin parámetros (con el primer formulario), para que recargar o
   * compartir abra lo mismo. `replaceState`: no suma historial ni pasa por el enrutador (la página
   * también se monta sola).
   */
  useEffect(() => {
    if (!codigo) return;
    window.history.replaceState(
      window.history.state,
      "",
      direccionCatalogos(window.location.search, { nivel, pestana, formulario: codigo }),
    );
  }, [codigo, nivel, pestana]);

  // ─── Formulario: cambiar, con confirmación si hay áreas sin guardar ───
  /** Otro formulario es otra configuración: lo cargado del anterior se descarta y la búsqueda se limpia. */
  const cambiarFormulario = (nuevo: string) => {
    if (nuevo === codigo) return;
    setCodigo(nuevo);
    setZonales([]);
    setZonasLibres([]);
    setZonalElegida(null);
    setBusquedas({ puntos: "", tipos: "", instituciones: "" });
    setAviso(null);
  };

  const pedirFormulario = (nuevo: string) => {
    if (nuevo === codigo) return;
    if (areasSucias) setCodigoPendiente(nuevo);
    else cambiarFormulario(nuevo);
  };

  const elegirNivel = (nuevo: NivelCatalogos) => {
    setNivel(nuevo);
  };

  const elegirPestana = (nueva: Pestana) => {
    setPestana(nueva);
  };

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

  /** «+ Crear zona» en «Agregar zonales»: el cajón de la zona, encima. */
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

  /**
   * Agrega las zonas marcadas, todas en una sola vez; el 409 o el 400 se muestran en el cajón. La
   * primera nueva queda elegida: nace sin puntos, así que se ve el aviso para agregarle uno.
   */
  const agregarZonales = useCallback(
    async (zonaIds: number[]) => {
      if (!formulario) return;
      setProcesando(true);
      setErrorDrawer(null);
      try {
        const agregadas = await CatalogoCuadroService.agregarZonales(formulario.codigo, zonaIds);
        if (agregadas.length > 0) setZonalElegida(agregadas[0].id);
        setFiltros((antes) => ({ ...antes, puntos: "activos" }));
        setBusquedas((antes) => ({ ...antes, puntos: "" }));
        setAgregandoZonales(false);
        toast.exito(textoZonalesAgregadas(agregadas.length));
        await cargarZonales();
        setVersionResumen((version) => version + 1);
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
        let texto = "";
        if (edicion.tipo === "punto") {
          const zonalId = valores.zonalId ?? 0;
          let idPunto: number;
          if (edicion.fila) {
            idPunto = edicion.fila.id;
            await CatalogoCuadroService.actualizarPunto(codigoForm, idPunto, {
              nombre: valores.nombre,
              zonalId,
            });
            texto = "Punto de encuentro actualizado.";
          } else {
            const creado = await CatalogoCuadroService.crearPunto(codigoForm, {
              nombre: valores.nombre,
              zonalId,
            });
            idPunto = creado.id;
            texto = `Punto «${valores.nombre}» agregado.`;
          }
          setZonalElegida(zonalId);
          setResaltado({ tipo: "punto", id: idPunto });
          await cargarZonales();
        } else if (edicion.tipo === "tipoControl") {
          let idTipo: number;
          if (edicion.fila) {
            idTipo = edicion.fila.id;
            await CatalogoCuadroService.actualizarTipoControl(codigoForm, idTipo, {
              nombre: valores.nombre,
            });
            texto = "Tipo de control actualizado.";
          } else {
            const creado = await CatalogoCuadroService.crearTipoControl(codigoForm, {
              nombre: valores.nombre,
            });
            idTipo = creado.id;
            texto = `Tipo de control «${valores.nombre}» agregado.`;
          }
          setResaltado({ tipo: "tipoControl", id: idTipo });
        } else {
          let idInst: number;
          const datos = { sigla: valores.sigla, nombre: valores.nombre };
          if (edicion.fila) {
            idInst = edicion.fila.id;
            await CatalogoCuadroService.actualizarInstitucion(codigoForm, idInst, datos);
            texto = "Institución actualizada.";
          } else {
            const creada = await CatalogoCuadroService.crearInstitucion(codigoForm, datos);
            idInst = creada.id;
            texto = `Institución «${valores.sigla}» agregada.`;
          }
          setResaltado({ tipo: "institucion", id: idInst });
        }
        recargar();
        setVersionResumen((version) => version + 1);

        toast.exito(texto);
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
    setVersionResumen((version) => version + 1);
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
    if (eliminacion.tipo === "zonal") setZonalElegida(null);
    if (eliminacion.tipo === "zonal" || eliminacion.tipo === "punto") await cargarZonales();
    recargar();
    setVersionResumen((version) => version + 1);
  }, [eliminacion, codigo, recargar, cargarZonales]);

  /** Reactivar: reversible y sin destruir nada, así que no pide confirmación (PV-36). */
  const activar = useCallback(
    async (tipo: TipoCatalogo, id: number, nombre: string) => {
      if (!codigo) return;
      setProcesando(true);
      try {
        if (tipo === "punto") await CatalogoCuadroService.actualizarPunto(codigo, id, { activo: true });
        else if (tipo === "tipoControl")
          await CatalogoCuadroService.actualizarTipoControl(codigo, id, { activo: true });
        else if (tipo === "institucion")
          await CatalogoCuadroService.actualizarInstitucion(codigo, id, { activo: true });
        else await CatalogoCuadroService.actualizarZonal(codigo, id, { activo: true });
        toast.exito(`«${nombre}» vuelve a ofrecerse al registrar operativos.`);
        setResaltado({ tipo, id });
        if (tipo === "zonal" || tipo === "punto") await cargarZonales();
        recargar();
        setVersionResumen((version) => version + 1);
      } catch (fallo: unknown) {
        void mensaje.errorDe(fallo, { titulo: `No se pudo activar «${nombre}»` });
      } finally {
        setProcesando(false);
      }
    },
    [codigo, recargar, cargarZonales],
  );

  /** «Quitar zonal del formulario» (D3 = A): sin uso se elimina; con uso se desactiva. */
  const quitarZonal = (zonal: ZonalAdmin) => {
    const pendiente = { tipo: "zonal" as const, id: zonal.id, nombre: zonal.nombre, puntosActivos: zonal.puntosActivos };
    if (quitarZonalElimina(zonal)) setEliminacion(pendiente);
    else setBaja(pendiente);
  };

  /*
   * LAS ÁREAS DEL FORMULARIO, DE SU ÚNICO RECURSO (2026-12-01, plan `PLAN-formularios-areas.md`):
   * `GET` / `PUT /administracion/formularios/:codigo/areas`, el mismo que usa «Formularios del
   * cuadro». Lo que se cambia allí se ve aquí al entrar, y al revés. Mientras llega (o si falla),
   * valen las áreas que ya trae el formulario.
   */
  const codigoDeAreas = formulario?.codigo ?? null;
  const [areasLeidas, setAreasLeidas] = useState<AreasDeFormulario | null>(null);
  useEffect(() => {
    if (!codigoDeAreas) return undefined;
    let vigente = true;
    void CatalogoCuadroService.obtenerAreas(codigoDeAreas)
      .then((leidas) => {
        if (vigente) setAreasLeidas(leidas);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [codigoDeAreas]);
  const areasDelFormulario =
    areasLeidas && areasLeidas.codigo === codigoDeAreas ? areasLeidas : null;

  /**
   * Áreas. RECARGA LOS FORMULARIOS: las áreas viajan también en `GET /formularios/permitidos`. Un
   * rechazo del servidor se muestra tal cual (regla 7).
   */
  const guardarAreas = useCallback(
    async (areas: AreaPersonal[]) => {
      if (!formulario) return;
      setProcesando(true);
      try {
        setAreasLeidas(await CatalogoCuadroService.reemplazarAreas(formulario.codigo, areas));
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

  const busqueda = busquedas[pestana];
  const filtro = filtros[pestana];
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

  const cargando = catalogos.cargando || cargandoFormularios;
  const zonalesActivas = zonales.filter((zonal) => zonal.activo).length;

  const PESTANAS: { id: Pestana; titulo: string; cuenta: number }[] = [
    { id: "puntos", titulo: "Puntos de encuentro", cuenta: puntos.filter(estaActivo).length },
    { id: "tipos", titulo: "Tipos de control", cuenta: tiposControl.filter(estaActivo).length },
    { id: "instituciones", titulo: "Instituciones", cuenta: instituciones.filter(estaActivo).length },
  ];

  const ALTA: Record<Pestana, { texto: string; abrir: () => void }> = {
    puntos: { texto: "+ Nuevo punto", abrir: () => abrir({ tipo: "punto", fila: null }, zonalElegida) },
    tipos: { texto: "+ Nuevo tipo de control", abrir: () => abrir({ tipo: "tipoControl", fila: null }) },
    instituciones: { texto: "+ Nueva institución", abrir: () => abrir({ tipo: "institucion", fila: null }) },
  };

  const errores = (
    <>
      {catalogos.error && !esZonas && (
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
      {aviso && !esZonas && (
        <Alert
          variante={aviso.variante}
          titulo="No se pudieron cargar las zonales"
          accion={{ texto: "Reintentar", onClick: () => void cargarZonales() }}
        >
          {aviso.texto}
        </Alert>
      )}
    </>
  );

  return (
    <section className="app-page-shell">
      <HeaderPage
        kicker="Administración"
        titulo="Catálogos del cuadro"
        subtitulo="Opciones que verá el registro de operativos. Las zonas son comunes a todos; los puntos, tipos e instituciones son de cada formulario."
        debajo={
          <SegmentedControl
            id="nivel-catalogos"
            etiqueta="Nivel"
            etiquetaOculta
            opciones={OPCIONES_NIVEL}
            valor={nivel}
            onCambiar={(valor) => elegirNivel(valor === "zonas" ? "zonas" : "formulario")}
          />
        }
      />

      {errores}

      {esZonas ? (
        <DataPanel
          etiqueta="Zonas de la ciudad"
          titulo="Zonas de la ciudad"
          contador={zonasCiudad.zonas.length}
          acciones={
            <>
              <Badge variante="ghost">Lista maestra · común a todos los formularios</Badge>
              <Button
                variante="primary"
                deshabilitado={zonasCiudad.cargando || zonasCiudad.guardando}
                onClick={() => zonasCiudad.abrir(null)}
              >
                + Nueva zona
              </Button>
            </>
          }
          nota={NOTA_ZONAS}
        >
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
        </DataPanel>
      ) : (
        <div className="ds-catalogo-nivel" data-nivel-formulario>
          <ListaFormularios
            formularios={formularios}
            seleccionado={codigo}
            resumenes={resumenes}
            onSeleccionar={pedirFormulario}
            deshabilitado={procesando}
          />

          <div className="flex min-w-0 flex-col gap-4">
            <div className="ds-catalogo-config" data-configurando>
              <div className="flex min-w-0 items-center gap-3">
                {formulario && <CuadroFormulario numero={formulario.numero} colorFondo={formulario.colorFondo} tamano="lg" />}
                <div className="flex min-w-0 flex-col">
                  <span className="ds-catalogo-rotulo">CONFIGURANDO EL FORMULARIO</span>
                  <span className="text-base font-bold text-secondary">
                    {formulario ? `${formulario.numero}. ${nombreEnTitulo(formulario.nombre)}` : "Cargando formularios…"}
                  </span>
                </div>
              </div>
              <PanelAreasFormulario
                areas={areasDelFormulario?.areas ?? formulario?.areas ?? []}
                numero={formulario?.numero}
                personasPorArea={areasDelFormulario?.personasPorArea ?? catalogos.catalogos?.personasPorArea}
                onVerEnFormularios={() => window.location.assign(RUTA_FORMULARIOS)}
                cargando={cargando}
                procesando={procesando}
                onGuardar={(areas) => void guardarAreas(areas)}
                onCambiosPendientes={setAreasSucias}
                desplegadoInicial={pedido.areasAbiertas}
              />
            </div>

            <DataPanel
              etiqueta="Catálogos del formulario"
              cabecera={
                <Tabs
                  etiqueta="Catálogo"
                  sobreBarra
                  pestanas={PESTANAS}
                  activa={pestana}
                  onElegir={(nueva) => elegirPestana(nueva)}
                />
              }
              buscador={{
                valor: busqueda,
                onCambio: (texto) => setBusquedas((antes) => ({ ...antes, [pestana]: texto })),
                placeholder: MARCADORES[pestana],
                etiqueta: MARCADORES[pestana].replace(/…$/, ""),
              }}
              acciones={
                <Button variante="primary" deshabilitado={procesando || !formulario} onClick={ALTA[pestana].abrir}>
                  {ALTA[pestana].texto}
                </Button>
              }
              filtros={
                <FilterBar
                  hayFiltros={filtro !== "activos" || busqueda !== ""}
                  ocultarSinFiltros
                  onLimpiar={() => {
                    setFiltros((antes) => ({ ...antes, [pestana]: "activos" }));
                    setBusquedas((antes) => ({ ...antes, [pestana]: "" }));
                  }}
                >
                  <SegmentedControl
                    id={`${pestana}-estado`}
                    etiqueta="Estado"
                    etiquetaOculta
                    opciones={OPCIONES_ESTADO}
                    valor={filtro}
                    onCambiar={(valor) => setFiltros((antes) => ({ ...antes, [pestana]: valor as FiltroEstado }))}
                  />
                  {pestana === "puntos" && (
                    <span className="ml-auto flex items-center gap-2 text-13 text-app-muted" data-zonales-formulario>
                      Zonales del formulario: <b className="text-app-strong">{zonalesActivas}</b> ·
                      <Button variante="ghost" tamano="sm" deshabilitado={procesando || !formulario} onClick={abrirAgregarZonales}>
                        + Agregar zonales
                      </Button>
                    </span>
                  )}
                </FilterBar>
              }
              nota={NOTA_ELIMINAR}
              cuerpo={{ id: `panel-${pestana}`, role: "tabpanel", "aria-labelledby": `pestana-${pestana}` }}
            >
              {cargando && !catalogos.catalogos ? (
                <Skeleton filas={5} etiqueta="Cargando catálogos…" />
              ) : pestana === "puntos" ? (
                <ZonalesYPuntos
                  zonales={zonales}
                  puntos={puntos}
                  busqueda={busqueda}
                  filtro={filtro}
                  seleccionadaId={zonalElegida}
                  onSeleccionar={setZonalElegida}
                  resaltadoPuntoId={resaltado?.tipo === "punto" ? resaltado.id : null}
                  procesando={procesando}
                  onAgregarZonales={abrirAgregarZonales}
                  onAgregarPunto={(zonalId) => abrir({ tipo: "punto", fila: null }, zonalId)}
                  onQuitarZonal={quitarZonal}
                  onActivarZonal={(zonal) => void activar("zonal", zonal.id, zonal.nombre)}
                  onEditarPunto={(punto: PuntoEncuentro) => abrir({ tipo: "punto", fila: punto })}
                  onDesactivarPunto={(punto) => setBaja({ tipo: "punto", id: punto.id, nombre: punto.nombre })}
                  onActivarPunto={(punto) => void activar("punto", punto.id, punto.nombre)}
                  onEliminarPunto={(punto) => setEliminacion({ tipo: "punto", id: punto.id, nombre: punto.nombre })}
                />
              ) : pestana === "tipos" ? (
                <TablaValoresCatalogo<TipoControl>
                  etiqueta="Tipos de control"
                  etiquetaPaginacion="tipos de control"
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
                  onDesactivar={(tipo) => setBaja({ tipo: "tipoControl", id: tipo.id, nombre: tipo.nombre })}
                  onActivar={(tipo) => void activar("tipoControl", tipo.id, tipo.nombre)}
                  onEliminar={(tipo) => setEliminacion({ tipo: "tipoControl", id: tipo.id, nombre: tipo.nombre })}
                />
              ) : (
                <TablaValoresCatalogo<Institucion>
                  etiqueta="Instituciones participantes"
                  etiquetaPaginacion="instituciones"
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
                  onActivar={(inst) => void activar("institucion", inst.id, `${inst.sigla} · ${inst.nombre}`)}
                  onEliminar={(inst) =>
                    setEliminacion({ tipo: "institucion", id: inst.id, nombre: `${inst.sigla} · ${inst.nombre}` })
                  }
                />
              )}
            </DataPanel>
          </div>
        </div>
      )}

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
          zonasDelFormulario={zonales}
          formulariosPorZona={formulariosPorZona}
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
        titulo={baja?.tipo === "zonal" ? `¿Quitar ${baja.nombre} del formulario?` : "¿Desactivar este valor?"}
        mensaje={
          baja?.tipo === "zonal"
            ? `Ya se usó en operativos, así que se desactiva: sus ${baja.puntosActivos ?? 0} puntos de este formulario dejan de ofrecerse en el registro y la zonal queda en «Inactivos», desde donde se puede volver a activar. Los demás formularios no cambian.`
            : baja
              ? `«${baja.nombre}» dejará de ofrecerse al registrar operativos. Los cuadros anteriores que lo usaron se siguen leyendo, y puede reactivarlo después.`
              : ""
        }
        textoPrincipal={baja?.tipo === "zonal" ? "Sí, quitar" : "Sí, desactivar"}
        tituloError="No se pudo desactivar"
        onPrincipal={desactivar}
        onSecundario={() => setBaja(null)}
      />

      <ConfirmDialog
        abierto={eliminacion !== null}
        variante="peligro"
        titulo={
          eliminacion?.tipo === "zonal"
            ? `¿Quitar ${eliminacion.nombre} del formulario?`
            : eliminacion
              ? `¿Eliminar «${eliminacion.nombre}»?`
              : "¿Eliminar?"
        }
        mensaje={
          eliminacion?.tipo === "zonal"
            ? "Nunca se usó en un cuadro, así que se quita del formulario definitivamente. La zona sigue en la lista maestra."
            : "Nunca se usó en un cuadro, así que se borra definitivamente."
        }
        textoPrincipal={eliminacion?.tipo === "zonal" ? "Sí, quitar" : "Sí, eliminar"}
        tituloError="No se pudo eliminar"
        onPrincipal={eliminar}
        onSecundario={() => setEliminacion(null)}
      />
    </section>
  );
};

export default AdminCatalogosCuadroPage;

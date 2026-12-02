/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de formularios
 * Archivo: AdminFormulariosPage.tsx
 * Responsabilidad: Crear, editar y dar de baja los formularios del cuadro.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-29
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * HASTA HOY UN FORMULARIO SOLO NACÍA POR MIGRACIÓN.
 *
 * El cuadro tenía nueve formularios institucionales sembrados; agregar otro exigía escribir
 * SQL y desplegar. Con el rango de `form_numero` abierto a 1..99, un formulario es puro dato,
 * y esta pantalla lo administra como cualquier otro catálogo: alta, edición y baja lógica.
 *
 * NÚMERO Y CÓDIGO SON INMUTABLES tras crear (los referencian los operativos). La baja NUNCA
 * borra: `activo=false`, para que los cuadros anteriores se sigan pudiendo leer. El color se
 * elige de la paleta institucional, no se teclea.
 *
 * REDISEÑO DEL 2026-10-13: tabla propia (`TablaFormularios`) con buscador, Vigentes | Inactivos |
 * Todos (arranca en Vigentes) y contador; alta y edición en un cajón por secciones
 * (`DrawerFormulario`); confirmación solo para desactivar (reactivar no la pide); aviso breve y
 * fila resaltada tras cada cambio. Las ÁREAS ya no se tocan aquí: se configuran en Catálogos del
 * cuadro, y tras un alta el aviso lleva directo allí con la barra de áreas abierta.
 *
 * DESIGN SYSTEM (2026-11-26, entrega 3d): `HeaderPage` y `DataPanel` «Formularios» con
 * «+ Nuevo formulario» y el buscador en la cabecera, el estado (`SegmentedControl`) en la barra de
 * filtros y la nota al pie; mientras carga, `Skeleton`. El total lo dice `ui/Pagination`. La
 * paginación sigue en `usePaginaLocal` porque la fila recién guardada abre su página, cosa que la
 * paginación interna de `Table` no hace.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Alert from "../components/ui/Alert.tsx";
import Button from "../components/ui/Button.tsx";
import Checkbox from "../components/ui/Checkbox.tsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.tsx";
import DataPanel from "../components/ui/DataPanel.tsx";
import FilterBar from "../components/ui/FilterBar.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import Pagination from "../components/ui/Pagination.tsx";
import SegmentedControl from "../components/ui/SegmentedControl.tsx";
import Skeleton from "../components/ui/Skeleton.tsx";
import AreasAdmitidasSelector from "../components/cuadro/AreasAdmitidasSelector.tsx";
import DrawerFormulario from "../components/formularios/DrawerFormulario.tsx";
import TablaFormularios from "../components/formularios/TablaFormularios.tsx";
import type {
  AreaPersonal,
  AreasDeFormulario,
  ColorPaleta,
  ConfiguracionIdOperativo,
  FormularioAdmin,
} from "../interfaces/Formulario.ts";
import { CatalogoCuadroService } from "../services/catalogoCuadro.service.ts";
import { FormulariosAdminService } from "../services/formulariosAdmin.service.ts";
import { avisoDeFallo, presentarError, type AvisoTexto } from "../utils/errorApi.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";
import {
  areasCambiadas,
  cambiosDeEdicion,
  cuerpoDeAlta,
  numeroLibre,
  rutaCatalogosConAreas,
  vigentesSinAreas,
  type ValoresFormularioAdmin,
} from "../utils/formularioAdmin.util.ts";
import { MS_RESALTADO } from "../utils/listadoOperativos.util.ts";
import { usePaginaLocal } from "../hooks/usePaginaLocal.ts";
import { normalizar } from "../utils/texto.util.ts";


type FiltroVigencia = "vigentes" | "inactivos" | "todos";


const OPCIONES_VIGENCIA: { valor: FiltroVigencia; nombre: string }[] = [
  { valor: "vigentes", nombre: "Vigentes" },
  { valor: "inactivos", nombre: "Inactivos" },
  { valor: "todos", nombre: "Todos" },
];

/** Lo que se está editando: `"nuevo"` es un alta; una fila, su edición; `null`, cerrado. */
type Edicion = FormularioAdmin | "nuevo" | null;


const NOTA_PIE =
  "Los formularios no se eliminan: se desactivan, para que los cuadros anteriores se sigan leyendo. El número y el código quedan fijos al crear.";

const AdminFormulariosPage = () => {
  const navegar = useNavigate();
  const [formularios, setFormularios] = useState<FormularioAdmin[]>([]);
  const [paleta, setPaleta] = useState<ColorPaleta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [vigencia, setVigencia] = useState<FiltroVigencia>("vigentes");
  const [edicion, setEdicion] = useState<Edicion>(null);
  /** Cambia en cada apertura: el cajón se monta de nuevo y arranca con sus valores iniciales. */
  const [apertura, setApertura] = useState(0);
  const [errorDrawer, setErrorDrawer] = useState<string | null>(null);
  const [baja, setBaja] = useState<FormularioAdmin | null>(null);
  const [avisoPagina, setAvisoPagina] = useState<AvisoTexto | null>(null);
  const [resaltado, setResaltado] = useState<string | null>(null);
  /*
   * ÁREAS DE PERSONAL ADMITIDAS (2026-12-01, plan `PLAN-formularios-areas.md`). El mismo dato y el
   * mismo selector que «Catálogos del cuadro»: se leen y se guardan por
   * `/administracion/formularios/:codigo/areas`.
   */
  const [soloSinAreas, setSoloSinAreas] = useState(false);
  /** El formulario cuyas áreas se están eligiendo, con lo que respondió su recurso. */
  const [areasDe, setAreasDe] = useState<{ fila: FormularioAdmin; datos: AreasDeFormulario | null } | null>(null);
  const anclaAreas = useRef<HTMLElement | null>(null);
  const [guardandoAreas, setGuardandoAreas] = useState(false);
  /** Fichas activas por área (son las mismas para todos los formularios): el cajón las muestra. */
  const [personasPorArea, setPersonasPorArea] = useState<AreasDeFormulario["personasPorArea"]>(undefined);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [lista, colores] = await Promise.all([
        FormulariosAdminService.listar(),
        FormulariosAdminService.obtenerPaleta(),
      ]);
      setFormularios(lista);
      setPaleta(colores);
      setAvisoPagina(null);
      // Las fichas por área llegan con las áreas de cualquier formulario; si falla, el selector
      // sigue sirviendo sin el «N personas activas».
      if (lista.length > 0) {
        void CatalogoCuadroService.obtenerAreas(lista[0].codigo)
          .then((areas) => setPersonasPorArea(areas.personasPorArea))
          .catch(() => undefined);
      }
    } catch (error) {
      setAvisoPagina(avisoDeFallo(error));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // El resaltado se apaga solo.
  useEffect(() => {
    if (!resaltado) return;
    const espera = window.setTimeout(() => setResaltado(null), MS_RESALTADO);
    return () => window.clearTimeout(espera);
  }, [resaltado]);


  const filas = useMemo(() => {
    const texto = normalizar(busqueda.trim());
    return [...formularios]
      .sort((a, b) => a.numero - b.numero)
      .filter((fila) =>
        vigencia === "todos" ? true : vigencia === "vigentes" ? fila.activo : !fila.activo,
      )
      .filter((fila) => !soloSinAreas || fila.areas.length === 0)
      .filter(
        (fila) =>
          !texto || normalizar(`${fila.numero} ${fila.codigo} ${fila.nombre}`).includes(texto),
      );
  }, [formularios, busqueda, vigencia, soloSinAreas]);

  /**
   * Los vigentes sin ninguna área: al registrar no ofrecen personal. Lo dice el aviso de arriba.
   * Se cuentan sobre la lista COMPLETA (`formularios`), nunca sobre `filas` ni la página visible: el
   * aviso sale igual en cualquier página, búsqueda o filtro (2026-12-02).
   */
  const sinAreas = useMemo(() => vigentesSinAreas(formularios), [formularios]);

  /** «Cambiar» o «⚠ Sin áreas · elegir»: abre el selector junto al botón y lee el recurso de áreas. */
  const abrirAreas = (fila: FormularioAdmin, ancla: HTMLElement) => {
    anclaAreas.current = ancla;
    setAreasDe({ fila, datos: null });
    void CatalogoCuadroService.obtenerAreas(fila.codigo)
      .then((datos) => {
        setAreasDe((actual) => (actual?.fila.codigo === fila.codigo ? { fila, datos } : actual));
        setPersonasPorArea(datos.personasPorArea);
      })
      // Sin la lectura se elige con lo que ya trae el listado: el guardado decide igual.
      .catch(() => undefined);
  };

  const guardarAreas = async (areas: AreaPersonal[]): Promise<void> => {
    if (!areasDe) return;
    const { fila } = areasDe;
    setGuardandoAreas(true);
    try {
      const guardadas = await CatalogoCuadroService.reemplazarAreas(fila.codigo, areas);
      const nuevas = guardadas.areas.map((una) => una.area);
      setFormularios((antes) =>
        antes.map((uno) => (uno.codigo === fila.codigo ? { ...uno, areas: nuevas } : uno)),
      );
      setAreasDe(null);
      toast.exito(`Áreas guardadas para el formulario ${fila.numero}`);
    } catch (error) {
      void mensaje.errorDe(error, { titulo: "No se pudieron guardar las áreas" });
    } finally {
      setGuardandoAreas(false);
    }
  };

  const abrir = (nueva: FormularioAdmin | "nuevo") => {
    setErrorDrawer(null);
    setApertura((antes) => antes + 1);
    setEdicion(nueva);
  };

  const cerrarDrawer = useCallback(() => {
    setEdicion(null);
    setErrorDrawer(null);
  }, []);

  const irACatalogos = (codigo: string) => navegar(rutaCatalogosConAreas(codigo));

  const guardar = async (
    valores: ValoresFormularioAdmin,
    idOperativo: ConfiguracionIdOperativo | null,
  ): Promise<void> => {
    if (edicion === null) return;
    setProcesando(true);
    setErrorDrawer(null);
    try {
      if (edicion === "nuevo") {
        const creado = await FormulariosAdminService.crear(cuerpoDeAlta(valores));
        toast.exito(`${creado.numero}. ${creado.nombre} creado`, {
          texto: "Configure sus catálogos.",
          accion: { texto: "Ir a Catálogos", onClick: () => irACatalogos(creado.codigo) },
        });
        setResaltado(creado.codigo);
        // Se ve en la lista aunque el filtro estuviera en «Inactivos».
        if (vigencia === "inactivos") setVigencia("vigentes");
      } else {
        const cambios = cambiosDeEdicion(edicion, valores);
        let guardado: FormularioAdmin = edicion;
        if (Object.keys(cambios).length > 0) {
          guardado = await FormulariosAdminService.actualizar(edicion.codigo, cambios);
        }
        // Id Operativo (2026-11-18): su propio endpoint; aplica a los operativos nuevos.
        if (idOperativo) {
          guardado = await FormulariosAdminService.actualizarIdOperativo(
            edicion.codigo,
            idOperativo,
          );
        }
        // Las áreas (2026-12-01): por su propio recurso, el mismo de Catálogos del cuadro.
        if (areasCambiadas(edicion, valores)) {
          await CatalogoCuadroService.reemplazarAreas(edicion.codigo, valores.areas);
        }
        toast.exito(`${guardado.numero}. ${guardado.nombre} actualizado.`, {
          texto: idOperativo
            ? "El nuevo Id Operativo aplica a los operativos que se registren desde ahora."
            : undefined,
        });
        setResaltado(guardado.codigo);
      }
      setEdicion(null);
      await cargar();
    } catch (error) {
      setErrorDrawer(presentarError(error).mensaje);
    } finally {
      setProcesando(false);
    }
  };

  /** Activa o desactiva. Si el servidor lo rechaza, lanza. */
  const aplicarActivo = async (fila: FormularioAdmin, activo: boolean): Promise<void> => {
    if (activo) {
      await FormulariosAdminService.actualizar(fila.codigo, { activo: true });
      toast.exito(`${fila.numero}. ${fila.nombre} reactivado.`);
    } else {
      await FormulariosAdminService.darDeBaja(fila.codigo);
      toast.exito(`${fila.numero}. ${fila.nombre} desactivado.`);
    }
    setResaltado(fila.codigo);
    setBaja(null);
    await cargar();
  };

  /** Reactivar no se confirma: el error va al mensaje estándar. */
  const cambiarActivo = async (fila: FormularioAdmin, activo: boolean): Promise<void> => {
    setProcesando(true);
    try {
      await aplicarActivo(fila, activo);
    } catch (error) {
      void mensaje.errorDe(error, { titulo: activo ? `No se pudo reactivar ${fila.nombre}` : `No se pudo desactivar ${fila.nombre}` });
      setBaja(null);
    } finally {
      setProcesando(false);
    }
  };

  // Paginado en el navegador (estándar de tablas): la fila recién guardada abre su página.
  const pagina0 = usePaginaLocal(filas, resaltado, (fila) => fila.codigo);


  return (
    <section className="app-page-shell">
      <HeaderPage
        kicker="Administración"
        titulo="Formularios del cuadro"
        subtitulo="Tipos de operativo que se registran en el cuadro: su color, dueño, áreas de personal y cómo se comportan al registrar."
      />

      {avisoPagina && (
        <Alert
          variante={avisoPagina.variante}
          titulo="No se pudieron cargar los formularios"
          accion={{ texto: "Reintentar", onClick: () => void cargar() }}
        >
          {avisoPagina.texto}
        </Alert>
      )}

      {/* Solo mientras haya algún vigente sin áreas: al darle áreas al último, el aviso se va. */}
      {!cargando && sinAreas.length > 0 && (
        <div data-aviso-sin-areas>
          <Alert
            variante="warning"
            accion={{
              texto: "Ver solo esos",
              // Activa «Solo sin áreas» y vuelve a la página 1, cambie o no el total de filas.
              onClick: () => {
                setSoloSinAreas(true);
                pagina0.irA(0);
              },
            }}
          >
            <b>
              {sinAreas.length === 1
                ? "1 formulario sin áreas de personal"
                : `${sinAreas.length} formularios sin áreas de personal`}
            </b>{" "}
            ({sinAreas.map((uno) => `${uno.numero}. ${uno.nombre}`).join(", ")}): al registrar no
            ofrecen personal
          </Alert>
        </div>
      )}

      <DataPanel
        etiqueta="Formularios"
        titulo="Formularios"
        buscador={{
          valor: busqueda,
          onCambio: setBusqueda,
          placeholder: "Buscar por número, código o nombre…",
          etiqueta: "Buscar por número, código o nombre",
        }}
        acciones={
          <Button
            variante="primary"
            deshabilitado={cargando || procesando}
            onClick={() => abrir("nuevo")}
          >
            + Nuevo formulario
          </Button>
        }
        filtros={
          <FilterBar
            hayFiltros={vigencia !== "vigentes" || busqueda !== "" || soloSinAreas}
            onLimpiar={() => {
              setVigencia("vigentes");
              setBusqueda("");
              setSoloSinAreas(false);
            }}
          >
            <SegmentedControl
              id="filtro-vigencia-formularios"
              etiqueta="Estado"
              etiquetaOculta
              opciones={OPCIONES_VIGENCIA}
              valor={vigencia}
              onCambiar={(valor) => {
                setVigencia(valor as FiltroVigencia);
              }}
            />
            <Checkbox
              etiqueta="Solo sin áreas"
              checked={soloSinAreas}
              onChange={(evento) => setSoloSinAreas(evento.target.checked)}
            />
          </FilterBar>
        }
        nota={NOTA_PIE}
      >
        {cargando ? (
          <Skeleton filas={5} etiqueta="Cargando formularios" />
        ) : (
          <>
            <TablaFormularios
              filas={pagina0.filas}
              procesando={procesando}
              resaltado={resaltado}
              mensajeVacio={
                busqueda.trim()
                  ? "Ningún formulario coincide con la búsqueda."
                  : soloSinAreas
                    ? "Ningún formulario de este filtro está sin áreas."
                  : vigencia === "inactivos"
                    ? "No hay formularios inactivos."
                    : "Todavía no hay formularios."
              }
              onEditar={(fila) => abrir(fila)}
              onDesactivar={(fila) => setBaja(fila)}
              onReactivar={(fila) => void cambiarActivo(fila, true)}
              onCambiarAreas={abrirAreas}
            />
            <Pagination
              pagina={pagina0.pagina}
              tamano={pagina0.tamano}
              total={pagina0.total}
              onPagina={pagina0.irA}
              onTamano={pagina0.cambiarTamano}
              ocultarSinRegistros
              etiqueta="formularios"
            />
          </>
        )}
      </DataPanel>

      {edicion !== null && (
        <DrawerFormulario
          key={apertura}
          abierto
          fila={edicion === "nuevo" ? null : edicion}
          formularios={formularios}
          paleta={paleta}
          numeroSugerido={numeroLibre(formularios)}
          personasPorArea={personasPorArea}
          guardando={procesando}
          errorServidor={errorDrawer}
          onGuardar={(valores, idOperativo) => void guardar(valores, idOperativo)}
          onCerrar={cerrarDrawer}
        />
      )}

      {/* El selector de áreas, junto al botón de la fila que lo abrió. */}
      <AreasAdmitidasSelector
        modo="popover"
        ancla={anclaAreas}
        abierto={areasDe !== null}
        clave={areasDe?.fila.codigo}
        onCerrar={() => setAreasDe(null)}
        kicker={areasDe ? `Formulario ${areasDe.fila.numero} · ${areasDe.fila.nombre}` : undefined}
        guardadas={areasDe ? (areasDe.datos?.areas.map((una) => una.area) ?? areasDe.fila.areas) : []}
        compartidas={areasDe?.datos?.areas.filter((una) => una.esCompartida).map((una) => una.area)}
        personasPorArea={areasDe?.datos?.personasPorArea ?? personasPorArea}
        procesando={guardandoAreas}
        onGuardar={(areas) => void guardarAreas(areas)}
        enlace={
          areasDe ? (
            <Button
              variante="ghost"
              tamano="sm"
              onClick={() => irACatalogos(areasDe.fila.codigo)}
              data-ver-en-catalogos
            >
              Ver en Catálogos del cuadro ›
            </Button>
          ) : undefined
        }
      />

      {/* Si el servidor rechaza la baja, el error queda en este mismo modal. */}
      <ConfirmDialog
        abierto={baja !== null}
        variante="peligro"
        titulo={baja ? `¿Desactivar ${baja.numero}. ${baja.nombre}?` : ""}
        mensaje="Dejará de aparecer en el registro de operativos. Los cuadros anteriores se siguen leyendo y puede reactivarlo después."
        textoPrincipal="Sí, desactivar"
        tituloError="No se pudo desactivar"
        onPrincipal={() => (baja ? aplicarActivo(baja, false) : undefined)}
        onSecundario={() => setBaja(null)}
      />

    </section>
  );
};

export default AdminFormulariosPage;

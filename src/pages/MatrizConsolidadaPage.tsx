/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Matriz consolidada
 * Archivo: MatrizConsolidadaPage.tsx
 * Responsabilidad: Pantalla P-04. Revisar la jornada completa, exportarla y cerrarla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES LA PANTALLA QUE ORIGINÓ EL ENCARGO, VISTA DEL REVÉS.
 *
 * El cuadro completo circulaba por WhatsApp y los intervenidos se anticipaban al
 * operativo. La vista consolidada existe, pero **solo para la Dirección** (RN-48): ningún
 * perfil departamental monta este componente, y tampoco la DAF, que ve los nueve
 * formularios pero únicamente para asignar transporte.
 *
 * La protección es doble y ninguna de las dos sustituye a la otra: `RutaProtegida` impide
 * entrar por URL y `@Roles(DIRECTOR)` en `/matriz` impide obtener los datos. Si alguna vez
 * discrepan, manda el servidor.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * CERRAR EL CUADRO ES IRREVERSIBLE EN LA PRÁCTICA, aunque exista `reabrir`: el cierre
 * habilita la emisión de órdenes de servicio, y una orden emitida ya salió del sistema.
 * Por eso pasa por una confirmación (`ConfirmDialog`) y por eso el aviso enumera lo que la Dirección está
 * firmando: cuántos operativos, cuántas alertas y cuántos formularios quedaron sin cargar.
 *
 * REABRIR (2026-10-08). El endpoint existía desde el inicio y ninguna pantalla lo llamaba: la
 * Dirección no tenía cómo deshacer un cierre. Con el cuadro cerrado, quien tiene
 * `cuadro:cerrar-reabrir` ve «Reabrir cuadro» en lugar del botón apagado. El cuadro vuelve a
 * APROBADO —la única marcha atrás de INV-03— y la confirmación dice lo que NO hace: no abre la
 * carga de los departamentos ni de la DAF (siguen sus ventanas) y no recoge las órdenes ya
 * emitidas. Lo que sí vuelve a admitir son los adicionales, que no dependen de la ventana.
 *
 * PLANTILLA VISUAL (2026-10-24). El encabezado es `EncabezadoPagina`: el antetítulo es el módulo y
 * el perfil de la sesión va como chip (decía «Dirección» fijo); los chips —código · fecha en
 * palabras · semana · estado, y después operativos, alertas y flota— suben al encabezado, con la
 * «Fecha del cuadro» a la derecha. La tabla va en `PanelTabla`: «Exportar PDF», «Exportar Excel» y «Cerrar /
 * Reabrir cuadro» siguen en la cabecera azul (las variantes de barra las pone el panel), el filtro
 * de formulario baja a la barra blanca y la leyenda, a la nota del pie.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `HeaderPage` (chips con `Badge`, el estado con
 * `StatusBadge`, la fecha en `Field` + `Input`), `DataPanel` con la tabla en `TableShell`, avisos en
 * `Alert`, botones del DS (un solo `primary`: «Aprobar cuadro», o el PDF firmado) y la reapertura en
 * `ConfirmDialog`. La hora de la firma se muestra en 12 horas («14/11/2026 8:05 AM»).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import FiltroFormulario, {
  TODOS_LOS_FORMULARIOS,
} from "../components/matriz/FiltroFormulario.tsx";
import ModalAprobarCuadro from "../components/matriz/ModalAprobarCuadro.tsx";
import TablaMatriz from "../components/matriz/TablaMatriz.tsx";
import Alert from "../components/ui/Alert.tsx";
import Badge from "../components/ui/Badge.tsx";
import Button from "../components/ui/Button.tsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.tsx";
import DataPanel from "../components/ui/DataPanel.tsx";
import FilterBar from "../components/ui/FilterBar.tsx";
import Field from "../components/ui/Field.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import JornadaStatusPanel, { ChipPendientes } from "../components/ui/JornadaStatusPanel.tsx";
import Pagination from "../components/ui/Pagination.tsx";
import Input from "../components/ui/Input.tsx";
import StatusBadge from "../components/ui/StatusBadge.tsx";
import { rolUser } from "../config/env.ts";
import { usePermiso, useTieneRol } from "../hooks/usePermiso.ts";
import { usePanelEstadoPlegado } from "../hooks/useJornadaAlertas.ts";
import { usePaginaDeSecciones } from "../hooks/usePaginaDeSecciones.ts";
import { useRolesDeSesion } from "../hooks/useRolesDeSesion.ts";
import { useUser } from "../hooks/useUser.ts";
import { ROLES_REQUERIDOS } from "../config/routes.tsx";
import {
  nombreEstadoCuadro,
  type CuadroAprobadoFirmado,
  type FirmaDelCuadro,
} from "../interfaces/CuadroDiario.ts";
import type { Matriz } from "../interfaces/Documento.ts";
import { CuadroDiarioService } from "../services/cuadroDiario.service.ts";
import { DocumentoService } from "../services/documento.service.ts";
import { fechaHoraCorta } from "../utils/aprobacionCuadro.util.ts";
import { descargarArchivo } from "../utils/banner.util.ts";
import { desplazarHasta } from "../utils/desplazamiento.util.ts";
import { pendientesDeMatriz } from "../utils/pendientesMatriz.util.ts";
import { presentarError, varianteDeAviso, type AvisoTexto } from "../utils/errorApi.util.ts";
import { fechaDeJornadaPorDefecto } from "../utils/jornada.util.ts";
import { fechaEnPalabras } from "../utils/texto.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";

/** El chip «Perfil: …»: la matriz es de la Dirección (constante de módulo, no un arreglo por pintado). */
const ROLES_DE_LA_MATRIZ = [rolUser.rolDirector] as const;

const MatrizConsolidadaPage = () => {
  /**
   * LA JORNADA QUE SE PROPONE ES LA DE MAÑANA, no la de hoy. RN-01.
   *
   * La Dirección consolida la víspera lo que se ejecutará al día siguiente, así que la
   * matriz que viene a mirar es la que se está armando. Para revisar una jornada ya
   * ejecutada se retrocede con el selector, que sigue admitiendo cualquier fecha.
   */
  const [fecha, setFecha] = useState(() => fechaDeJornadaPorDefecto());

  const [matriz, setMatriz] = useState<Matriz | null>(null);
  const [cargando, setCargando] = useState(true);
  const [sinJornada, setSinJornada] = useState(false);

  const [formulario, setFormulario] = useState(TODOS_LOS_FORMULARIOS);
  // Qué formato se está descargando: el botón de ese formato muestra «Exportando…».
  const [exportando, setExportando] = useState<"pdf" | "xlsx" | null>(null);
  // «Aprobar cuadro» (2026-11-14; reemplaza a «Cerrar cuadro»): el modal y la firma vigente.
  const [aprobando, setAprobando] = useState(false);
  const [firma, setFirma] = useState<FirmaDelCuadro | null>(null);
  const [confirmandoReapertura, setConfirmandoReapertura] = useState(false);
  const [reabriendo, setReabriendo] = useState(false);
  const puedeReabrir = usePermiso("cuadro:cerrar-reabrir");
  const { rolDePantalla } = useRolesDeSesion();
  // «Ver órdenes» solo a quien abre esa pantalla: el permiso Y el rol que exige la ruta.
  const navegar = useNavigate();
  const { user } = useUser();
  const conPermisoOrdenes = usePermiso("ordenes:gestionar");
  const conRolOrdenes = useTieneRol(ROLES_REQUERIDOS["cuadro/ordenes"]);
  const puedeVerOrdenes = conPermisoOrdenes && conRolOrdenes;

  /** Solo el error de CARGA de la matriz; los de las acciones son mensajes estándar. */
  const [aviso, setAviso] = useState<AvisoTexto | null>(null);
  /** Cerrar o reabrir se confirma con un aviso breve (antes, `ModalExito`): la cabecera ya dice el estado. */

  const cargar = useCallback(async () => {
    setCargando(true);
    setSinJornada(false);

    try {
      // La firma vigente del cuadro (2026-11-14). Si no se puede leer, se trata como sin firma.
      // Va ANTES que la matriz (2026-11-23): el resumen pone el estado al día con las ventanas, y
      // así el encabezado ya no dice «Borrador» cuando las ventanas cerraron.
      const firmaVigente = await CuadroDiarioService.resumenAprobacion(fecha)
        .then((resumen) => resumen.firma)
        .catch(() => null);
      setMatriz(await DocumentoService.consultarMatriz(fecha));
      setAviso(null);
      setFirma(firmaVigente);
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setMatriz(null);

      // Un 404 es una jornada que nadie abrió, no una avería del sistema.
      if (error.estado === 404) {
        setSinJornada(true);
      } else {
        setAviso({ texto: error.mensaje, variante: varianteDeAviso(error.trato) });
      }
    } finally {
      setCargando(false);
    }
  }, [fecha]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const secciones = useMemo(() => {
    if (!matriz) return [];
    if (formulario === TODOS_LOS_FORMULARIOS) return matriz.secciones;

    return matriz.secciones.filter(
      (seccion) => seccion.codigo === formulario,
    );
  }, [matriz, formulario]);

  // DS v4 (D2): la matriz conserva su cabecera fija y pagina por fila; la franja se repite.
  const { visibles: seccionesDeLaPagina, paginacion } = usePaginaDeSecciones(secciones, `${fecha}|${formulario}`);

  const exportar = useCallback(async (formato: "pdf" | "xlsx") => {
    setExportando(formato);

    try {
      // El Excel respeta el filtro de formulario (2026-11-12) y se llama como el servidor lo
      // nombra: «Matriz_Consolidada_<orden de trabajo>.xlsx». El PDF sigue completo.
      const documento = await DocumentoService.exportarMatriz(fecha, formato, formulario);
      descargarArchivo(
        documento,
        formato === "xlsx" && matriz
          ? `Matriz_Consolidada_${matriz.cabecera.ordenTrabajo}.xlsx`
          : `matriz-consolidada-${fecha}.${formato}`,
      );
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo exportar la matriz" });
    } finally {
      setExportando(null);
    }
  }, [fecha, formulario, matriz]);

  /**
   * Aprobado y firmado (2026-11-23, prototipo «Aprobar cuadro»): el MISMO modal pasa a «firmado» con
   * «Descargar PDF firmado» e «Ir a Órdenes de servicio →»; la página solo guarda la firma y relee la
   * matriz detrás (el cuadro queda cerrado y la edición bloqueada).
   */
  const alAprobar = useCallback(
    async ({ firma: firmaNueva }: CuadroAprobadoFirmado) => {
      setFirma(firmaNueva);
      await cargar();
    },
    [cargar],
  );

  const reabrir = useCallback(async () => {
    setReabriendo(true);

    try {
      const cuadro = await CuadroDiarioService.reabrir(fecha);
      setConfirmandoReapertura(false);
      toast.exito(
        `Cuadro ${cuadro.ordenTrabajo} reabierto: la firma quedó anulada. Vuelva a aprobarlo y firmarlo cuando termine los cambios.`,
      );
      await cargar();
      // Si falla, lanza: el error queda en el modal de la confirmación.
    } finally {
      setReabriendo(false);
    }
  }, [fecha, cargar]);

  const cabecera = matriz?.cabecera;
  const cerrado = cabecera?.estado === "CERRADO";
  // Un cuadro cerrado antes del 2026-11-14 no tiene firma: se dice, no se hace pasar por firmado.
  const estado = !cabecera
    ? null
    : cerrado && !firma
      ? "Cerrado (sin firma)"
      : nombreEstadoCuadro[cabecera.estado];
  const sinOperativos = (cabecera?.totalOperativos ?? 0) === 0;

  // DS v4 (2026-12-11): los avisos de la Matriz van en el panel «Estado de la jornada», no en franjas;
  // con algo pendiente arranca abierto (la Dirección no envía: lo que espera a otros es lo que mira).
  const pendientes = useMemo(
    () => pendientesDeMatriz({ sinJornada, fecha, cabecera: cabecera ?? null }),
    [sinJornada, fecha, cabecera],
  );
  const refPanelEstado = useRef<HTMLElement>(null);
  const panelEstado = usePanelEstadoPlegado(user?.userid, pendientes.length > 0, "matriz");
  const irAlPanelEstado = () => {
    panelEstado.desplegar();
    window.requestAnimationFrame(() => {
      desplazarHasta(refPanelEstado.current);
      refPanelEstado.current?.focus({ preventScroll: true });
    });
  };

  return (
    <section className="app-page-shell">
      {/* El chip «Perfil» dice quién mira. En un sistema cuyo encargo nació del aislamiento
          de la información, esa línea no es adorno. */}
      <HeaderPage
        kicker="Cuadro de Colores"
        titulo="Matriz Consolidada del Día"
        subtitulo="El compilado de los nueve formularios. Solo Dirección ve el compilado completo."
        perfil={rolDePantalla(ROLES_DE_LA_MATRIZ)}
        chips={
          cabecera && (
            <>
              <Badge variante="ghost">{cabecera.ordenTrabajo}</Badge>
              <Badge variante="ghost">{fechaEnPalabras(cabecera.fecha)}</Badge>
              <Badge variante="ghost">
                Semana {cabecera.nroSemana} de {cabecera.anioSemana}
              </Badge>
              {/* El estado lleva color **y** palabra (regla 6). Firmado: con la fecha de la firma. */}
              {firma ? (
                <span data-cuadro-firmado>
                  <Badge variante="success">
                    ✓ Aprobado y firmado · {fechaHoraCorta(firma.firmadoEn)}
                  </Badge>
                </span>
              ) : (
                <StatusBadge estado={estado ?? ""} />
              )}
              <Badge variante="ghost">{cabecera.totalOperativos} operativos</Badge>
              <ChipPendientes pendientes={pendientes} onIrAlPanel={irAlPanelEstado} />
            </>
          )
        }
        acciones={
          <Field etiqueta="Fecha del cuadro" htmlFor="fechaMatriz">
            <Input
              type="date"
              compacto
              value={fecha}
              onChange={(evento) => {
                setFecha(evento.target.value);
                setFormulario(TODOS_LOS_FORMULARIOS);
              }}
            />
          </Field>
        }
      />

      {/* RN-53. Lo que falta se dice arriba, en el panel, no solo dentro de cada sección. */}
      {(cabecera || sinJornada) && (
        <JornadaStatusPanel
          ref={refPanelEstado}
          pendientes={pendientes}
          plegado={panelEstado.plegado}
          onAlternar={panelEstado.alternar}
          filtroActivo={null}
          onVer={() => undefined}
        />
      )}

      {aviso && (
        <Alert
          variante={aviso.variante}
          titulo="No se pudo cargar la matriz"
          accion={{ texto: "Reintentar", onClick: () => void cargar() }}
        >
          {aviso.texto}
        </Alert>
      )}

      <DataPanel
        titulo="Matriz consolidada"
        acciones={
          <>
            {/* Firmado, el PDF es el guardado (el servidor no lo regenera); antes, la vista previa. */}
            <Button
              variante={firma ? "primary" : "outline"}
              onClick={() => void exportar("pdf")}
              cargando={exportando === "pdf"}
              deshabilitado={!matriz || exportando !== null}
              motivoDeshabilitado={
                !firma && sinOperativos ? "No hay operativos que exportar en esta jornada." : null
              }
              title={
                firma
                  ? "El PDF aprobado y firmado por la Dirección, tal como se guardó."
                  : "Vista previa con la marca «BORRADOR · SIN FIRMA»."
              }
            >
              {exportando === "pdf"
                ? "Exportando…"
                : firma
                  ? "Descargar PDF firmado"
                  : "Exportar PDF"}
            </Button>

            <Button
              variante="outline"
              onClick={() => void exportar("xlsx")}
              cargando={exportando === "xlsx"}
              deshabilitado={!matriz || exportando !== null}
              motivoDeshabilitado={
                sinOperativos ? "No hay operativos que exportar en esta jornada." : null
              }
              title="Resumen, matriz y datos para filtrar; respeta el formulario filtrado."
            >
              {exportando === "xlsx" ? "Exportando…" : "Exportar Excel"}
            </Button>

            {cerrado && puedeReabrir ? (
              <Button
                variante="outline"
                onClick={() => setConfirmandoReapertura(true)}
                cargando={reabriendo}
                title="Devuelve el cuadro a «Listo para aprobar» y anula la firma."
              >
                {reabriendo ? "Reabriendo…" : "Reabrir cuadro"}
              </Button>
            ) : (
              /* Un solo primario: con el cuadro firmado, el principal es el PDF firmado. */
              <Button
                variante={firma ? "outline" : "primary"}
                onClick={() => setAprobando(true)}
                deshabilitado={!matriz || !puedeReabrir}
                motivoDeshabilitado={
                  !puedeReabrir ? "Solo la Dirección aprueba el cuadro." : null
                }
                title="Aprueba el cuadro con su firma electrónica y habilita la emisión de órdenes de servicio."
              >
                Aprobar cuadro
              </Button>
            )}
          </>
        }
        filtros={
          matriz && (
            <FilterBar
              hayFiltros={formulario !== TODOS_LOS_FORMULARIOS}
              onLimpiar={() => setFormulario(TODOS_LOS_FORMULARIOS)}
            >
              <FiltroFormulario
                secciones={matriz.secciones}
                seleccionado={formulario}
                onSeleccionar={setFormulario}
              />
            </FilterBar>
          )
        }
        /* Regla 6: la leyenda traduce a palabras lo que el color señala. */
        nota="Las celdas en Amarillo de Alerta indican asignación logística pendiente; el borde marcado señala un vehículo obligatorio sin conductor. Todas llevan el motivo en el texto emergente."
      >
        <TablaMatriz
          secciones={seccionesDeLaPagina}
          cargando={cargando}
          mensajeVacio={
            cargando
              ? "Cargando la matriz…"
              : sinJornada
                ? "Sin jornada abierta para esta fecha."
                : "No hay formularios que mostrar con el filtro aplicado."
          }
        />
        {secciones.length > 0 && <Pagination {...paginacion} etiquetaNavegacion="Paginación de la matriz" />}
      </DataPanel>

      <ModalAprobarCuadro
        abierto={aprobando}
        fecha={fecha}
        ordenTrabajo={cabecera?.ordenTrabajo ?? fecha}
        firmante={{
          nombre: user?.usuFullName ?? "",
          rol: rolDePantalla(ROLES_DE_LA_MATRIZ),
        }}
        puedeIrAOrdenes={puedeVerOrdenes}
        onCerrar={() => setAprobando(false)}
        onFirmado={(resultado) => void alAprobar(resultado)}
        onIrAOrdenes={() => {
          setAprobando(false);
          navegar(`/home/cuadro/ordenes?fecha=${fecha}`);
        }}
        onResumen={(resumen) => {
          // El modal leyó el estado al día: si el encabezado dice otro, se relee la matriz.
          if (cabecera && resumen.estadoCuadro !== cabecera.estado) void cargar();
        }}
      />

      <ConfirmDialog
        abierto={confirmandoReapertura}
        variante="advertencia"
        titulo="¿Reabrir el cuadro del día?"
        mensaje={
          cabecera
            ? `${cabecera.ordenTrabajo} volverá a «Listo para aprobar» y su firma quedará anulada (se conserva en el historial). Se podrán registrar operativos adicionales; la carga de los departamentos y la asignación de transporte siguen sujetas a sus ventanas. Las órdenes de servicio ya emitidas no se anulan. Cuando termine, vuelva a aprobarlo y firmarlo desde esta pantalla.`
            : ""
        }
        textoPrincipal="Sí, reabrir"
        tituloError="No se pudo reabrir el cuadro"
        onPrincipal={reabrir}
        onSecundario={() => setConfirmandoReapertura(false)}
      />
    </section>
  );
};

export default MatrizConsolidadaPage;

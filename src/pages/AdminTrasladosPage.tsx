/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Traslados entre zonales
 * Archivo: AdminTrasladosPage.tsx
 * Responsabilidad: Pantalla M-37. Minutos de traslado de una zonal a otra (origen × destino).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Es lo que la planificación usa para saber si un conductor llega de un operativo al siguiente. Una
 * celda sin tiempo propio usa la regla general (misma zonal, mismo sector u otro sector). Se guarda en
 * bloque: «Guardar cambios (N)» envía solo los pares tocados (`null` devuelve el par a la regla).
 * Permiso `flota:administrar`, el mismo en la ruta y en el menú (regla 4).
 *
 * AVISO DE IMPACTO ANTES DE GUARDAR (2026-10-20): se pregunta al servidor qué asignaciones dejarían de
 * llegar; con alguna, `MensajeModal` con la lista y [Guardar igual]. Con algo sin guardar, salir de
 * la pantalla pregunta (`useAvisoAlSalir`).
 *
 * PROTOTIPO DE TRASLADOS (2026-11-24, `transporte-backend/docs/PLAN-traslados-zonales-prototipo.md`):
 *   · Matriz cuadrada (filas y columnas de la misma lista, sin DMQ), agrupada por sector —Base,
 *     Norte, Centro, Sur, Valle— con su encabezado y línea divisoria; encabezado y primera columna
 *     fijos; nombres sin «Zonal».
 *   · Mapa de calor en los tiempos propios (≤ 30 verde, 31–60 amarillo, 61–90 naranja, > 90 rojo);
 *     regla general punteada y gris; diagonal sombreada y fija; ↺ solo al pasar y con valor propio;
 *     punto violeta si ida ≠ vuelta; ▲ si hay una ruta más corta por otra zonal.
 *   · La celda se confirma al salir (o con Enter): entero de 5 a 240, si no, aviso y se descarta.
 *     «Aplicar también al regreso (B→A)» activo por omisión: la inversa parpadea.
 *   · «Completar con el tiempo de regreso», «Pares sin tiempo propio: N» (resalta), «Restablecer
 *     todo…» con su modal, la base Matriz (propuesta precargada y «Confirmar zonal») y la nota de DMQ
 *     con los puntos de encuentro sin zonal. La hora pico queda pendiente del negocio (D6).
 */

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import AvisoEnLinea from "../components/common/AvisoEnLinea.tsx";
import Boton from "../components/common/Boton.tsx";
import EncabezadoPagina from "../components/common/EncabezadoPagina.tsx";
import MensajeModal from "../components/common/MensajeModal.tsx";
import PanelTabla from "../components/common/PanelTabla.tsx";
import { useAvisoAlSalir } from "../hooks/useAvisoAlSalir.ts";
import {
  TrasladosService,
  type ImpactoTraslados,
  type MatrizTraslados,
  type ParTraslado,
  type ZonalTraslado,
} from "../services/traslados.service.ts";
import { avisoDeFallo, type AvisoTexto } from "../utils/errorApi.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";
import {
  MINUTOS_MAXIMO,
  MINUTOS_MINIMO,
  NOMBRE_GRUPO,
  clavePar,
  completarConRegreso,
  esMinutoValido,
  grupoDe,
  nivelDeCalor,
  nombreCorto,
  ordenarPorGrupo,
  propuestaDeLaBase,
  rutaAlternativa,
} from "../utils/matrizTraslados.util.ts";
import { textoParAfectado, textoRangoImpacto } from "../utils/traslados.util.ts";

/** Cuántas asignaciones afectadas se listan en el aviso; el resto, «y N más». */
const MAX_AFECTADAS_EN_AVISO = 10;

/** Cuánto parpadea la celda inversa al copiarse (ms). */
const MS_DESTELLO = 1300;

const CLASE_CALOR: Record<1 | 2 | 3 | 4, string> = {
  1: "bg-[var(--app-calor-1)]",
  2: "bg-[var(--app-calor-2)]",
  3: "bg-[var(--app-calor-3)]",
  4: "bg-[var(--app-calor-4)]",
};

const nombreSector = (sector: string | null): string =>
  sector ? (NOMBRE_GRUPO[sector] ?? sector) : "Sin sector";

/** La celda que se está escribiendo: su texto vive aquí hasta confirmarla. */
type EnEdicion = { par: string; texto: string } | null;

const AdminTrasladosPage = () => {
  /** «Aplicar también al regreso (B→A)», activo por omisión (2026-11-24). */
  const [simetrico, setSimetrico] = useState(true);
  const [matriz, setMatriz] = useState<MatrizTraslados | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  /** Lo confirmado y aún no guardado, por par «origen-destino» («» = regla general). */
  const [borrador, setBorrador] = useState<Record<string, string>>({});
  const [enEdicion, setEnEdicion] = useState<EnEdicion>(null);
  const [destello, setDestello] = useState<string | null>(null);
  const [resaltarSinTiempo, setResaltarSinTiempo] = useState(false);
  const [confirmandoRestablecer, setConfirmandoRestablecer] = useState(false);
  /** Cuántos tiempos de la base se precargaron como propuesta (el aviso se ve mientras > 0). */
  const [propuestaPrecargada, setPropuestaPrecargada] = useState(0);
  const propuestaHecha = useRef(false);
  const [aviso, setAviso] = useState<AvisoTexto | null>(null);
  const [porConfirmar, setPorConfirmar] = useState<{
    pares: ParTraslado[];
    impacto: ImpactoTraslados | null;
  } | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setMatriz(await TrasladosService.obtener());
      setAviso(null);
    } catch (fallo: unknown) {
      setAviso(avisoDeFallo(fallo));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    if (!destello) return;
    const espera = window.setTimeout(() => setDestello(null), MS_DESTELLO);
    return () => window.clearTimeout(espera);
  }, [destello]);

  /** Lo guardado en el servidor, como texto («» = regla general). */
  const guardados = useMemo(() => {
    const mapa: Record<string, string> = {};
    for (const par of matriz?.pares ?? []) {
      mapa[clavePar(par.zonalOrigenId, par.zonalDestinoId)] =
        par.minutos === null ? "" : String(par.minutos);
    }
    return mapa;
  }, [matriz]);

  // DMQ (todo el distrito) no tiene traslados propios: fuera de filas y columnas, la MISMA lista.
  const zonales = useMemo(
    () => ordenarPorGrupo((matriz?.zonales ?? []).filter((zonal) => !zonal.esTodoElDistrito)),
    [matriz],
  );
  const porId = useMemo(() => new Map(zonales.map((zonal) => [zonal.id, zonal])), [zonales]);

  /*
    LA PROPUESTA DE LA BASE (D2): al llegar la matriz, los pares de la base sin tiempo propio entran
    al borrador con los valores del pedido. Son cambios sin guardar: la DAF los revisa y guarda.
  */
  useEffect(() => {
    if (!matriz || propuestaHecha.current) return;
    propuestaHecha.current = true;
    const propuesta = propuestaDeLaBase(
      zonales,
      (o, d) => (guardados[clavePar(o, d)] ?? "").trim() !== "",
    );
    const cuantos = Object.keys(propuesta).length;
    if (cuantos === 0) return;
    setBorrador((previo) => ({ ...propuesta, ...previo }));
    setPropuestaPrecargada(cuantos);
  }, [matriz, zonales, guardados]);

  const valorDe = useCallback(
    (origen: number, destino: number): string =>
      borrador[clavePar(origen, destino)] ?? guardados[clavePar(origen, destino)] ?? "",
    [borrador, guardados],
  );
  const propioDe = useCallback(
    (origen: number, destino: number): number | null => {
      const texto = valorDe(origen, destino).trim();
      return texto === "" ? null : Number(texto);
    },
    [valorDe],
  );

  /** Los pares que difieren de lo guardado. */
  const cambiados = useMemo(
    () =>
      Object.entries(borrador).filter(
        ([par, texto]) => texto.trim() !== (guardados[par] ?? ""),
      ),
    [borrador, guardados],
  );
  const modificados = useMemo(() => new Set(cambiados.map(([par]) => par)), [cambiados]);
  useAvisoAlSalir(cambiados.length > 0);

  /** Lo que la regla general daría para un par. */
  const reglaPara = (origen: ZonalTraslado, destino: ZonalTraslado): number => {
    const regla = matriz?.reglaGeneral ?? { mismaZona: 15, mismoSector: 30, otroSector: 60 };
    if (origen.id === destino.id) return regla.mismaZona;
    if (origen.sector && origen.sector === destino.sector) return regla.mismoSector;
    return regla.otroSector;
  };

  /** Los pares (fuera de la diagonal) sin tiempo propio. */
  const sinTiempoPropio = useMemo(() => {
    const pares: string[] = [];
    for (const a of zonales)
      for (const b of zonales)
        if (a.id !== b.id && valorDe(a.id, b.id).trim() === "") pares.push(clavePar(a.id, b.id));
    return pares;
  }, [zonales, valorDe]);
  const base = zonales.find((zonal) => zonal.esBase) ?? null;
  const baseEnRegla = base
    ? sinTiempoPropio.filter((par) => par.split("-").map(Number).includes(base.id)).length
    : 0;

  /** Escribe un par confirmado y, con «aplicar al regreso», su inverso (que parpadea). */
  const fijar = (origen: number, destino: number, texto: string) => {
    setBorrador((previo) => ({
      ...previo,
      [clavePar(origen, destino)]: texto,
      ...(simetrico && origen !== destino ? { [clavePar(destino, origen)]: texto } : {}),
    }));
    if (simetrico && origen !== destino) setDestello(clavePar(destino, origen));
  };

  /** Confirma la celda en edición: vacía = regla general; 5–240 = propio; otro valor se descarta. */
  const confirmarCelda = () => {
    if (!enEdicion) return;
    const { par, texto } = enEdicion;
    setEnEdicion(null);
    const [origen, destino] = par.split("-").map(Number);
    const limpio = texto.trim();
    if (limpio === valorDe(origen, destino).trim()) return;
    if (limpio === "") {
      fijar(origen, destino, "");
      return;
    }
    if (!esMinutoValido(limpio)) {
      toast.advertencia(`Ingrese entre ${MINUTOS_MINIMO} y ${MINUTOS_MAXIMO} minutos`);
      return;
    }
    fijar(origen, destino, String(Number(limpio)));
  };

  const completarRegreso = () => {
    const llenos = completarConRegreso(zonales, valorDe);
    const cuantos = Object.keys(llenos).length;
    setBorrador((previo) => ({ ...previo, ...llenos }));
    toast.exito(
      cuantos === 1
        ? "1 tiempo completado con el regreso · revise y guarde"
        : `${cuantos} tiempos completados con el regreso · revise y guarde`,
    );
  };
  const pendientesDeRegreso = Object.keys(completarConRegreso(zonales, valorDe)).length;

  /** Todas las celdas con minutos propios (guardados o confirmados). */
  const personalizadas = Object.keys({ ...guardados, ...borrador }).filter(
    (par) => (borrador[par] ?? guardados[par] ?? "").trim() !== "",
  );

  const restablecerTodo = () => {
    setBorrador((previo) => {
      const siguiente = { ...previo };
      for (const par of personalizadas) siguiente[par] = "";
      return siguiente;
    });
    setConfirmandoRestablecer(false);
    toast.info("Restablecido · aún sin guardar");
  };

  /** Guarda de verdad. Lanza si el servidor rechaza: quien la llama decide dónde se dice. */
  const aplicar = async (pares: ParTraslado[]) => {
    const { guardados: cuantos } = await TrasladosService.guardar(pares);
    setBorrador({});
    setPorConfirmar(null);
    setPropuestaPrecargada(0);
    toast.exito(cuantos === 1 ? "Se guardó 1 traslado" : `Se guardaron ${cuantos} traslados`);
    await cargar();
  };

  const guardar = async () => {
    if (cambiados.length === 0) return;
    const pares: ParTraslado[] = cambiados.map(([par, texto]) => {
      const [origen, destino] = par.split("-").map(Number);
      return {
        zonalOrigenId: origen,
        zonalDestinoId: destino,
        minutos: texto.trim() === "" ? null : Number(texto.trim()),
      };
    });

    setGuardando(true);
    try {
      let impacto: ImpactoTraslados | null;
      try {
        impacto = await TrasladosService.verificarImpacto(pares);
      } catch {
        impacto = null;
      }
      if (impacto === null || impacto.afectadas > 0) {
        setPorConfirmar({ pares, impacto });
        return;
      }
      await aplicar(pares);
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudieron guardar los traslados" });
    } finally {
      setGuardando(false);
    }
  };

  const confirmarBase = async () => {
    try {
      await TrasladosService.confirmarBase();
      toast.exito("Zonal de la base confirmada");
      await cargar();
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo confirmar la zonal" });
    }
  };

  const ultimoDiaAfectado = porConfirmar?.impacto
    ? porConfirmar.impacto.nuevasNoLlega.reduce(
        (ultimo, par) => (par.fecha > ultimo ? par.fecha : ultimo),
        porConfirmar.impacto.desde,
      )
    : null;

  const idsDistrito = new Set(
    (matriz?.zonales ?? []).filter((zonal) => zonal.esTodoElDistrito).map((zonal) => zonal.id),
  );
  const sinSector = (matriz?.zonalesSinSector ?? []).filter((zonal) => !idsDistrito.has(zonal.id));
  const puntosSinZonal = matriz?.puntosSinZonal ?? [];
  /** La primera zonal de cada grupo: lleva la línea divisoria y el rótulo del grupo. */
  const primeraDelGrupo = new Set(
    zonales.filter((zonal, i) => i === 0 || grupoDe(zonales[i - 1]) !== grupoDe(zonal)).map((z) => z.id),
  );
  /** Cada grupo de columnas (sector) con cuántas zonales abarca: el colSpan del encabezado. */
  const gruposDeColumnas = zonales.reduce<{ grupo: string; columnas: number }[]>((grupos, zonal) => {
    const grupo = grupoDe(zonal);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.grupo === grupo) ultimo.columnas += 1;
    else grupos.push({ grupo, columnas: 1 });
    return grupos;
  }, []);
  const divisoria = (zonal: ZonalTraslado, indice: number) =>
    primeraDelGrupo.has(zonal.id) && indice > 0 ? "border-l-2 border-base-300" : "";
  const regla = matriz?.reglaGeneral;

  return (
    <section className="app-page-shell">
      <EncabezadoPagina
        modulo="Transporte · DAF"
        titulo="Traslados entre zonales"
        subtitulo="Minutos que tarda un vehículo de una zonal (fila) a otra (columna). Con ellos la planificación sabe si un conductor llega a su siguiente operativo."
      />

      {aviso && (
        <AvisoEnLinea
          variante={aviso.variante}
          titulo="No se pudieron cargar los traslados"
          accion={
            <Boton tamano="sm" onClick={() => void cargar()}>
              Reintentar
            </Boton>
          }
        >
          {aviso.texto}
        </AvisoEnLinea>
      )}

      <PanelTabla
        titulo="Minutos de traslado"
        acciones={
          <>
            <Boton
              tamano="md"
              deshabilitado={guardando || cargando}
              motivoDeshabilitado={
                personalizadas.length === 0 ? "Todas las celdas usan ya la regla general" : null
              }
              onClick={() => setConfirmandoRestablecer(true)}
            >
              Restablecer todo…
            </Boton>
            <Boton
              variante="primario"
              onClick={() => void guardar()}
              deshabilitado={cargando || guardando}
              motivoDeshabilitado={cambiados.length === 0 ? "Sin cambios." : null}
            >
              {guardando
                ? "Guardando…"
                : cambiados.length > 0
                  ? `Guardar cambios (${cambiados.length})`
                  : "Sin cambios"}
            </Boton>
          </>
        }
        filtros={
          matriz && (
            <>
              <button
                type="button"
                aria-pressed={resaltarSinTiempo}
                onClick={() => setResaltarSinTiempo((activo) => !activo)}
                className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-badge border border-aviso-borde bg-aviso-fondo px-3 text-xs font-semibold text-aviso-texto ${
                  resaltarSinTiempo ? "ring-2 ring-primary" : ""
                }`}
              >
                Pares sin tiempo propio: {sinTiempoPropio.length}
                {resaltarSinTiempo && <span aria-hidden="true">✕</span>}
              </button>
              <label className="flex cursor-pointer items-center gap-2 text-13">
                <input
                  type="checkbox"
                  className="toggle toggle-primary toggle-sm"
                  checked={simetrico}
                  onChange={(evento) => setSimetrico(evento.target.checked)}
                />
                Aplicar también al regreso (B→A)
              </label>
              <Boton
                tamano="sm"
                motivoDeshabilitado={
                  pendientesDeRegreso === 0 ? "Ningún par vacío tiene tiempo de regreso." : null
                }
                onClick={completarRegreso}
              >
                Completar con el tiempo de regreso
              </Boton>
              <span className="ml-auto flex flex-wrap items-center gap-2 text-xs" aria-label="Leyenda">
                <span className={`rounded-control px-2 ${CLASE_CALOR[1]}`}>≤ 30 min</span>
                <span className={`rounded-control px-2 ${CLASE_CALOR[2]}`}>31–60</span>
                <span className={`rounded-control px-2 ${CLASE_CALOR[3]}`}>61–90</span>
                <span className={`rounded-control px-2 ${CLASE_CALOR[4]}`}>&gt; 90</span>
                <span className="rounded-control border border-dashed border-base-300 px-2 text-app-muted">
                  regla general
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-[var(--app-asimetria)]" aria-hidden="true" />
                  ida ≠ vuelta
                </span>
                <span>▲ ruta más corta por otra zonal</span>
              </span>
            </>
          )
        }
        nota={
          regla && (
            <>
              Sin tiempo propio se usa la regla general: misma zonal {regla.mismaZona} min · mismo
              sector {regla.mismoSector} min · otro sector {regla.otroSector} min.
            </>
          )
        }
      >
        <div className="flex flex-col gap-3 px-1 pt-1">
          {base && baseEnRegla > 0 && (
            <AvisoEnLinea variante="advertencia">
              <strong>Matriz (base de salida):</strong> {baseEnRegla}{" "}
              {baseEnRegla === 1 ? "par usa" : "pares usan"} la regla general.
            </AvisoEnLinea>
          )}
          {propuestaPrecargada > 0 && (
            <AvisoEnLinea variante="info">
              Sus {propuestaPrecargada} tiempos se precargaron como propuesta tomando como base La
              Mariscal. Revise y guarde.
            </AvisoEnLinea>
          )}
          <AvisoEnLinea variante="neutro">
            DMQ no tiene tiempos propios: se usa la zonal del punto de encuentro; si no tiene, el
            mayor tiempo desde el origen (estimado). Los garajes con zonal DMQ no se sugieren.
            {puntosSinZonal.length > 0 && (
              <details className="mt-1">
                <summary className="cursor-pointer">
                  <Link
                    to="/home/administracion/catalogos-cuadro?tab=puntos"
                    className="font-semibold text-primary no-underline hover:no-underline"
                  >
                    {puntosSinZonal.length}{" "}
                    {puntosSinZonal.length === 1
                      ? "punto de encuentro sin zonal"
                      : "puntos de encuentro sin zonal"}{" "}
                    (zonal DMQ): complételos en Catálogos › Puntos de encuentro
                  </Link>
                </summary>
                <ul className="mt-1 list-disc pl-5" aria-label="Puntos de encuentro sin zonal">
                  {puntosSinZonal.map((punto) => (
                    <li key={punto.id}>
                      {punto.nombre} <span className="text-app-muted">· {punto.formulario}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </AvisoEnLinea>

          {sinSector.length > 0 && (
            <AvisoEnLinea variante="advertencia" className="text-xs">
              Zonales sin sector: {sinSector.map((zonal) => nombreCorto(zonal.nombre)).join(", ")} —
              revíselos en{" "}
              <Link
                to="/home/administracion/catalogos-cuadro"
                className="font-semibold text-primary no-underline hover:no-underline"
              >
                Catálogos
              </Link>
              .
            </AvisoEnLinea>
          )}

          {!cargando && zonales.length === 0 ? (
            <p className="px-2 py-4 text-sm text-app-muted">No hay zonales en el catálogo del cuadro.</p>
          ) : (
            <div className="max-h-[70vh] overflow-auto rounded-card border border-base-300">
              <table className="table table-xs border-separate border-spacing-0">
                <caption className="sr-only">
                  Minutos de traslado de la zonal de la fila a la de la columna
                </caption>
                <thead>
                  <tr className="text-xs text-app-label">
                    <th
                      scope="col"
                      rowSpan={2}
                      className="sticky left-0 top-0 z-30 bg-base-100 text-left align-bottom"
                    >
                      Desde \ Hacia
                    </th>
                    {gruposDeColumnas.map((grupo, i) => (
                      <th
                        key={grupo.grupo}
                        scope="colgroup"
                        colSpan={grupo.columnas}
                        className={`sticky top-0 z-20 h-6 bg-base-100 text-center text-11 font-semibold uppercase tracking-wider text-primary ${
                          i > 0 ? "border-l-2 border-base-300" : ""
                        }`}
                      >
                        {NOMBRE_GRUPO[grupo.grupo]}
                      </th>
                    ))}
                  </tr>
                  <tr className="text-xs text-app-label">
                    {zonales.map((destino, i) => (
                      <th
                        key={destino.id}
                        scope="col"
                        className={`sticky top-6 z-20 bg-base-100 text-center align-bottom ${divisoria(destino, i)}`}
                      >
                        <span className="flex flex-col items-center leading-tight">
                          <span className="text-13 font-semibold text-app-strong">
                            {nombreCorto(destino.nombre)}
                          </span>
                          <span className="text-11 font-normal text-app-muted">
                            {nombreSector(destino.sector)}
                          </span>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {zonales.map((origen) => (
                    <Fragment key={origen.id}>
                      {primeraDelGrupo.has(origen.id) && (
                        <tr>
                          <td
                            colSpan={zonales.length + 1}
                            className="sticky left-0 bg-base-200 text-11 font-semibold uppercase tracking-wider text-app-label"
                          >
                            {NOMBRE_GRUPO[grupoDe(origen)]}
                          </td>
                        </tr>
                      )}
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 bg-base-100 text-left font-normal">
                          <span className="flex flex-col leading-tight">
                            <span className="flex items-center gap-1.5">
                              <span className="text-13 font-semibold text-app-strong">
                                {nombreCorto(origen.nombre)}
                              </span>
                              {origen.esBase && origen.confirmada === false && (
                                <span className="rounded-badge border border-aviso-borde bg-aviso-fondo px-1.5 text-11 font-semibold text-aviso-texto">
                                  confirmar zonal
                                </span>
                              )}
                            </span>
                            <span className="text-11 text-app-muted">
                              {origen.esBase
                                ? [nombreSector(origen.sector), origen.direccion?.replace(/, Quito$/, "")]
                                    .filter(Boolean)
                                    .join(" · ")
                                : nombreSector(origen.sector)}
                            </span>
                            {origen.esBase && origen.confirmada === false && (
                              <Boton
                                variante="enlace"
                                tamano="sm"
                                className="h-auto self-start px-0 py-0 text-xs font-semibold no-underline hover:no-underline"
                                onClick={() => void confirmarBase()}
                              >
                                Confirmar zonal
                              </Boton>
                            )}
                          </span>
                        </th>
                        {zonales.map((destino, i) => {
                          const par = clavePar(origen.id, destino.id);
                          const clases = divisoria(destino, i);
                          if (origen.id === destino.id) {
                            return (
                              <td key={destino.id} className={`bg-base-200 text-center ${clases}`}>
                                <input
                                  type="text"
                                  disabled
                                  value={regla?.mismaZona ?? ""}
                                  aria-label={`Minutos dentro de ${nombreCorto(origen.nombre)} (fijo)`}
                                  title={`Misma zonal: ${regla?.mismaZona ?? ""} min fijo`}
                                  className="input input-xs w-12 bg-base-200 text-center text-app-muted"
                                />
                              </td>
                            );
                          }
                          const propio = propioDe(origen.id, destino.id);
                          const regreso = propioDe(destino.id, origen.id);
                          const reglaGeneral = reglaPara(origen, destino);
                          const efectivo = propio ?? reglaGeneral;
                          const efectivoRegreso = regreso ?? reglaPara(destino, origen);
                          const ruta = rutaAlternativa(origen.id, destino.id, zonales, propioDe);
                          const asimetrico = propio !== null && regreso !== null && propio !== regreso;
                          const resaltado = resaltarSinTiempo && propio === null;
                          const texto = enEdicion?.par === par ? enEdicion.texto : propio === null ? "" : String(propio);
                          const ayuda = [
                            `${nombreCorto(origen.nombre)} → ${nombreCorto(destino.nombre)} · ${efectivo} min · ${propio !== null ? "propio" : "regla general"}`,
                            `Regreso: ${efectivoRegreso} min${regreso === null ? " (regla general)" : ""}`,
                            ruta
                              ? `▲ Pasando por ${nombreCorto(porId.get(ruta.via)?.nombre ?? "")}: ${ruta.minutos} min`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ");
                          return (
                            <td
                              key={destino.id}
                              className={`group relative text-center ${clases} ${resaltado ? "bg-aviso-fondo" : ""}`}
                              title={ayuda}
                              data-par={par}
                            >
                              <input
                                type="text"
                                inputMode="numeric"
                                className={[
                                  "input input-xs w-12 text-center",
                                  propio !== null
                                    ? `${CLASE_CALOR[nivelDeCalor(propio)]} font-semibold text-app-strong`
                                    : "border-dashed border-base-300 text-app-muted",
                                  modificados.has(par) ? "border-2 border-primary" : "",
                                  destello === par ? "animate-pulse ring-2 ring-primary" : "",
                                ].join(" ")}
                                value={texto}
                                placeholder={String(reglaGeneral)}
                                disabled={guardando}
                                aria-label={`Minutos de ${nombreCorto(origen.nombre)} a ${nombreCorto(destino.nombre)}`}
                                onFocus={() => setEnEdicion({ par, texto: propio === null ? "" : String(propio) })}
                                onChange={(evento) => setEnEdicion({ par, texto: evento.target.value })}
                                onBlur={confirmarCelda}
                                onKeyDown={(evento) => {
                                  if (evento.key === "Enter") evento.currentTarget.blur();
                                  if (evento.key === "Escape") {
                                    setEnEdicion(null);
                                    evento.currentTarget.blur();
                                  }
                                }}
                              />
                              {asimetrico && (
                                <span
                                  className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-[var(--app-asimetria)]"
                                  aria-label="Ida y vuelta distintas"
                                />
                              )}
                              {ruta && (
                                <span className="absolute bottom-0 left-0.5 text-11 text-aviso-texto" aria-label="Hay una ruta más corta">
                                  ▲
                                </span>
                              )}
                              {propio !== null && (
                                <button
                                  type="button"
                                  className="absolute right-0 bottom-0 cursor-pointer px-0.5 text-11 text-app-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                                  aria-label={`Restablecer ${nombreCorto(origen.nombre)} a ${nombreCorto(destino.nombre)} a la regla general`}
                                  title="Volver a la regla general"
                                  disabled={guardando}
                                  onClick={() => fijar(origen.id, destino.id, "")}
                                >
                                  ↺
                                </button>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </PanelTabla>

      <MensajeModal
        abierto={confirmandoRestablecer}
        variante="peligro"
        antetitulo="RESTABLECER · HORARIO NORMAL"
        titulo="Volver todo a la regla general"
        mensaje={`Se borrarán ${personalizadas.length} tiempos propios y se usará la regla general (${regla?.mismaZona ?? ""} / ${regla?.mismoSector ?? ""} / ${regla?.otroSector ?? ""} min). Puede deshacerlo sin guardar.`}
        textoPrincipal="Restablecer"
        textoSecundario="Cancelar"
        onPrincipal={restablecerTodo}
        onSecundario={() => setConfirmandoRestablecer(false)}
      />

      {/* Advertencia de impacto (2026-10-20): antes de guardar, lo que dejaría de llegar. */}
      <MensajeModal
        abierto={porConfirmar !== null}
        variante="advertencia"
        titulo={porConfirmar?.impacto ? "Advertencia de impacto" : "No se pudo verificar el impacto"}
        mensaje={
          porConfirmar &&
          (porConfirmar.impacto ? (
            <div className="flex flex-col gap-2">
              <p>
                Aumentar el tiempo de traslado en estos pares afectará la viabilidad de{" "}
                <strong>
                  {porConfirmar.impacto.afectadas === 1
                    ? "1 asignación existente"
                    : `${porConfirmar.impacto.afectadas} asignaciones existentes`}
                </strong>{" "}
                {textoRangoImpacto(
                  porConfirmar.impacto.desde,
                  ultimoDiaAfectado ?? porConfirmar.impacto.desde,
                )}
                . No se retiran: reasígnelas en «Planificar el día». ¿Desea continuar y guardar los
                cambios?
              </p>
              <ul className="list-disc pl-5 text-sm">
                {porConfirmar.impacto.nuevasNoLlega.slice(0, MAX_AFECTADAS_EN_AVISO).map((par) => (
                  <li key={`${par.fecha}-${par.conductor}-${par.desde}-${par.hacia}`}>
                    {textoParAfectado(par)}
                  </li>
                ))}
              </ul>
              {porConfirmar.impacto.nuevasNoLlega.length > MAX_AFECTADAS_EN_AVISO && (
                <p className="text-sm text-app-muted">
                  y {porConfirmar.impacto.nuevasNoLlega.length - MAX_AFECTADAS_EN_AVISO} más.
                </p>
              )}
            </div>
          ) : (
            <p>
              No se pudo comprobar si el cambio deja sin llegar alguna asignación ya hecha. Puede
              guardar igual y revisar los avisos en «Planificar el día».
            </p>
          ))
        }
        textoPrincipal="Guardar igual"
        textoSecundario="Cancelar"
        tituloError="No se pudieron guardar los traslados"
        onPrincipal={() => (porConfirmar ? aplicar(porConfirmar.pares) : undefined)}
        onSecundario={() => setPorConfirmar(null)}
      />
    </section>
  );
};

export default AdminTrasladosPage;

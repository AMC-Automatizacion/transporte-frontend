/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día
 * Archivo: AntesDeAsignar.tsx
 * Responsabilidad: Decir, antes de empezar, si la jornada está lista para asignar y qué falta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * CUATRO PREGUNTAS QUE LA ANALISTA SE HACÍA A MANO. ¿Está aprobado el cuadro? ¿Están los
 * turnos de los conductores? ¿Está abierta la ventana? ¿Tienen los conductores sector,
 * contrato y parqueadero? Si una falla, la pantalla no sirve y no decía por qué: la línea de
 * tiempo salía vacía o los botones grises. Ahora cada ítem dice su estado EN TEXTO (✓/⚠,
 * regla 6) y, si falla, el enlace para resolverlo.
 *
 * Cuando todo está bien se repliega a una línea verde, desplegable: no ocupa la pantalla
 * de quien ya lo tiene resuelto.
 *
 * SEGUNDA VUELTA (2026-10-06): el título cuenta «X de 4 listos» en color legible; cada punto va
 * con ✓ (verde) o ⚠ (ámbar) sin el prefijo «Pendiente:» —el estado sigue en texto para el lector
 * de pantalla, en `sr-only`—; y las acciones son botones `btn-sm` a la derecha de su fila.
 * La página se entera (`onListaVisible`) de cuándo la lista está DESPLEGADA para ocultar el
 * banner de estado y el chip de jornada, que repetían lo mismo.
 *
 * VERSIÓN CONSOLIDADA (2026-10-06): turnos cargados pero en BORRADOR no cuentan como listos —
 * «⚠ Turnos sin publicar» con «Publicar turnos del mes»—, y entran en el «X de N listos».
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useState, type FC, type ReactNode } from "react";
import { Link } from "react-router-dom";

import type { PreparacionTransporte } from "../../interfaces/Transporte.ts";
import { TransporteService } from "../../services/transporte.service.ts";
import { presentarError } from "../../utils/errorApi.util.ts";
import {
  textoDeVentana,
  type CuentaAtrasDeVentana,
  type MomentoDeVentana,
} from "../../utils/ventanaCarga.util.ts";

/** Nombres legibles de lo que le falta a un conductor. */
const NOMBRE_FALTA: Record<"sector" | "contrato" | "parqueadero", string> = {
  sector: "sector",
  contrato: "contrato",
  parqueadero: "parqueadero",
};

/** «2026-10-07» → «07/10». */
const diaMes = (fecha: string): string => {
  const [, mes, dia] = fecha.split("-");
  return `${dia}/${mes}`;
};

type Item = {
  ok: boolean;
  texto: ReactNode;
  /** Acciones de la fila (botones `btn-sm`), alineadas a la derecha. */
  acciones?: ReactNode;
  /** Detalle bajo el texto (p. ej. qué le falta a cada conductor). */
  detalle?: ReactNode;
};

type AntesDeAsignarProps = {
  fecha: string;
  momento: MomentoDeVentana;
  cuentaAtras: CuentaAtrasDeVentana | null;
  horaApertura: string | null;
  horaCierre: string | null;
  /** Motivo de la hora de apertura, calculado por el servidor (RN-56, 2026-10-06). */
  motivoApertura?: string | null;
  cargandoVentana: boolean;
  /**
   * Se avisa si la lista está DESPLEGADA (algún punto pendiente). La página oculta entonces el
   * banner azul de estado y el chip de jornada, que repetían la misma información.
   */
  onListaVisible?: (visible: boolean) => void;
};

const AntesDeAsignar: FC<AntesDeAsignarProps> = ({
  fecha,
  momento,
  cuentaAtras,
  horaApertura,
  motivoApertura = null,
  horaCierre,
  cargandoVentana,
  onListaVisible,
}) => {
  // El resultado se guarda CON SU FECHA: al cambiar de día, el anterior deja de valer solo.
  const [resultado, setResultado] = useState<{
    fecha: string;
    datos: PreparacionTransporte | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    let vigente = true;
    TransporteService.consultarPreparacion(fecha)
      .then((respuesta) => {
        if (vigente) setResultado({ fecha, datos: respuesta, error: null });
      })
      .catch((fallo: unknown) => {
        if (vigente) {
          setResultado({ fecha, datos: null, error: presentarError(fallo).mensaje });
        }
      });
    return () => {
      vigente = false;
    };
  }, [fecha]);

  const actual = resultado?.fecha === fecha ? resultado : null;
  const datos = actual?.datos ?? null;
  const error = actual?.error ?? null;

  if (error) {
    return (
      <div className="alert alert-warning" role="status">
        <span>{error}</span>
      </div>
    );
  }
  if (!datos || cargandoVentana) {
    return (
      <p className="text-sm text-base-content/70" role="status">
        Comprobando si la jornada está lista para asignar…
      </p>
    );
  }

  const dia = diaMes(fecha);
  const { cuadro, turnos, conductoresIncompletos } = datos;
  const ventana = textoDeVentana(
    momento,
    cuentaAtras,
    horaApertura,
    horaCierre,
    motivoApertura,
  );

  // `publicados` manda; si el servidor solo trae el estado del mes, BORRADOR es «sin publicar».
  const turnosSinPublicar =
    turnos.publicados === false || turnos.estadoMes === "BORRADOR";

  const items: Item[] = [
    {
      ok: cuadro.existe && cuadro.listo,
      texto: !cuadro.existe
        ? `Aún no hay cuadro para el ${dia}`
        : cuadro.listo
          ? `Cuadro del ${dia} aprobado: ${cuadro.operativos} ${cuadro.operativos === 1 ? "operativo" : "operativos"}`
          : `El cuadro del ${dia} aún no está aprobado${cuadro.estado ? ` (${cuadro.estado.toLowerCase()})` : ""}`,
    },
    !turnos.cargados
      ? {
          ok: false,
          texto: `Faltan los turnos del mes: ${turnos.conductoresConTurno} de ${turnos.conductoresActivos} conductores con turno`,
          acciones: (
            <Link
              to={`/home/administracion/turnos-conductores?fecha=${fecha}`}
              className="btn btn-sm"
            >
              Cargar turnos del mes
            </Link>
          ),
        }
      : turnosSinPublicar
        ? {
            // Cargados pero en BORRADOR (versión consolidada, 2026-10-06): aún no son el plan.
            ok: false,
            texto: `Turnos sin publicar: ${turnos.conductoresConTurno} de ${turnos.conductoresActivos} conductores con turno`,
            acciones: (
              <Link
                to={`/home/administracion/turnos-conductores?fecha=${fecha}`}
                className="btn btn-sm"
              >
                Publicar turnos del mes
              </Link>
            ),
          }
        : {
            ok: true,
            texto: `Turnos cargados: ${turnos.conductoresConTurno} de ${turnos.conductoresActivos} conductores con turno`,
          },
    { ok: ventana.ok, texto: ventana.texto },
    {
      ok: conductoresIncompletos.length === 0,
      texto:
        conductoresIncompletos.length === 0
          ? "Todos los conductores tienen sector, contrato y parqueadero"
          : `${conductoresIncompletos.length} ${conductoresIncompletos.length === 1 ? "conductor sin datos completos" : "conductores sin datos completos"}`,
      detalle:
        conductoresIncompletos.length === 0 ? undefined : (
          <ul className="flex flex-col gap-1">
            {conductoresIncompletos.map((conductor) => (
              <li
                key={conductor.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-base-content/80">
                  {conductor.nombre} — falta{" "}
                  {conductor.faltan.map((falta) => NOMBRE_FALTA[falta]).join(", ")}
                </span>
                <Link
                  to={`/home/administracion/flota?conductor=${conductor.id}`}
                  className="btn btn-sm"
                >
                  Completar datos de {conductor.nombre}
                </Link>
              </li>
            ))}
          </ul>
        ),
    },
  ];

  const listos = items.filter((item) => item.ok).length;

  const lista = (
    <ul className="flex flex-col gap-2">
      {items.map((item, indice) => (
        <li key={indice} className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              <span
                aria-hidden="true"
                className={item.ok ? "text-success" : "text-warning"}
              >
                {item.ok ? "✓ " : "⚠ "}
              </span>
              <span className="sr-only">{item.ok ? "Listo: " : "Falta: "}</span>
              <span className="text-base-content">{item.texto}</span>
            </span>
            {item.acciones}
          </div>
          {item.detalle && <div className="ml-5">{item.detalle}</div>}
        </li>
      ))}
    </ul>
  );

  const todoListo = listos === items.length;
  return (
    <ListaPreparacion
      todoListo={todoListo}
      listos={listos}
      total={items.length}
      lista={lista}
      onListaVisible={onListaVisible}
    />
  );
};

/**
 * La lista en sus dos formas: desplegada con «X de 4 listos» si falta algo, o replegada a una línea
 * verde si todo está listo. Avisa a la página de cuál se muestra (efecto, no durante el render).
 */
const ListaPreparacion: FC<{
  todoListo: boolean;
  listos: number;
  total: number;
  lista: ReactNode;
  onListaVisible?: (visible: boolean) => void;
}> = ({ todoListo, listos, total, lista, onListaVisible }) => {
  useEffect(() => {
    onListaVisible?.(!todoListo);
  }, [todoListo, onListaVisible]);

  if (todoListo) {
    return (
      <details className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px] text-sm">
        <summary className="cursor-pointer px-6 py-4 font-semibold text-success">
          ✓ Todo listo para asignar
        </summary>
        <div className="app-data-panel-body px-2 pb-4 pt-2 md:px-4">{lista}</div>
      </details>
    );
  }

  return (
    <section
      aria-label="Antes de asignar"
      className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px] text-sm"
    >
      <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="app-section-heading text-sm font-semibold uppercase text-primary/95">
          Antes de asignar · {listos} de {total} listos
        </h2>
      </div>
      <div className="app-data-panel-body px-2 pb-4 pt-2 md:px-4">{lista}</div>
    </section>
  );
};

export default AntesDeAsignar;

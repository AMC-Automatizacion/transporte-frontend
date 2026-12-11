/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: EstadoEnvio.tsx
 * Responsabilidad: La columna izquierda del panel «Estado de la jornada»: distintivo del estado,
 *   quién y cuándo, la observación del Aprobador como cita y las acciones de cada papel.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-08
 *
 * Plan `transporte-backend/docs/PLAN-jornada-estado-alertas.md`. Reemplaza a `BarraAprobacion`
 * (retirada) con las MISMAS acciones: quien llena envía, reenvía o retira; el Aprobador devuelve,
 * aprueba o reabre. «Aprobar» sigue apagado con el motivo cuando el servidor daría 409.
 *
 * LA OBSERVACIÓN ES UNA CITA, NO UNA ALERTA. Si repite una alerta de la lista (el aporte que falta,
 * los operativos sin personal), la cita lo dice con «Relacionada con: …» y la alerta lleva la marca
 * «observado por el aprobador»; no sale una tercera vez.
 */

import type { FC } from "react";

import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import type { EstadoAprobacionVista } from "../../interfaces/Aprobacion.ts";
import {
  accionesDisponibles,
  detalleDeEstado,
  distintivoDe,
  momentoCorto,
  tituloDeEstado,
  type CitaAprobador,
} from "../../utils/aprobacion.util.ts";
import { textoAbiertas } from "./revisionJornada.ts";
import { itemsDelMotivo } from "../../utils/devolucion.util.ts";
import TextoConIdentificadores from "../ui/TextoConIdentificadores.tsx";

export type { CitaAprobador };

/** Por qué «Aprobar» está apagado con aportes pendientes (2026-11-16): el servidor daría 409. */
export const MOTIVO_APORTE_FALTANTE =
  "Falta el aporte de otro departamento: devuelva la jornada con la observación.";

/** Por qué «Aprobar» está apagado con operativos sin personal (2026-12-08): el servidor daría 409. */
export const MOTIVO_SIN_PERSONAL =
  "Hay operativos sin personal: cada operativo debe tener al menos una persona para aprobar.";

/** Por qué no se envía con operativos sin personal (2026-12-10): el servidor daría 409. */
export const MOTIVO_SIN_PERSONAL_ENVIO =
  "Hay operativos sin personal: asigne al menos una persona a cada operativo antes de enviar.";

/** Lo que la columna ofrece hacer. Las mismas acciones que tenía la barra. */
export type AccionesEnvio = {
  procesando: boolean;
  onEnviar: () => void;
  onRetirar: () => void;
  onDevolver: () => void;
  onAprobar: () => void;
  onReabrir: () => void;
  onHistorial: () => void;
};

type BotonesEnvioProps = AccionesEnvio & {
  aprobacion: EstadoAprobacionVista;
  esAprobador: boolean;
};

/** Los botones del estado. Se usan en la columna y, con el panel plegado, en su línea. */
export const BotonesEnvio: FC<BotonesEnvioProps> = ({
  aprobacion,
  esAprobador,
  procesando,
  onEnviar,
  onRetirar,
  onDevolver,
  onAprobar,
  onReabrir,
  onHistorial,
}) => {
  const acciones = accionesDisponibles(aprobacion.estado, esAprobador);
  // APROBACIÓN POR PERSONA (2026-11-19): con la parte del departamento, «Aprobar mi parte».
  const porPersona = Boolean(aprobacion.parte) && esAprobador;
  return (
    <>
      <Button variante="outline" tamano="sm" icono="historial" onClick={onHistorial}>
        Historial
      </Button>
      {acciones.enviar && (
        <Button
          variante="primary"
          tamano="sm"
          icono="enviar"
          cargando={procesando}
          onClick={onEnviar}
        >
          {aprobacion.estado === "DEVUELTO" ? "Reenviar a aprobación" : "Enviar a aprobación"}
        </Button>
      )}
      {acciones.retirar && (
        <Button variante="outline" tamano="sm" cargando={procesando} onClick={onRetirar}>
          Retirar envío
        </Button>
      )}
      {acciones.revisar && (
        <>
          <Button variante="outline" tamano="sm" icono="devolver" onClick={onDevolver}>
            Devolver con observaciones
          </Button>
          <Button
            variante="success"
            tamano="sm"
            icono="check"
            onClick={onAprobar}
            motivoDeshabilitado={
              aprobacion.aporteFaltante
                ? MOTIVO_APORTE_FALTANTE
                : aprobacion.sinPersonal
                  ? MOTIVO_SIN_PERSONAL
                  : null
            }
          >
            {porPersona ? "Aprobar mi parte" : "Aprobar"}
          </Button>
        </>
      )}
      {acciones.reabrir && (
        <Button variante="outline" tamano="sm" icono="editar" onClick={onReabrir}>
          Reabrir jornada
        </Button>
      )}
    </>
  );
};

/** El distintivo del estado en palabras: Borrador · Enviado / En revisión · Devuelto · Aprobado. */
export const DistintivoEnvio: FC<{ aprobacion: EstadoAprobacionVista; esAprobador: boolean }> = ({
  aprobacion,
  esAprobador,
}) => {
  const distintivo = distintivoDe(aprobacion.estado, aprobacion.situacion);
  // Quien llena lee «Enviado»; el Aprobador, «En revisión».
  const texto = aprobacion.estado === "EN_REVISION" && !esAprobador ? "Enviado" : distintivo.texto;
  return (
    <Badge variante={distintivo.variante} data-distintivo-estado={aprobacion.estado}>
      {distintivo.simbolo} {texto}
    </Badge>
  );
};

type ColumnaEstadoEnvioProps = AccionesEnvio & {
  aprobacion: EstadoAprobacionVista;
  esAprobador: boolean;
  /** «14:21»: la hora de cierre, para «envíe antes de 2:21 PM». */
  horaCierre: string | null;
  cita: CitaAprobador | null;
};

const ColumnaEstadoEnvio: FC<ColumnaEstadoEnvioProps> = ({ aprobacion, esAprobador, horaCierre, cita, ...acciones }) => {
  const verAbiertas = aprobacion.abiertas > 0 && aprobacion.estado !== "APROBADO";
  const textoPorPersona = Boolean(aprobacion.parte) && esAprobador && aprobacion.estado === "EN_REVISION";
  return (
    <section
      aria-label="Aprobación de la jornada"
      data-estado-aprobacion={aprobacion.estado}
      className="flex min-w-0 flex-col gap-2.5 p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <DistintivoEnvio aprobacion={aprobacion} esAprobador={esAprobador} />
        <b className="text-secondary" data-titulo-estado>
          {tituloDeEstado(aprobacion, esAprobador)}
        </b>
      </div>
      <p className="min-w-0 text-sm text-app-muted" role="status">
        {textoPorPersona ? (
          <>
            Usted aprueba solo al personal de <strong>{aprobacion.departamentoNombre}</strong>. En los
            formularios compartidos, el resto del personal lo aprueba su propio departamento.
          </>
        ) : (
          detalleDeEstado(aprobacion, esAprobador, horaCierre)
        )}
        {verAbiertas && (
          <>
            {" · "}
            <strong>{textoAbiertas(aprobacion.abiertas)}</strong>
          </>
        )}
      </p>
      {cita && (
        <blockquote
          className="rounded-field border-l-4 border-aviso-borde bg-aviso-fondo px-3 py-2 text-sm text-secondary"
          data-cita-aprobador
        >
          <span className="flex flex-wrap gap-x-2 text-xs text-app-muted">
            <span>{cita.rotulo}</span>
            {cita.momento && <span>{momentoCorto(cita.momento)}</span>}
          </span>
          {/* Devolver con observaciones (2026-12-09): el motivo numerado se lee como lista. */}
          {itemsDelMotivo(cita.texto) ? (
            <ol className="mt-1 list-decimal pl-5" data-cita-lista="">
              {itemsDelMotivo(cita.texto)?.map((item, indice) => (
                <li key={indice}>
                  <TextoConIdentificadores texto={item} />
                </li>
              ))}
            </ol>
          ) : (
            <span className="mt-1 block">«{cita.texto}»</span>
          )}
          {cita.relacionadaCon && (
            <span className="mt-1 block text-xs font-bold text-aviso-texto" data-cita-relacionada>
              ↳ Relacionada con: {cita.relacionadaCon}
            </span>
          )}
        </blockquote>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        <BotonesEnvio aprobacion={aprobacion} esAprobador={esAprobador} {...acciones} />
      </div>
    </section>
  );
};

export default ColumnaEstadoEnvio;

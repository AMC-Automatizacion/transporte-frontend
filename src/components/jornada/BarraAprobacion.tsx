/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: BarraAprobacion.tsx
 * Responsabilidad: La barra de estado sobre la tabla: distintivo, texto según rol y estado,
 *   observaciones abiertas, «Historial» y las acciones de cada papel.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Con el diseño del prototipo: borde izquierdo de la familia del estado (`CLASES_FAMILIA`, las del
 * aviso breve), distintivo con símbolo Y palabra (regla 6), y los botones de cada papel —quien llena
 * envía, reenvía o retira; el Aprobador devuelve (contorno naranja) o aprueba (verde)—.
 */

import type { FC } from "react";

import Boton from "../common/Boton.tsx";
import Insignia from "../common/Insignia.tsx";
import { CLASES_FAMILIA } from "../common/familiasMensaje.ts";
import type { EstadoAprobacionVista } from "../../interfaces/Aprobacion.ts";
import {
  accionesDisponibles,
  detalleDeEstado,
  distintivoDe,
  FAMILIA_ESTADO,
} from "../../utils/aprobacion.util.ts";
import { textoAbiertas } from "./revisionJornada.ts";

/** Por qué «Aprobar» está apagado con aportes pendientes (2026-11-16): el servidor daría 409. */
export const MOTIVO_APORTE_FALTANTE =
  "Falta el aporte de otro departamento: devuelva la jornada con la observación.";

type BarraAprobacionProps = {
  aprobacion: EstadoAprobacionVista;
  esAprobador: boolean;
  /** «14H21»: la hora de cierre de la ventana, para «envíe antes de…». */
  horaCierre: string | null;
  procesando: boolean;
  onEnviar: () => void;
  onRetirar: () => void;
  onDevolver: () => void;
  onAprobar: () => void;
  /** 2026-11-18: el Aprobador reabre la jornada aprobada (queda devuelta). */
  onReabrir: () => void;
  onHistorial: () => void;
};

const BarraAprobacion: FC<BarraAprobacionProps> = ({
  aprobacion,
  esAprobador,
  horaCierre,
  procesando,
  onEnviar,
  onRetirar,
  onDevolver,
  onAprobar,
  onReabrir,
  onHistorial,
}) => {
  // «↺ Reabierta» si el último evento fue reabrir (entrega unificada, 2026-11-19).
  const distintivo = distintivoDe(aprobacion.estado, aprobacion.situacion);
  const familia = FAMILIA_ESTADO[aprobacion.estado];
  const borde = familia ? CLASES_FAMILIA[familia].bordeIzquierdo : "";
  const acciones = accionesDisponibles(aprobacion.estado, esAprobador);
  const verAbiertas = aprobacion.abiertas > 0 && aprobacion.estado !== "APROBADO";
  /*
    APROBACIÓN POR PERSONA (2026-11-19): con la parte del departamento (`aprobacion.parte`), el
    Aprobador en revisión lee que aprueba solo a su gente y el botón dice «Aprobar mi parte».
  */
  const porPersona = Boolean(aprobacion.parte) && esAprobador;
  const textoPorPersona = porPersona && aprobacion.estado === "EN_REVISION";

  return (
    <section
      aria-label="Aprobación de la jornada"
      className={`flex flex-wrap items-center gap-3 rounded-xl border border-l-4 border-base-300 bg-base-100 p-3 ${borde}`}
    >
      <Insignia variante={distintivo.variante}>
        {distintivo.simbolo} {distintivo.texto}
      </Insignia>
      <p className="min-w-0 flex-1 text-sm text-app-strong" role="status">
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
      <Boton variante="secundario" tamano="sm" icono="historial" onClick={onHistorial}>
        Historial
      </Boton>
      {acciones.enviar && (
        <Boton variante="primario" tamano="md" icono="enviar" cargando={procesando} onClick={onEnviar}>
          {aprobacion.estado === "DEVUELTO" ? "Reenviar a aprobación" : "Enviar a aprobación"}
        </Boton>
      )}
      {acciones.retirar && (
        <Boton variante="secundario" tamano="md" cargando={procesando} onClick={onRetirar}>
          Retirar envío
        </Boton>
      )}
      {acciones.revisar && (
        <>
          <Boton variante="advertencia" tamano="md" icono="devolver" onClick={onDevolver}>
            Devolver con observaciones
          </Boton>
          <Boton
            variante="exito"
            tamano="md"
            icono="check"
            onClick={onAprobar}
            motivoDeshabilitado={aprobacion.aporteFaltante ? MOTIVO_APORTE_FALTANTE : null}
          >
            {porPersona ? "Aprobar mi parte" : "Aprobar"}
          </Boton>
        </>
      )}
      {acciones.reabrir && (
        <Boton variante="advertencia" tamano="md" icono="editar" onClick={onReabrir}>
          Reabrir jornada
        </Boton>
      )}
    </section>
  );
};

export default BarraAprobacion;

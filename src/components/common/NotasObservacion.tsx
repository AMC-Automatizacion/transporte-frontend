/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Observaciones como notas
 * Archivo: NotasObservacion.tsx
 * Responsabilidad: Las observaciones de un operativo, una tarjeta tenue por nota con su texto
 *   completo, el autor y la fecha: en la celda de las tablas, todas; en el cajón, con «+ N más».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-19
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN SOLO COMPONENTE PARA LAS NOTAS (2026-10-19, plan «notas-jornada-matriz», J4). Lo usan
 * Registro y Mis operativos (`TablaOperativos`), la Jornada del Día, la Matriz Consolidada y el
 * cajón del detalle, con la misma lista del servidor (`notas`). Hay tres clases de entrada:
 *   · NOTA: el texto y «Autor · dd/mm HHhMM» (Quito); el `title` lleva la fecha completa.
 *   · COMPARTIDA: «↗ Comparte con <ID>». Con `onIrA` lleva a ese operativo; si la pantalla dice que
 *     no está en la vista (`esVisible`), no lleva y lo explica. Sin operativo relacionado (`null`: en
 *     la Jornada, uno de un formulario que el rol no ve, RN-48), solo dice su texto.
 *   · INFORMATIVA (2026-10-22): «ℹ Sin Inspector Técnico - DMIP. Puede agregarlo si corresponde.».
 *     La arma la pantalla con la composición del registro y va primero.
 *
 * EN LA CELDA (2026-11-27, plan `PLAN-tablas-completas.md`): todas las notas, completas, cada una
 * en su tarjeta tenue con el autor y la fecha. Sin Popover ni «…»: la fila crece lo necesario. (El
 * mismo día, por unas horas, la celda fue una caja de dos líneas que abría un Popover; se retiró.)
 *
 * EN EL CAJÓN (`variante="lista"`): una tarjeta por nota, como mucho `max` con «+ N notas más» /
 * «Ver menos». SOLO LECTURA en los dos: las notas se escriben en el cajón del operativo
 * (`ObservacionesOperativo`). Sin notas, «—» en gris.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useState, type FC } from "react";

import Button from "../ui/Button.tsx";
import Tooltip from "../ui/Tooltip.tsx";
import type { NotaOperativo } from "../../interfaces/Operativo.ts";
import {
  NOTAS_VISIBLES,
  fechaCortaDeNota,
  fechaLargaDeNota,
  identificadorCompartido,
} from "../../utils/notasDeTabla.util.ts";

/** Lo que dice la compartida cuando su operativo no está en la tabla que se mira. */
export const FUERA_DE_LA_VISTA = "No está en esta vista";

type NotasObservacionProps = {
  notas: NotaOperativo[];
  /** `celda` (por omisión): todas las notas. `lista` (el cajón): como mucho `max`, con «+ N más». */
  variante?: "celda" | "lista";
  /** En la lista, cuántas se ven sin desplegar. */
  max?: number;
  /** Solo lectura: la edición vive en el cajón del operativo. */
  modo?: "lectura";
  /** Qué hacer al pulsar una COMPARTIDA. Sin ella, no lleva a ningún lado. */
  onIrA?: (operativoId: number) => void;
  /** ¿Ese operativo está en la vista? Si dice que no, la compartida no lleva y lo explica. */
  esVisible?: (operativoId: number) => boolean;
  /** Nombre accesible: «Observaciones de OCPMO-002…». */
  etiqueta?: string;
  /** Mensajes informativos que van antes de las notas (composición del registro, 2026-10-22). */
  informativas?: string[];
};

/** «Autor · dd/mm HHhMM», con lo que haya: un servidor anterior no manda ni autor ni fecha. */
const unir = (...partes: string[]): string => partes.filter(Boolean).join(" · ");

const pieDe = (nota: NotaOperativo): string => unir(nota.autor, fechaCortaDeNota(nota.fecha));

const ayudaDe = (nota: NotaOperativo): string => unir(nota.autor, fechaLargaDeNota(nota.fecha));

const Pie: FC<{ nota: NotaOperativo }> = ({ nota }) => {
  const texto = pieDe(nota);
  return texto ? <span className="app-nota-pie text-app-muted">{texto}</span> : null;
};

/** La compartida, con su paso al operativo si se puede. */
const Compartida: FC<{
  nota: NotaOperativo;
  onIrA?: (operativoId: number) => void;
  esVisible?: (operativoId: number) => boolean;
}> = ({ nota, onIrA, esVisible }) => {
  const relacionado = nota.operativoRelacionadoId;
  // Con operativo relacionado, el identificador va en mono; sin él (RN-48), el texto tal cual.
  const contenido = (
    <>
      <span className="text-app-strong">
        <span aria-hidden="true">↗ </span>
        {relacionado === null ? (
          nota.texto
        ) : (
          <>
            Comparte con <span className="app-id">{identificadorCompartido(nota)}</span>
          </>
        )}
      </span>
      <Pie nota={nota} />
    </>
  );

  if (relacionado === null || !onIrA) {
    return (
      <span className="app-nota app-nota-compartida" title={ayudaDe(nota)}>
        {contenido}
      </span>
    );
  }

  if (esVisible && !esVisible(relacionado)) {
    return (
      <Tooltip texto={FUERA_DE_LA_VISTA}>
        <span className="app-nota app-nota-compartida" tabIndex={0}>
          {contenido}
        </span>
      </Tooltip>
    );
  }

  return (
    <Tooltip texto={ayudaDe(nota)}>
      <button
        type="button"
        className="app-nota app-nota-compartida"
        aria-label={`Ir al operativo ${identificadorCompartido(nota)}, con el que comparte unidad`}
        onClick={() => onIrA(relacionado)}
      >
        {contenido}
      </button>
    </Tooltip>
  );
};

/** Las entradas, una tarjeta por cada una. */
const Tarjetas: FC<{
  notas: NotaOperativo[];
  informativas: string[];
  etiqueta?: string;
  onIrA?: (operativoId: number) => void;
  esVisible?: (operativoId: number) => boolean;
}> = ({ notas, informativas, etiqueta, onIrA, esVisible }) => (
  <ul className="flex w-full flex-col gap-1" aria-label={etiqueta}>
    {informativas.map((texto) => (
      <li key={texto}>
        <span className="app-nota app-nota-informativa text-app-strong">
          <span aria-hidden="true">ℹ </span>
          <span className="sr-only">Información: </span>
          {texto}
        </span>
      </li>
    ))}
    {notas.map((nota) => (
      <li key={nota.id}>
        {nota.tipo === "COMPARTIDA" ? (
          <Compartida nota={nota} onIrA={onIrA} esVisible={esVisible} />
        ) : (
          <span className="app-nota text-app-strong" title={ayudaDe(nota)}>
            <span className="ds-nota-completa">{nota.texto}</span>
            <Pie nota={nota} />
          </span>
        )}
      </li>
    ))}
  </ul>
);

const NotasObservacion: FC<NotasObservacionProps> = ({
  notas,
  variante = "celda",
  max = NOTAS_VISIBLES,
  onIrA,
  esVisible,
  etiqueta,
  informativas = [],
}) => {
  const [todas, setTodas] = useState(false);

  if (notas.length === 0 && informativas.length === 0) {
    return <span className="text-app-muted">—</span>;
  }

  // En la celda, todas; en el cajón, como mucho `max` hasta desplegar.
  const enLista = variante === "lista";
  const visibles = enLista && !todas ? notas.slice(0, max) : notas;
  const ocultas = enLista ? notas.length - max : 0;

  return (
    <span className="flex flex-col items-start gap-1">
      <Tarjetas
        notas={visibles}
        informativas={informativas}
        etiqueta={etiqueta}
        onIrA={onIrA}
        esVisible={esVisible}
      />
      {ocultas > 0 && (
        <Button variante="ghost" tamano="sm" onClick={() => setTodas((valor) => !valor)}>
          {todas ? "Ver menos" : `+ ${ocultas} ${ocultas === 1 ? "nota" : "notas"} más`}
        </Button>
      )}
    </span>
  );
};

export default NotasObservacion;

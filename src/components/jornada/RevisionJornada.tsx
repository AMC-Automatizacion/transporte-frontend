/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: RevisionJornada.tsx
 * Responsabilidad: Llevar la aprobación a cada fila de la Jornada: el ✎ «Editar operativo» (con su
 *   bloqueo), el 💬 del Aprobador con el contador, las observaciones debajo de la fila y el chip
 *   «editado» junto al Id.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN CONTEXTO Y NO UNA PROP MÁS POR CADA RAMA DE LA TABLA. `TablaJornada` pinta la fila suelta,
 * las copias del 8, la patrulla y el registro por zonas, cada una con su componente; pasar la
 * aprobación por todas habría multiplicado las firmas. La página provee `RevisionJornada` y las
 * dos celdas que la usan —acciones y observaciones— la leen. Sin proveedor (la Matriz, que
 * comparte `GrupoPorZonas`), no pintan nada.
 *
 * NADA DE ESTO DECIDE: el servidor bloquea las escrituras (409) y valida quién actúa (403). Aquí
 * solo no se ofrece lo que daría error, y se dice por qué (regla 6).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useContext, useState, type FC } from "react";

import Boton from "../common/Boton.tsx";
import { BotonIcono } from "../common/AccionesFila.tsx";
import Insignia from "../common/Insignia.tsx";
import { CLASES_FAMILIA } from "../common/familiasMensaje.ts";
import type { ObservacionRevision } from "../../interfaces/Aprobacion.ts";
import type { FilaJornada, SeccionJornada } from "../../interfaces/Jornada.ts";
import { fechaCortaDeNota } from "../../utils/notasDeTabla.util.ts";
import {
  EdicionJornada,
  RevisionJornada,
  textoAbiertas,
  type FilaObservable,
} from "./revisionJornada.ts";
import {
  motivoSinObservar,
  resueltasDeEnviosAnteriores,
  textoResueltas,
  textoResueltasDeEnvio,
} from "../../utils/aprobacion.util.ts";

/**
 * ✎ y 💬 de la fila. Quien llena ve el ✎ (apagado con su motivo en revisión o aprobada); el
 * Aprobador ve el 💬, activo solo durante la revisión. El contador de abiertas va al lado.
 *
 * Desde el 2026-11-16 el ✎ no depende de la aprobación (`EdicionJornada`): lo ve todo departamento,
 * aunque el suyo no tenga Aprobador, y abre el cajón en la Jornada en lugar de ir a Mis operativos.
 */
export const AccionesRevision: FC<{ fila: FilaJornada; seccion: SeccionJornada }> = ({
  fila,
  seccion,
}) => {
  const revision = useContext(RevisionJornada);
  const edicion = useContext(EdicionJornada);
  if (!revision && !edicion) return null;

  const abiertas = revision
    ? revision.observacionesDe(fila).filter((o) => !o.resuelta).length
    : 0;
  const enRevision = revision?.estado === "EN_REVISION";

  return (
    <span className="inline-flex items-center gap-1">
      {revision?.esAprobador ? (
        <BotonIcono
          icono="observar"
          rotulo="Agregar observación"
          tooltip="Agregar observación de revisión"
          nombre={fila.identificador}
          variante={enRevision ? "acento" : "secundario"}
          // Fuera de la revisión, apagado con «Solo durante la revisión» (2026-11-19).
          motivo={motivoSinObservar(revision.estado)}
          alinear="fin"
          onClick={() => revision.onObservar(fila)}
        />
      ) : edicion ? (
        <BotonIcono
          icono="editar"
          rotulo="Editar operativo"
          nombre={fila.identificador}
          motivo={edicion.motivoDe(fila, seccion)}
          alinear="fin"
          onClick={() => edicion.onEditar(fila, seccion)}
        />
      ) : null}
      {abiertas > 0 && (
        <Insignia variante="aviso" title={textoAbiertas(abiertas)}>
          {abiertas}
        </Insignia>
      )}
    </span>
  );
};
/** «editado» junto al Id (2026-11-19): el operativo cambió desde la reapertura o la devolución. */
export const ChipEditado: FC<{ operativoId: number }> = ({ operativoId }) => {
  const revision = useContext(RevisionJornada);
  if (!revision?.editados?.has(operativoId)) return null;
  return (
    <Insignia
      variante="info"
      className="ml-1 font-sans"
      title="Editado desde la reapertura o la devolución"
    >
      editado
    </Insignia>
  );
};

/** Una observación del Aprobador: abierta en naranja, resuelta en verde. */
const ItemObservacion: FC<{
  observacion: ObservacionRevision;
  puedeResolver: boolean;
  onResolver: (observacion: ObservacionRevision) => void;
}> = ({ observacion, puedeResolver, onResolver }) => {
  const familia = CLASES_FAMILIA[observacion.resuelta ? "exito" : "advertencia"];
  return (
    <li
      className={`flex items-start gap-2 rounded-lg border border-l-4 p-2 text-xs ${familia.fondo} ${familia.borde} ${familia.bordeIzquierdo}`}
    >
      <span className="flex-1">
        <Insignia variante="info" className="mr-1">
          Revisión
        </Insignia>
        <strong>{observacion.autor}:</strong> {observacion.texto}
        <span className="block text-app-muted">
          {fechaCortaDeNota(observacion.creadaEn)}
          {observacion.resuelta ? " · resuelta" : ""}
          {observacion.resuelta && observacion.envio !== undefined
            ? ` · envío ${observacion.envio}`
            : ""}
        </span>
      </span>
      {puedeResolver && !observacion.resuelta && (
        <Boton variante="acento" tamano="sm" onClick={() => onResolver(observacion)}>
          Marcar resuelta
        </Boton>
      )}
    </li>
  );
};

/**
 * Las observaciones del Aprobador debajo de la fila: abiertas en naranja, resueltas en verde. En
 * DEVUELTO, quien llena las marca resueltas desde aquí.
 *
 * Desde el 2026-11-13 llevan la etiqueta «Revisión», para no confundirlas con las notas del
 * registro (ámbar), y con la jornada APROBADA las resueltas se pliegan en «N observaciones
 * resueltas», que las despliega. Las abiertas se ven siempre.
 *
 * POR ENVÍO (entrega unificada, 2026-11-19): las resueltas de envíos ANTERIORES se pliegan siempre
 * en «💬 N resuelta(s) (envío K)»; desplegadas van en una tarjeta con borde verde y «Ocultar».
 */
export const ObservacionesDeFila: FC<{ fila: FilaObservable }> = ({ fila }) => {
  const revision = useContext(RevisionJornada);
  const [verResueltas, setVerResueltas] = useState(false);
  const [enviosAbiertos, setEnviosAbiertos] = useState<number[]>([]);
  const observaciones = revision?.observacionesDe(fila) ?? [];
  if (!revision || observaciones.length === 0) return null;

  const puedeResolver = !revision.esAprobador && revision.estado === "DEVUELTO";
  const anteriores = resueltasDeEnviosAnteriores(observaciones, revision.envios);
  const deAnteriores = new Set(anteriores.flatMap((grupo) => grupo.observaciones.map((o) => o.id)));
  const actuales = observaciones.filter((observacion) => !deAnteriores.has(observacion.id));
  const resueltas = actuales.filter((observacion) => observacion.resuelta);
  const plegar = revision.estado === "APROBADO" && resueltas.length > 0 && !verResueltas;
  const visibles = plegar ? actuales.filter((observacion) => !observacion.resuelta) : actuales;
  const alternarEnvio = (envio: number) =>
    setEnviosAbiertos((abiertos) =>
      abiertos.includes(envio) ? abiertos.filter((otro) => otro !== envio) : [...abiertos, envio],
    );

  return (
    <>
      {visibles.length > 0 && (
        <ul
          className="mt-1 flex flex-col gap-1 text-left"
          aria-label={`Observaciones del Aprobador sobre ${fila.identificador}`}
        >
          {visibles.map((observacion) => (
            <ItemObservacion
              key={observacion.id}
              observacion={observacion}
              puedeResolver={puedeResolver}
              onResolver={revision.onResolver}
            />
          ))}
        </ul>
      )}
      {revision.estado === "APROBADO" && resueltas.length > 0 && (
        <Boton
          variante="enlace"
          tamano="sm"
          aria-expanded={verResueltas}
          onClick={() => setVerResueltas((actual) => !actual)}
        >
          {verResueltas
            ? "Ocultar observaciones resueltas"
            : `💬 ${textoResueltas(resueltas.length)}`}
        </Boton>
      )}
      {anteriores.map((grupo) =>
        enviosAbiertos.includes(grupo.envio) ? (
          <div
            key={grupo.envio}
            className={`mt-1 rounded-lg border border-l-4 p-1 text-left ${CLASES_FAMILIA.exito.borde} ${CLASES_FAMILIA.exito.bordeIzquierdo}`}
            data-resueltas-envio={grupo.envio}
          >
            <ul
              className="flex flex-col gap-1"
              aria-label={`Observaciones resueltas del envío ${grupo.envio}`}
            >
              {grupo.observaciones.map((observacion) => (
                <ItemObservacion
                  key={observacion.id}
                  observacion={observacion}
                  puedeResolver={false}
                  onResolver={revision.onResolver}
                />
              ))}
            </ul>
            <Boton
              variante="enlace"
              tamano="sm"
              aria-expanded
              onClick={() => alternarEnvio(grupo.envio)}
            >
              Ocultar
            </Boton>
          </div>
        ) : (
          <Boton
            key={grupo.envio}
            variante="enlace"
            tamano="sm"
            aria-expanded={false}
            onClick={() => alternarEnvio(grupo.envio)}
          >
            {textoResueltasDeEnvio(grupo.observaciones.length, grupo.envio)}
          </Boton>
        ),
      )}
    </>
  );
};

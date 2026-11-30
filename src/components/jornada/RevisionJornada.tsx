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

import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import RowActions from "../ui/RowActions.tsx";
import { CLASES_FAMILIA } from "../common/familiasMensaje.ts";
import type { ObservacionRevision } from "../../interfaces/Aprobacion.ts";
import type { FilaJornada, SeccionJornada } from "../../interfaces/Jornada.ts";
import {
  EdicionJornada,
  RevisionJornada,
  textoAbiertas,
  type FilaObservable,
} from "./revisionJornada.ts";
import {
  apellidoDe,
  lineaRevisionResuelta,
  momentoCorto,
  motivoSinObservar,
  ordenarResueltas,
  textoRevisionesResueltas,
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

  return (
    <span className="inline-flex items-center gap-1">
      {revision?.esAprobador ? (
        <RowActions
          acciones={[
            {
              icono: "observar",
              etiqueta: "Agregar observación",
              tooltip: "Agregar observación de revisión",
              nombreAccesible: `Agregar observación ${fila.identificador}`,
              // Fuera de la revisión, apagado con «Solo durante la revisión» (2026-11-19).
              motivo: motivoSinObservar(revision.estado),
              onClick: () => revision.onObservar(fila),
            },
          ]}
        />
      ) : edicion ? (
        <RowActions
          acciones={[
            {
              icono: "editar",
              etiqueta: "Editar operativo",
              nombreAccesible: `Editar operativo ${fila.identificador}`,
              motivo: edicion.motivoDe(fila, seccion),
              onClick: () => edicion.onEditar(fila, seccion),
            },
          ]}
        />
      ) : null}
      {abiertas > 0 && (
        <Badge variante="warning" title={textoAbiertas(abiertas)}>
          {abiertas}
        </Badge>
      )}
    </span>
  );
};
/** «editado» junto al Id (2026-11-19): el operativo cambió desde la reapertura o la devolución. */
export const ChipEditado: FC<{ operativoId: number }> = ({ operativoId }) => {
  const revision = useContext(RevisionJornada);
  if (!revision?.editados?.has(operativoId)) return null;
  return (
    <Badge variante="info" className="ml-1 font-sans" title="Editado desde la reapertura o la devolución">
      editado
    </Badge>
  );
};

/** Una observación ABIERTA del Aprobador, en naranja; en DEVUELTO, con «Marcar resuelta». */
const ItemObservacion: FC<{
  observacion: ObservacionRevision;
  puedeResolver: boolean;
  onResolver: (observacion: ObservacionRevision) => void;
}> = ({ observacion, puedeResolver, onResolver }) => {
  const familia = CLASES_FAMILIA.advertencia;
  return (
    <li
      className={`flex items-start gap-2 rounded-field border border-l-4 p-2 text-xs ${familia.fondo} ${familia.borde} ${familia.bordeIzquierdo}`}
    >
      <span className="flex-1">
        <Badge variante="info" className="mr-1">
          Revisión
        </Badge>
        <strong>{observacion.autor}:</strong> {observacion.texto}
        <span className="block text-app-muted">{momentoCorto(observacion.creadaEn)}</span>
      </span>
      {puedeResolver && (
        <Button variante="soft" tamano="sm" onClick={() => onResolver(observacion)}>
          Marcar resuelta
        </Button>
      )}
    </li>
  );
};

/*
  EL CHIP «✓ N REVISIONES RESUELTAS» (2026-11-19, prototipo «Revisión resuelta», opción A). El enlace
  subrayado «💬 1 resuelta (envío 1)» se leía como un hipervínculo a otra página; es un control que
  despliega en el mismo sitio, así que va como chip verde tenue con ▼ (gira al abrir) y
  `aria-expanded`. Es un `<button>` propio: `Button` no tiene un chip de 24 px. Va en la familia
  tenue de éxito de la escala (`bg-exito-fondo`…). Abierto, una tarjeta con borde verde a la
  izquierda; se cierra con el mismo chip.
*/
const CLASE_CHIP_RESUELTAS =
  "mt-1 inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-badge border border-exito-borde bg-exito-fondo px-2 text-xs font-bold text-exito-texto no-underline hover:brightness-95";

/**
 * Las observaciones del Aprobador debajo de la fila. Las ABIERTAS se ven siempre, en naranja (en
 * DEVUELTO, quien llena las marca resueltas desde aquí). Las RESUELTAS —de este envío o de los
 * anteriores— empiezan plegadas en el chip «✓ N revisiones resueltas»; desplegadas, cada una dice
 * «<Apellido>: <texto>» y «dd/mm 9:20 AM · envío K». Lo desplegado es de cada operativo y no se guarda.
 */
export const ObservacionesDeFila: FC<{ fila: FilaObservable }> = ({ fila }) => {
  const revision = useContext(RevisionJornada);
  const [verResueltas, setVerResueltas] = useState(false);
  const observaciones = revision?.observacionesDe(fila) ?? [];
  if (!revision || observaciones.length === 0) return null;

  const puedeResolver = !revision.esAprobador && revision.estado === "DEVUELTO";
  const abiertas = observaciones.filter((observacion) => !observacion.resuelta);
  const resueltas = ordenarResueltas(observaciones.filter((observacion) => observacion.resuelta));

  return (
    <>
      {abiertas.length > 0 && (
        <ul
          className="mt-1 flex flex-col gap-1 text-left"
          aria-label={`Observaciones del Aprobador sobre ${fila.identificador}`}
        >
          {abiertas.map((observacion) => (
            <ItemObservacion
              key={observacion.id}
              observacion={observacion}
              puedeResolver={puedeResolver}
              onResolver={revision.onResolver}
            />
          ))}
        </ul>
      )}
      {resueltas.length > 0 && (
        <div className="flex flex-col items-start text-left">
          <button
            type="button"
            className={CLASE_CHIP_RESUELTAS}
            aria-expanded={verResueltas}
            onClick={() => setVerResueltas((actual) => !actual)}
          >
            {textoRevisionesResueltas(resueltas.length)}
            <span
              aria-hidden="true"
              className={`inline-block transition-transform ${verResueltas ? "rotate-180" : ""}`}
            >
              ▼
            </span>
          </button>
          {verResueltas && (
            <ul
              className={`mt-1 flex w-full flex-col gap-1.5 rounded-field border border-l-4 p-2 text-xs ${CLASES_FAMILIA.exito.fondo} ${CLASES_FAMILIA.exito.borde} ${CLASES_FAMILIA.exito.bordeIzquierdo}`}
              aria-label={`Revisiones resueltas de ${fila.identificador}`}
              data-revisiones-resueltas={resueltas.length}
            >
              {resueltas.map((observacion) => (
                <li key={observacion.id}>
                  <strong>{apellidoDe(observacion.autor)}:</strong> {observacion.texto}
                  <span className="block text-xs text-app-muted">
                    {lineaRevisionResuelta(observacion)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
};

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Matriz consolidada
 * Archivo: TablaMatriz.tsx
 * Responsabilidad: Dibujar los nueve formularios en una sola tabla continua.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UNA SOLA TABLA, CON LOS BANNERS COMO FILAS. Así lo dibuja FASE5 §4.3 y §5.3.
 *
 * La alternativa —nueve tablas, una por formulario— parece más ordenada y es peor: cada
 * tabla calcularía sus anchos de columna por su cuenta, y las once columnas quedarían
 * desalineadas entre secciones. La matriz es **un documento**, y en un documento las
 * columnas se leen en vertical de arriba abajo.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * NO LLEVA COLUMNA DE ACCIONES. El esquema dibuja un botón de emitir orden por fila, pero
 * `POST /operativos/:id/ordenes-servicio` es el contrato de **M-26**, y el plan no lo
 * lista entre los endpoints de este módulo. Se deja el hueco para P-05 en lugar de
 * adelantarlo aquí.
 *
 * LA CELDA CON ALERTA LA PINTA `CeldaAlerta`, el mismo componente de P-01 y P-02: el
 * Amarillo de Alerta lleva **siempre** el mensaje del servidor, en el `title` y como texto
 * visible cuando la celda está vacía (regla 6).
 *
 * PLANTILLA VISUAL (2026-10-24): el horario va en una línea que no se parte.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): la tabla va en `TableShell` (el marco de las tablas
 * que no son listas: filas agrupadas y fusionadas), el vacío es `EmptyState` con el mismo texto y
 * la carga, `Skeleton`. El horario se lee «18H00 a 23H30» (2026-12-04, `horarioOperativo.util.ts`),
 * los identificadores con `app-id` y «Nocturno» es un `Badge`.
 */

import type { FC } from "react";

import BannerFormulario from "./BannerFormulario.tsx";
import CeldaAlerta from "../cuadro/CeldaAlerta.tsx";
import NotasDeFila, { ProveedorNotas } from "../cuadro/NotasDeFila.tsx";
import { useAnclaDeFila } from "../../hooks/useAnclaDeFila.ts";
import FilaSinInformacion from "./FilaSinInformacion.tsx";
import type { FilaMatriz, SeccionMatriz } from "../../interfaces/Documento.ts";
import { CeldaAprobacion, EtiquetaPersonaMatriz } from "../cuadro/AprobacionPorPersona.tsx";
import { formatHorarioOperativo, horarioOperativoDeTexto } from "../../utils/horarioOperativo.util.ts";
import {
  agruparPorClave,
  ordenarPorPersona,
  ordenarPorPersonaYZona,
} from "../../utils/agrupacionForm8.util.ts";
import {
  esOperativoAgrupado,
  esRegistroPorZonas,
  lineasDeZona,
  type LineaDeZona,
} from "../../utils/zonasDelBloque.util.ts";
import GrupoPorZonas from "../cuadro/GrupoPorZonas.tsx";
import Badge from "../ui/Badge.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Skeleton from "../ui/Skeleton.tsx";
import { CeldaHorario, CeldaNumero, LineaSecundaria } from "../ui/Celda.tsx";
import { TableShell } from "../ui/Table.tsx";
import { LINEA_VEHICULO_DAF, TEXTO_VEHICULO_DAF } from "../../utils/jornadaAprobada.util.ts";
import LineaSinTramite from "../cuadro/LineaSinTramite.tsx";

/**
 * Las columnas de FASE5 §4.3, agrupadas (2026-11-27, plan `PLAN-tablas-completas.md`, D3): la tabla
 * va al ancho del panel, sin scroll ni columnas fijas. El teléfono va bajo cada persona, el punto
 * bajo la zonal («Lugar»), la institución bajo el tipo de control y la placa bajo el conductor
 * («Transporte»). El PDF y el Excel conservan sus columnas (D11).
 */
const COLUMNAS = [
  "Identificador",
  "Horario",
  "Personal",
  "Lugar",
  "Tipo de control",
  "Transporte",
  "Aprobación",
  "Observaciones",
];

/*
  BORDE QUE SEPARA UN OPERATIVO DEL ANTERIOR. 2026-09-14, a petición del negocio: cuando un
  operativo ocupa varios renglones (uno por persona), la línea entre operativos se leía igual
  que la línea entre las personas de un mismo operativo y no se distinguía dónde empezaba uno y
  terminaba otro. Se marca el borde SUPERIOR de la PRIMERA fila de cada operativo —la única que
  tiene celda en las doce columnas—, así el divisor cruza toda la tabla; la línea interna entre
  personas queda solo bajo Personal y Teléfono (las demás columnas van con `rowSpan`), y por
  contraste el corte de operativo se ve de un vistazo. daisyUI usa `border-collapse: separate`,
  así que este borde de celda no colapsa con el de abajo. `border-t` y `border-base-300` son del
  inventario (regla 1); es más marcado que la línea interna, que va en `base-300` al 62 %.
*/
const BORDE_OPERATIVO = "border-t border-base-300";

/** La celda del identificador: código del operativo (`app-id`), en una línea. */
const CLASE_IDENTIFICADOR = "app-id ds-sin-salto px-3 py-1 align-top";

/** «Nocturno» junto al horario: un distintivo, no un estado. */
const DistintivoNocturno: FC = () => (
  <Badge variante="ghost" className="mt-1">
    Nocturno
  </Badge>
);

type TablaMatrizProps = {
  secciones: SeccionMatriz[];
  mensajeVacio: string;
  /** Mientras se lee la matriz: barras de carga en lugar del vacío. */
  cargando?: boolean;
};

const TablaMatriz: FC<TablaMatrizProps> = ({ secciones, mensajeVacio, cargando = false }) => (
  /*
   * El desplazamiento vive **dentro** del contenedor, no en la página. Es el caso 8 del
   * plan: a 375 px las once columnas no caben de ninguna manera, y lo que no puede pasar
   * es que la página entera se desplace en horizontal y arrastre la navegación con ella.
   *
   * `ProveedorNotas` (2026-10-19): la nota «Comparte con X» lleva a la fila de X si está aquí.
   */
  <ProveedorNotas ids={secciones.flatMap((seccion) => seccion.filas.map((fila) => fila.id))}>
    {/*
      SIN `table-zebra`: esa clase alterna el fondo por `<tr>`, y aquí un operativo ocupa
      VARIOS `<tr>` (uno por persona), así que rayaba a las personas, no a los operativos —dos
      operativos seguidos podían salir del mismo gris—. La banda se pinta POR OPERATIVO en
      `Fila` (2026-09-14, a petición del negocio): gris y blanco alternos por operativo, para
      que cada uno se lea como un bloque distinto. Ver la banda en `Seccion`/`Fila`.
    */}
    <TableShell etiqueta="Matriz consolidada">
      <thead>
        <tr>
          {COLUMNAS.map((titulo) => (
            <th key={titulo} scope="col">
              {titulo}
            </th>
          ))}
        </tr>
      </thead>

      <tbody>
        {cargando && secciones.length === 0 ? (
          <tr className="ds-tabla-estado">
            <td colSpan={COLUMNAS.length}>
              <Skeleton filas={5} etiqueta={mensajeVacio} />
            </td>
          </tr>
        ) : secciones.length === 0 ? (
          <tr className="ds-tabla-estado">
            <td colSpan={COLUMNAS.length}>
              <EmptyState titulo={mensajeVacio} />
            </td>
          </tr>
        ) : (
          secciones.map((seccion) => (
            <Seccion
              key={seccion.codigo}
              seccion={seccion}
            />
          ))
        )}
      </tbody>
    </TableShell>
  </ProveedorNotas>
);

/**
 * Una sección: su banner, y debajo sus filas o su evidencia.
 *
 * Se usa un fragmento y no un `<tbody>` por sección para no romper el cálculo común de
 * anchos: varios `<tbody>` siguen alineados, pero el navegador los trata como grupos
 * independientes para el desplazamiento con teclado, y la matriz se lee de corrido.
 */
const Seccion: FC<{ seccion: SeccionMatriz }> = ({ seccion }) => (
  <>
    <BannerFormulario
      seccion={seccion}
      columnas={COLUMNAS.length}
    />

    {seccion.evidencia && (
      <FilaSinInformacion
        evidencia={seccion.evidencia}
        columnas={COLUMNAS.length}
      />
    )}

    {/*
      AGRUPACIÓN + BANDA POR OPERATIVO. Las filas con el mismo `grupo` son UN operativo: la
      patrulla, el registro por zonas y las copias del 8. EL GRUPO LO DECIDE EL SERVIDOR desde el
      2026-11-12 (`agrupacion-matriz.ts`, la misma función que combina las celdas del Excel y cuenta
      los operativos de la cabecera); aquí solo se junta por ese campo. La banda alterna por GRUPO
      —el grupo entero es un bloque—, reiniciando en cada sección.
    */}
    {agruparPorClave(seccion.filas, (fila) => fila.grupo).map((grupo, indiceGrupo) =>
      grupo.length === 1 ? (
        <Fila
          key={grupo[0].id}
          fila={grupo[0]}
          bandaGris={indiceGrupo % 2 === 0}
        />
      ) : esOperativoAgrupado(grupo) ? (
        <GrupoPorZonas
          key={grupo[0].id}
          filas={grupo}
          bandaGris={indiceGrupo % 2 === 0}
        />
      ) : grupo[0].esLote ? (
        <GrupoForm6
          key={grupo[0].id}
          filas={grupo}
          bandaGris={indiceGrupo % 2 === 0}
        />
      ) : (
        <GrupoForm8
          key={grupo[0].id}
          filas={grupo}
          bandaGris={indiceGrupo % 2 === 0}
        />
      ),
    )}
  </>
);

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN RENGLÓN POR PERSONA, COMO EN EL EXCEL DEL QUE NACE ESTE CUADRO. 2026-08-27.
 *
 * Un operativo con dos asignados ocupa dos renglones: nombre y teléfono tienen uno cada
 * uno, y **todo lo demás es una sola celda que los abarca** con `rowSpan`, porque es del
 * operativo y no de la persona. Así se lee en el instrumento aprobado, y así queda claro
 * a quién corresponde cada número: con los nombres unidos por coma y los teléfonos
 * unidos por coma, emparejarlos era contar con el dedo.
 *
 * SIN NADIE ASIGNADO SIGUE HABIENDO UNA FILA, con la celda de personal vacía: es la que
 * lleva el Amarillo de Alerta de ALV-01. Un operativo sin personal es el que más falta
 * hace ver.
 *
 * `rowSpan` SOLO SE EMITE CON MÁS DE UN RENGLÓN. Con uno —la mayoría de las filas— el
 * marcado queda idéntico al de antes de este cambio.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const Fila: FC<{ fila: FilaMatriz; bandaGris: boolean }> = ({
  fila,
  bandaGris,
}) => {
  const personas =
    fila.personal.length > 0
      ? fila.personal
      : [
          {
            funcionarioId: 0,
            nombre: "",
            telefono: null,
            esResponsable: false,
            horaInicio: "",
            horaFin: "",
          },
        ];

  const anclaDeFila = useAnclaDeFila();
  const { ancla, destello } = anclaDeFila(fila.id);

  // HORARIO POR PERSONA cuando los turnos difieren (2026-09-08): va bajo el nombre de cada una.
  const horarioPorPersona =
    fila.personal.length > 1 &&
    fila.personal.some(
      (p) =>
        p.horaInicio !== fila.personal[0].horaInicio ||
        p.horaFin !== fila.personal[0].horaFin,
    );
  const conNombre = personas.filter((persona) => persona.nombre);

  return (
    <tr
      // La fila es el ancla del operativo: la busca la nota «Comparte con X».
      {...ancla}
      className={`${destello}${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
    >
      <td className={`${CLASE_IDENTIFICADOR} ${BORDE_OPERATIVO}`}>
        {fila.identificador}
        <LineaSinTramite sinTramite={fila.sinTramite} />
      </td>
      <td className={`px-3 py-1 align-top ${BORDE_OPERATIVO}`}>
        <CeldaHorario horario={horarioOperativoDeTexto(fila.horario)} />
        {fila.esNocturno && <DistintivoNocturno />}
      </td>

      {/*
        TODAS LAS PERSONAS EN UNA CELDA (2026-11-27, D1 y D2): cada una con su teléfono (RN-34; que
        falte se dice con palabras), su horario si los turnos difieren y, en un compartido, su
        departamento. Conserva su `CeldaAlerta`: ALV-01 se emite cuando NO hay nadie.
      */}
      <CeldaAlerta alertas={fila.alertas} campo="personal" className={BORDE_OPERATIVO}>
        {conNombre.length > 0 ? (
          <ul className="ds-celda-personas">
            {conNombre.map((persona) => (
              <li key={persona.funcionarioId}>
                {persona.esResponsable ? `${persona.nombre} (R)` : persona.nombre}
                {horarioPorPersona && (
                  <LineaSecundaria>
                    <CeldaNumero>{formatHorarioOperativo(persona.horaInicio, persona.horaFin)}</CeldaNumero>
                  </LineaSecundaria>
                )}
                <LineaSecundaria rotulo="Tel.">
                  <CeldaNumero>{persona.telefono ?? "Sin teléfono"}</CeldaNumero>
                </LineaSecundaria>
                {/* Aprobación por persona (2026-11-19): en un operativo compartido, el departamento. */}
                <EtiquetaPersonaMatriz fila={fila} persona={persona} />
              </li>
            ))}
          </ul>
        ) : null}
      </CeldaAlerta>

      <RestoDeLaFila fila={fila} />
    </tr>
  );
};

/*
  Lo que es del operativo y no de la persona: una celda que abarca los renglones. Solo se
  pinta en la PRIMERA fila del operativo, así que todas sus celdas llevan el borde superior
  de separación (`BORDE_OPERATIVO`) para que el divisor cruce también estas columnas.
*/
const RestoDeLaFila: FC<{
  fila: FilaMatriz;
  abarca?: number;
  /** Centra las celdas: los grupos del 8 las fusionan y el dato va centrado en el bloque. */
  centrado?: boolean;
  /**
   * Registro por zonas (2026-10-28): una línea por zona —zonal, punto, tipo y sus identificadores—
   * que ocupa las tres columnas Zonal · Punto · Tipo; las instituciones, la unión del registro.
   */
  zonas?: { lineas: LineaDeZona[]; instituciones: string[] };
}> = ({ fila, abarca, centrado, zonas }) => (
  <>
    {zonas ? (
      // Registro por zonas: una línea por zona en Lugar y Tipo de control; debajo, las instituciones.
      <td className={`px-3 py-1 align-middle ${BORDE_OPERATIVO}`} rowSpan={abarca} colSpan={2}>
        <ul aria-label="Zonas del registro">
          {zonas.lineas.map((linea) => (
            <li key={linea.clave}>{linea.texto}</li>
          ))}
        </ul>
        {zonas.instituciones.length > 0 && (
          <LineaSecundaria>{zonas.instituciones.join(", ")}</LineaSecundaria>
        )}
      </td>
    ) : (
      <>
        {/* Lugar: la zonal y, debajo, el punto; la celda lleva la alerta del punto. */}
        <CeldaAlerta
          alertas={fila.alertas}
          campo="puntoEncuentro"
          rowSpan={abarca}
          className={BORDE_OPERATIVO}
          centrado={centrado}
        >
          {fila.zonales.length > 0 || fila.puntoEncuentro ? (
            <>
              {fila.zonales.join(", ")}
              {fila.puntoEncuentro && <LineaSecundaria>{fila.puntoEncuentro}</LineaSecundaria>}
            </>
          ) : null}
        </CeldaAlerta>

        {/* Tipo de control y, debajo, la institución (D3). */}
        <CeldaAlerta
          alertas={fila.alertas}
          campo="tipoControl"
          rowSpan={abarca}
          className={BORDE_OPERATIVO}
          centrado={centrado}
        >
          {fila.tipoControl || fila.instituciones.length > 0 ? (
            <>
              {fila.tipoControl}
              {fila.instituciones.length > 0 && (
                <LineaSecundaria>{fila.instituciones.join(", ")}</LineaSecundaria>
              )}
            </>
          ) : null}
        </CeldaAlerta>
      </>
    )}

    {/*
      Transporte: el conductor y, debajo, la placa. Con vehículo DAF y la jornada sin aprobar por
      todas las áreas (2026-12-09), neutro: la DAF todavía no tiene nada que asignar.
    */}
    {fila.esperaDaf && !fila.conductor ? (
      <td
        className={`px-3 py-1 ${centrado ? "align-middle text-center" : "align-top"} ${BORDE_OPERATIVO}`}
        rowSpan={abarca}
        data-transporte="vehiculoDaf"
      >
        {TEXTO_VEHICULO_DAF}
        <LineaSecundaria>{LINEA_VEHICULO_DAF}</LineaSecundaria>
      </td>
    ) : (
    <CeldaAlerta
      alertas={fila.alertas}
      campo="conductor"
      textoCorto="Sin asignar"
      rowSpan={abarca}
      className={BORDE_OPERATIVO}
      centrado={centrado}
    >
      {fila.conductor ? (
        <>
          {fila.conductor}
          <LineaSecundaria>
            <CeldaNumero>{fila.placa || "Sin asignar"}</CeldaNumero>
          </LineaSecundaria>
        </>
      ) : null}
    </CeldaAlerta>
    )}

    <td
      className={`px-3 py-1 ${centrado ? "align-middle text-center" : "align-top"} ${BORDE_OPERATIVO}`}
      rowSpan={abarca}
    >
      {/* La columna «Aprobación» (entrega unificada, 2026-11-19): la misma celda de la Jornada. */}
      <CeldaAprobacion fila={fila} />
    </td>

    {/*
      OBSERVACIONES SIN ALERTA (2026-09-14). Ya no es `CeldaAlerta`: la única alerta que tenía
      —ALV-05, «este operativo no tiene ninguna nota»— se retiró por ruido a petición del
      negocio, así que cuando no hay notas la celda queda VACÍA (ni «—» ni mensaje ni el
      Amarillo de Alerta). Notas independientes (bitácora, 2026-09-09): cada una en su renglón.
      COMO TARJETAS (2026-10-19, plan «notas-jornada-matriz»): `NotasDeFila` → `NotasObservacion`,
      con la nota «Comparte con X», que lleva a la fila de X. Sin notas, «—».
    */}
    <td
      className={`px-2 py-1 ${centrado ? "align-middle text-center" : "align-top"} ${BORDE_OPERATIVO}`}
      rowSpan={abarca}
    >
      <NotasDeFila fila={fila} />
    </td>
  </>
);

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LAS COPIAS DEL FORMULARIO 8, AGRUPADAS. 2026-09-14, a petición del negocio.
 *
 * El 8 genera N operativos idénticos de UNA persona (solo cambia el identificador). Se pintan
 * como UN bloque: el IDENTIFICADOR baja a la fila de cada operativo (IG-002, IG-003…) y TODO lo
 * demás se fusiona en una celda que abarca el grupo (`rowSpan`), con el personal mostrando
 * «Nombre (n)». Reutiliza `RestoDeLaFila` para las columnas del operativo; el borde superior de
 * separación va en la PRIMERA fila del grupo, como en `Fila`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const GrupoForm8: FC<{ filas: FilaMatriz[]; bandaGris: boolean }> = ({
  filas,
  bandaGris,
}) => {
  const cabeza = filas[0];
  const persona = cabeza.personal[0];
  const total = filas.length;
  const nombreConConteo = `${persona.esResponsable ? `${persona.nombre} (R)` : persona.nombre} (${total})`;
  const anclaDeFila = useAnclaDeFila();

  return (
    <>
      {filas.map((fila, indice) => (
        <tr
          key={fila.id}
          {...anclaDeFila(fila.id).ancla}
          className={`${anclaDeFila(fila.id).destello}${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
        >
          {/* El identificador NO se fusiona: una fila por operativo. Borde solo en la primera. */}
          <td
            className={`${CLASE_IDENTIFICADOR}${indice === 0 ? ` ${BORDE_OPERATIVO}` : ""}`}
          >
            {fila.identificador}
            <LineaSinTramite sinTramite={fila.sinTramite} />
          </td>

          {/* Todo lo demás se fusiona en la primera fila, abarca el grupo y va CENTRADO. */}
          {indice === 0 && (
            <>
              <td className={`px-3 py-1 align-top ${BORDE_OPERATIVO}`} rowSpan={total}>
                <CeldaHorario horario={horarioOperativoDeTexto(cabeza.horario)} />
                {cabeza.esNocturno && <DistintivoNocturno />}
              </td>

              <CeldaAlerta
                alertas={cabeza.alertas}
                campo="personal"
                rowSpan={total}
                className={BORDE_OPERATIVO}
              >
                {nombreConConteo}
                <LineaSecundaria rotulo="Tel.">
                  <CeldaNumero>{persona.telefono ?? "Sin teléfono"}</CeldaNumero>
                </LineaSecundaria>
              </CeldaAlerta>

              <RestoDeLaFila
                fila={cabeza}
                abarca={total}
                centrado
              />
            </>
          )}
        </tr>
      ))}
    </>
  );
};

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA PATRULLA DEL FORM 5/6, AGRUPADA. 2026-09-17, a petición del negocio.
 *
 * Personas DISTINTAS del mismo registro-lote (`grupoRegistro`): la PATRULLA del 5/6 (una por área,
 * IGNECU/ITNECU/INECU) y el REGISTRO del 8 (varias personas, cada una con sus copias). Se pintan
 * como UN bloque: el IDENTIFICADOR baja a la fila de cada código; la PERSONA y el TELÉFONO se
 * fusionan POR PERSONA —con «(n)» cuando lleva varios operativos—; el resto —horario, zonal, punto,
 * tipo, conductor…— se fusiona con `rowSpan`. Reutiliza `RestoDeLaFila`; el borde de separación va
 * en la PRIMERA fila del grupo, como en `Fila`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const GrupoForm6: FC<{ filas: FilaMatriz[]; bandaGris: boolean }> = ({
  filas: llegadas,
  bandaGris,
}) => {
  const idDePersona = (fila: FilaMatriz): string =>
    String(fila.personal[0]?.funcionarioId ?? `sin-${fila.id}`);
  // Los códigos de cada persona, SEGUIDOS (2026-10-26): ver `ordenarPorPersona`. En un registro por
  // zonas (2026-10-28), además, la zona principal primero y cada zona con sus códigos juntos.
  const porZonas = esRegistroPorZonas(llegadas[0]);
  const filas = porZonas
    ? ordenarPorPersonaYZona(
        llegadas,
        idDePersona,
        (fila) => fila.zonales.join(", "),
        (fila) => fila.esZonaPrincipal,
        (fila) => fila.identificador,
      )
    : ordenarPorPersona(llegadas, idDePersona, (fila) => fila.identificador);
  const cabeza = filas[0];
  const zonas = porZonas
    ? {
        lineas: lineasDeZona(filas, {
          zonal: (fila) => fila.zonales.join(", "),
          punto: (fila) => fila.puntoEncuentro,
          tipo: (fila) => fila.tipoControl,
          identificador: (fila) => fila.identificador,
          esPrincipal: (fila) => fila.esZonaPrincipal,
        }),
        instituciones: [...new Set(filas.flatMap((fila) => fila.instituciones))],
      }
    : undefined;
  const total = filas.length;
  const anclaDeFila = useAnclaDeFila();

  // HORARIO POR PERSONA cuando las ventanas de los códigos difieren (RN-66): el horario baja por
  // fila (cada código el suyo) en vez de fusionarse; si todas coinciden, se fusiona como antes.
  const horarioPorPersona = new Set(filas.map((fila) => fila.horario)).size > 1;

  // FUSIÓN POR PERSONA (2026-09-21). Una persona puede traer VARIOS códigos: las copias del 8
  // comparten funcionario (el mismo inspector con «cantidad de operativos» N). El nombre, el
  // teléfono y —si difiere— el horario se fusionan por persona en vez de repetirse por fila, y el
  // nombre muestra el total de operativos de esa persona: «VILLAVICENCIO VACA MIGUEL ANGEL (2)».
  // En la patrulla cada persona trae UN código (n=1): no se muestra el conteo y el marcado queda
  // idéntico al de antes. Los códigos de una persona van contiguos porque `ordenarPorPersona` los
  // juntó arriba: así el `rowSpan` calza aunque el servidor los entregue intercalados.
  const conteoPorPersona = new Map<string, number>();
  for (const fila of filas) {
    const clave = idDePersona(fila);
    conteoPorPersona.set(clave, (conteoPorPersona.get(clave) ?? 0) + 1);
  }

  return (
    <>
      {filas.map((fila, indice) => {
        const persona = fila.personal[0];
        // Cuántos códigos lleva esta persona, y si esta es su PRIMERA fila (donde se pintan sus
        // celdas fusionadas). El resto de sus filas las cubre el `rowSpan`.
        const codigosDeLaPersona = conteoPorPersona.get(idDePersona(fila)) ?? 1;
        const abarcaPersona =
          codigosDeLaPersona > 1 ? codigosDeLaPersona : undefined;
        const esPrimeraDeLaPersona =
          filas.findIndex((otra) => idDePersona(otra) === idDePersona(fila)) ===
          indice;
        // El nombre con «(R)» del responsable y «(n)» cuando la persona lleva varios operativos.
        const etiquetaPersonal = persona?.nombre
          ? (persona.esResponsable ? `${persona.nombre} (R)` : persona.nombre) +
            (codigosDeLaPersona > 1 ? ` (${codigosDeLaPersona})` : "")
          : null;

        return (
          <tr
            key={fila.id}
            {...anclaDeFila(fila.id).ancla}
            className={`${anclaDeFila(fila.id).destello}${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
          >
            {/* Identificador POR FILA: cada persona lleva su propio código por área. */}
            <td
              className={`${CLASE_IDENTIFICADOR}${indice === 0 ? ` ${BORDE_OPERATIVO}` : ""}`}
            >
              {fila.identificador}
              <LineaSinTramite sinTramite={fila.sinTramite} />
            </td>

            {/* Horario: fusionado si las ventanas coinciden; POR PERSONA si difieren (RN-66),
                abarcando las copias de cada quien. */}
            {horarioPorPersona ? (
              esPrimeraDeLaPersona && (
                <td
                  className={`px-3 py-1 align-top${indice === 0 ? ` ${BORDE_OPERATIVO}` : ""}`}
                  rowSpan={abarcaPersona}
                >
                  <CeldaHorario horario={horarioOperativoDeTexto(fila.horario)} />
                  {indice === 0 && fila.esNocturno && (
                    <DistintivoNocturno />
                  )}
                </td>
              )
            ) : (
              indice === 0 && (
                <td className={`px-3 py-1 align-top ${BORDE_OPERATIVO}`} rowSpan={total}>
                  <CeldaHorario horario={horarioOperativoDeTexto(cabeza.horario)} />
                  {cabeza.esNocturno && (
                    <DistintivoNocturno />
                  )}
                </td>
              )
            )}

            {/* Personal y teléfono se fusionan POR PERSONA: solo en su primera fila, con «(n)» en
                el nombre cuando la persona lleva varios operativos (las copias del 8). Arriba a la
                izquierda (2026-10-26), como en las demás filas; antes iban centrados. */}
            {esPrimeraDeLaPersona && (
              <CeldaAlerta
                alertas={fila.alertas}
                campo="personal"
                rowSpan={abarcaPersona}
                className={indice === 0 ? BORDE_OPERATIVO : undefined}
              >
                {etiquetaPersonal}
                <LineaSecundaria rotulo="Tel.">
                  <CeldaNumero>{persona?.telefono ?? "Sin teléfono"}</CeldaNumero>
                </LineaSecundaria>
                <EtiquetaPersonaMatriz fila={fila} persona={persona} />
              </CeldaAlerta>
            )}

            {/* El resto del operativo, fusionado para toda la patrulla. */}
            {indice === 0 && (
              <RestoDeLaFila
                fila={cabeza}
                abarca={total}
                centrado
                zonas={zonas}
              />
            )}
          </tr>
        );
      })}
    </>
  );
};

export default TablaMatriz;

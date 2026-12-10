/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del día (P-13)
 * Archivo: TablaJornada.tsx
 * Responsabilidad: Dibujar los nueve formularios en una sola tabla, con su acción.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES UNA COPIA DE `matriz/TablaMatriz.tsx`, Y SE COPIA EN LUGAR DE COMPARTIRSE.
 *
 * La diferencia entre las dos es exactamente lo que no se puede filtrar por una
 * propiedad opcional: **esta tabla tiene columna de acciones y aquella no la tiene por
 * decisión escrita**. Añadirle a `TablaMatriz` un `mostrarAcciones` opcional habría
 * puesto un camino hacia la escritura dentro de la pantalla del Director, que es
 * precisamente la que no debe tener ninguno.
 *
 * El coste es real y conviene nombrarlo: dos tablas que se parecen pueden divergir. Se
 * asume a cambio de que un cambio aquí no pueda alcanzar a P-04.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * UNA SOLA TABLA, CON LOS BANNERS COMO FILAS. La alternativa —nueve tablas— parece más
 * ordenada y es peor: cada una calcularía sus anchos por su cuenta y las columnas
 * quedarían desalineadas entre secciones. Se lee en vertical, de arriba abajo.
 *
 * LA CELDA CON ALERTA LA PINTA `CeldaAlerta`, el mismo componente de P-01, P-02 y P-04:
 * el Amarillo de Alerta lleva **siempre** el mensaje del servidor, en el `title` y como
 * texto visible cuando la celda está vacía (regla 6). Ese sí se comparte: no es una
 * pieza de la matriz, es la forma en que este sistema pinta una alerta.
 *
 * PLANTILLA VISUAL (2026-10-24). El horario va en una línea que no se parte, con la notación del cuadro
 * desde el 2026-12-04 («08H00 a 16H30», `horarioOperativo.util.ts`). «Agregar personal» es una acción
 * de fila con su tooltip (`RowActions`), con el «Falta …» debajo como siempre. Y si NINGUNA sección de lo que se muestra
 * concede el camino (`puedeEditarPersonal`), la columna Acciones no se pinta: era una columna
 * entera vacía para quien solo consulta.
 *
 * DESIGN SYSTEM (2026-11-26): las filas agrupadas y fusionadas no son una lista, así que la tabla va
 * en `TableShell` (el marco y la cabecera del DS) dentro del `DataPanel` de la página; sin
 * secciones, `EmptyState` con el mensaje de siempre; los identificadores con `app-id`.
 */

import { createContext, useContext, type FC } from "react";

import Badge from "../ui/Badge.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import RowActions from "../ui/RowActions.tsx";
import { CeldaHorario, LineaSecundaria } from "../ui/Celda.tsx";
import { TableShell } from "../ui/Table.tsx";
import BannerJornada from "./BannerJornada.tsx";
import CeldaAlerta from "../cuadro/CeldaAlerta.tsx";
import { nombreConCargo } from "../cuadro/NombreConCargo.tsx";
import NotasDeFila, { ProveedorNotas } from "../cuadro/NotasDeFila.tsx";
import { AccionesRevision, ChipEditado, ObservacionesDeFila } from "./RevisionJornada.tsx";
import { PorPersonaJornada, RevisionJornada, useHayEdicion, useHayRevision } from "./revisionJornada.ts";
import { textoDeAlerta } from "../../interfaces/Alerta.ts";
import { transporteDeFila } from "../../utils/alertasJornada.util.ts";
import { CeldaAprobacion, EtiquetaDepartamento } from "../cuadro/AprobacionPorPersona.tsx";
import {
  etiquetaDepartamentoPersona,
  sinAporteDelDepartamento,
} from "../../utils/aprobacion.util.ts";
import type { RolDepartamental } from "../../config/env.ts";
import GrupoPorZonas from "../cuadro/GrupoPorZonas.tsx";
import { useAnclaDeFila } from "../../hooks/useAnclaDeFila.ts";
import FilaSinCarga from "./FilaSinCarga.tsx";
import type { FilaJornada, SeccionJornada } from "../../interfaces/Jornada.ts";
import type { AreaPersonal } from "../../interfaces/Formulario.ts";
import { NOMBRE_AREA } from "../../utils/personal.util.ts";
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
import LineaSinTramite from "../cuadro/LineaSinTramite.tsx";

/**
 * Clave de fusión de las copias del formulario 8 (mismo criterio que `TablaMatriz`): los
 * operativos de UNA sola persona idénticos salvo el identificador se agrupan. `null` = no se
 * agrupa. Se comparan TODOS los campos que se fusionan, incluida el área pendiente del rol.
 */
const claveDeFusion = (fila: FilaJornada): string | null => {
  // PATRULLA (Form 5/6): mismo criterio que `TablaMatriz`. Los operativos de un mismo
  // registro-lote (`grupoRegistro`) se agrupan como «una sola patrulla», cada persona con su
  // código por área en su fila. Incluye las columnas fusionadas para que la celda combinada nunca
  // mienta. Van SIN persona ni identificador (bajan por fila).
  //
  // Y SIN observaciones (2026-09-17): la bitácora es por operativo y la persona que APORTA el DMIT
  // (INECU) nace sin notas propias, mientras el registrante (IGNECU/ITNECU) sí las tiene. Si
  // entrara en la clave, el aportado quedaría siempre en un grupo aparte en cuanto la patrulla
  // tuviera una nota. La celda fusionada muestra las notas de coordinación del registrante.
  // REGISTRO POR ZONAS DEL 8 (2026-10-28): UN bloque por registro. Zonal, punto, tipo e
  // instituciones cambian por zona y NO parten el bloque: se dicen en una línea por zona.
  if (esRegistroPorZonas(fila)) {
    return JSON.stringify([
      "ZONAS",
      fila.grupoRegistro,
      fila.esNocturno,
      fila.esAdicional,
      fila.conductor,
      fila.placa,
      fila.estadoTransporte,
    ]);
  }
  if (fila.esLote) {
    // SIN `areasPendientesDelRol` (2026-09-21): se calcula POR OPERATIVO —cada código de una
    // persona reclama las áreas que ÉL no tiene—, así que difiere entre los códigos de la misma
    // patrulla (el IGNECU «reclama» Instrucción aunque el INECU ya la cubra). Si entrara en la
    // clave, partiría la patrulla en filas sueltas —lo reportado—. La fusión muestra el pendiente
    // COLECTIVO de la patrulla (ver `GrupoForm6`). Mismo criterio que `TablaMatriz`.
    // Y SIN `horario` (2026-09-21): el `grupoRegistro` YA identifica a la patrulla, y cada persona
    // lleva su ventana EFECTIVA (RN-66), que puede diferir (el aporte del DMIT a otra hora). Con el
    // horario en la clave, ese código se saldría de la patrulla y se pintaría aparte. Baja POR
    // PERSONA cuando difiere (ver `GrupoForm6`).
    return JSON.stringify([
      "F6",
      fila.grupoRegistro,
      fila.esNocturno,
      fila.esAdicional,
      fila.zonales,
      fila.puntoEncuentro,
      fila.tipoControl,
      fila.instituciones,
      fila.conductor,
      fila.placa,
      fila.estadoTransporte,
    ]);
  }
  if (fila.personal.length !== 1) return null;
  const persona = fila.personal[0];
  return JSON.stringify([
    "F8",
    persona.funcionarioId,
    persona.horaInicio,
    persona.horaFin,
    fila.horario,
    fila.esNocturno,
    fila.esAdicional,
    fila.zonales,
    fila.puntoEncuentro,
    fila.tipoControl,
    fila.instituciones,
    fila.conductor,
    fila.placa,
    fila.estadoTransporte,
    fila.observaciones,
    fila.areasPendientesDelRol,
  ]);
};

/**
 * Las columnas del cuadro, más la de acciones. TABLAS COMPLETAS (2026-11-27, plan
 * `PLAN-tablas-completas.md`, D3): la tabla va al ancho del panel, sin scroll ni columnas fijas, y
 * para que entre los datos van agrupados: el teléfono bajo cada persona, el punto bajo la zonal
 * («Lugar»), la institución bajo el tipo de control y la placa bajo el conductor («Transporte»).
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
  "Acciones",
];

/*
  BORDE QUE SEPARA UN OPERATIVO DEL ANTERIOR. 2026-09-14, a petición del negocio (mismo cambio
  que `TablaMatriz`). Cuando un operativo ocupa varios renglones —uno por persona—, la línea
  entre operativos se leía igual que la línea entre las personas de un mismo operativo. Se marca
  el borde SUPERIOR de la PRIMERA fila de cada operativo —la única con celda en las trece
  columnas—, así el divisor cruza toda la tabla. daisyUI usa `border-collapse: separate`, así que
  este borde de celda no colapsa con el de abajo. `border-t` y `border-base-300` son del
  inventario (regla 1).
*/
const BORDE_OPERATIVO = "border-t border-base-300";

/**
 * ¿Se pinta la columna Acciones? (plantilla visual, 2026-10-24). La decide la tabla —alguna
 * sección con `puedeEditarPersonal`— y la leen las filas, que están varios niveles más abajo.
 */
const ConAcciones = createContext(true);

/** ¿Todas las áreas aprobaron? Sin eso la DAF no asigna y Transporte se lee neutro (2026-12-09). */
const JornadaAprobada = createContext(true);

type TablaJornadaProps = {
  secciones: SeccionJornada[];
  mensajeVacio: string;
  /** Abre el panel de personal de una fila. Solo se ofrece donde el acceso lo permite. */
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  /** RN-58. Con el cuadro cerrado no se asigna personal, y el botón lo dice. */
  bloqueado: boolean;
  motivoBloqueo: string | null;
  /**
   * Los operativos recién editados (2026-11-16): sus filas se pintan con `app-fila-editada` un
   * momento. Varios cuando el registro tiene varios códigos (patrulla, zonas).
   */
  editados?: readonly number[];
  /**
   * El departamento de la jornada (2026-11-18): un formulario al que APORTA sin personal dice
   * «<departamento> no aportó personal en este formulario». Sin él, «Su departamento».
   */
  departamentoNombre?: string | null;
  /**
   * `isJornadaAprobada` (2026-12-09): sin la jornada aprobada por todas las áreas, el vehículo DAF
   * sin conductor dice «Vehículo DAF · Se asigna cuando se apruebe la jornada». Sin dato, aprobada.
   */
  jornadaAprobada?: boolean;
};

const TablaJornada: FC<TablaJornadaProps> = ({
  secciones,
  mensajeVacio,
  onEditarPersonal,
  bloqueado,
  motivoBloqueo,
  editados,
  departamentoNombre,
  jornadaAprobada = true,
}) => {
  // Sin ninguna sección donde se asigne personal desde aquí, la columna Acciones sobra. Con la
  // aprobación de la jornada (2026-11-12) va siempre: lleva el ✎ y el 💬 de cada fila. Y desde el
  // 2026-11-16 también si se mira un formulario propio (ESCRITURA): lleva su ✎ «Editar operativo».
  const hayRevision = useHayRevision();
  const hayEdicion = useHayEdicion();
  const conAcciones =
    hayRevision ||
    secciones.some(
      (seccion) =>
        seccion.puedeEditarPersonal || (hayEdicion && seccion.acceso === "ESCRITURA"),
    );
  const columnas = conAcciones
    ? COLUMNAS
    : COLUMNAS.filter((titulo) => titulo !== "Acciones");

  return (
    /*
     * El desplazamiento vive **dentro** del contenedor, no en la página: a 375 px las doce
     * columnas no caben de ninguna manera, y lo que no puede pasar es que la página entera
     * se desplace en horizontal y arrastre la navegación con ella.
     *
     * `ProveedorNotas` (2026-10-19): la nota «Comparte con X» lleva a la fila de X si está aquí.
     */
    <ConAcciones.Provider value={conAcciones}>
    <JornadaAprobada.Provider value={jornadaAprobada}>
    <ProveedorNotas
      ids={secciones.flatMap((seccion) => seccion.filas.map((fila) => fila.id))}
      editados={editados}
    >
    <TableShell etiqueta="Jornada del día">
      {/*
        SIN `table-zebra`: esa clase alterna el fondo por `<tr>`, y aquí un operativo ocupa
        VARIOS `<tr>` (uno por persona), así que rayaba a las personas, no a los operativos —dos
        operativos seguidos podían salir del mismo gris—. La banda se pinta POR OPERATIVO en
        `Fila` (2026-09-14, mismo cambio que `TablaMatriz`): gris y blanco alternos por operativo.
      */}
        <thead>
          <tr>
            {columnas.map((titulo) => (
              <th key={titulo} scope="col">
                {titulo}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {secciones.length === 0 ? (
            <tr>
              <td colSpan={columnas.length}>
                <EmptyState titulo={mensajeVacio} />
              </td>
            </tr>
          ) : (
            secciones.map((seccion) => (
              <Seccion
                key={seccion.codigo}
                seccion={seccion}
                columnas={columnas.length}
                onEditarPersonal={onEditarPersonal}
                bloqueado={bloqueado}
                motivoBloqueo={motivoBloqueo}
                departamentoNombre={departamentoNombre}
              />
            ))
          )}
        </tbody>
    </TableShell>
    </ProveedorNotas>
    </JornadaAprobada.Provider>
    </ConAcciones.Provider>
  );
};

/**
 * Una sección: su banner, y debajo sus filas o su evidencia.
 *
 * Fragmento y no un `<tbody>` por sección, para no romper el cálculo común de anchos:
 * varios `<tbody>` siguen alineados, pero el navegador los trata como grupos
 * independientes para el desplazamiento con teclado, y la jornada se lee de corrido.
 */
/** Las columnas de la tabla sin «Acciones»: con más, la tabla pinta la acción de personal. */
const COLUMNAS_SIN_ACCIONES = COLUMNAS.length - 1;

/**
 * El pendiente COLECTIVO de un registro: un área le falta solo si no la cubre NINGUNO de sus códigos
 * (la intersección), como en la patrulla (`GrupoForm6`).
 */
/**
 * La etiqueta de departamento bajo el nombre (2026-11-19), solo en un operativo con personal de
 * varios departamentos (`aprobacionCompartida`). El Aprobador lee a quién aprueba él.
 */
const EtiquetaDePersona: FC<{
  fila: Pick<FilaJornada, "aprobacionCompartida" | "aprobacionOperativo">;
  persona?: {
    departamento?: RolDepartamental;
    departamentoNombre?: string;
    aprobacion?: { estado: string };
  };
}> = ({ fila, persona }) => {
  const vista = useContext(PorPersonaJornada);
  const compartido = fila.aprobacionOperativo?.compartido ?? Boolean(fila.aprobacionCompartida);
  if (!compartido || !persona) return null;
  // Texto corto y tooltip con el nombre completo (2026-11-19); sin Aprobador, borde punteado.
  const etiqueta = etiquetaDepartamentoPersona(persona, vista.departamento, vista.esAprobador);
  return etiqueta ? <EtiquetaDepartamento {...etiqueta} /> : null;
};

const pendienteComun = (filas: readonly FilaJornada[]): AreaPersonal[] =>
  filas
    .map((fila) => fila.areasPendientesDelRol)
    .reduce((comunes, propias) => comunes.filter((area) => propias.includes(area)));

const Seccion: FC<{
  seccion: SeccionJornada;
  /** Cuántas columnas pinta la tabla (sin Acciones si nadie asigna personal). */
  columnas: number;
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  bloqueado: boolean;
  motivoBloqueo: string | null;
  departamentoNombre?: string | null;
}> = ({ seccion, columnas, onEditarPersonal, bloqueado, motivoBloqueo, departamentoNombre }) => (
  <>
    <BannerJornada
      seccion={seccion}
      columnas={columnas}
    />

    {/*
      APORTE SIN PERSONAL (2026-11-18): en un formulario de otro departamento al que este solo aporta
      (el 4 y el 6 para Instrucción), estar vacío no es información faltante: se dice en neutro. El
      rojo «no fue ingresada» queda para los formularios propios. Desde el 2026-11-19, solo si el
      formulario es compartido y el departamento no tiene personas en él (`sinAporteDelDepartamento`).
    */}
    {sinAporteDelDepartamento(seccion) ? (
      <tr className="text-sm italic text-app-muted" data-aporte-sin-personal="">
        <td colSpan={columnas} className="px-3 py-2">
          {departamentoNombre ?? "Su departamento"} no aportó personal en este formulario.
        </td>
      </tr>
    ) : (
      seccion.evidencia && (
        <FilaSinCarga
          evidencia={seccion.evidencia}
          columnas={columnas}
        />
      )
    )}

    {/*
      AGRUPACIÓN DEL FORMULARIO 8 + BANDA POR OPERATIVO. Las copias del 8 se juntan en un grupo
      (mismo criterio que `TablaMatriz`); los demás quedan en grupos de uno. La banda alterna por
      GRUPO, reiniciando en cada sección.
    */}
    {agruparPorClave(seccion.filas, claveDeFusion).map((grupo, indiceGrupo) =>
      grupo.length === 1 ? (
        <Fila
          key={grupo[0].id}
          fila={grupo[0]}
          seccion={seccion}
          onEditarPersonal={onEditarPersonal}
          bloqueado={bloqueado}
          motivoBloqueo={motivoBloqueo}
          bandaGris={indiceGrupo % 2 === 0}
        />
      ) : esOperativoAgrupado(grupo) ? (
        // Registro por zonas (1 o N zonas, 2026-11-06): la MISMA estructura de la Matriz.
        <GrupoPorZonas
          key={grupo[0].id}
          filas={grupo}
          bandaGris={indiceGrupo % 2 === 0}
          acciones={
            columnas > COLUMNAS_SIN_ACCIONES
              ? (cabeza, filas) => (
                  <>
                    <AccionesRevision fila={cabeza} seccion={seccion} />
                    <AccionDePersonal
                      fila={cabeza}
                      seccion={seccion}
                      onEditarPersonal={onEditarPersonal}
                      bloqueado={bloqueado}
                      motivoBloqueo={motivoBloqueo}
                      areasPendientes={pendienteComun(filas)}
                    />
                  </>
                )
              : undefined
          }
        />
      ) : grupo[0].esLote ? (
        <GrupoForm6
          key={grupo[0].id}
          filas={grupo}
          seccion={seccion}
          onEditarPersonal={onEditarPersonal}
          bloqueado={bloqueado}
          motivoBloqueo={motivoBloqueo}
          bandaGris={indiceGrupo % 2 === 0}
        />
      ) : (
        <GrupoForm8
          key={grupo[0].id}
          filas={grupo}
          seccion={seccion}
          onEditarPersonal={onEditarPersonal}
          bloqueado={bloqueado}
          motivoBloqueo={motivoBloqueo}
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
 * Es el mismo cambio que P-01, P-02 y P-04, y llega a P-13 dos días después por decisión
 * del negocio. Nombre y teléfono tienen un renglón cada uno; **todo lo demás es una sola
 * celda que los abarca** con `rowSpan`, porque es del operativo y no de la persona.
 *
 * LA ACCIÓN VA EN EL PRIMER RENGLÓN Y ABARCA LOS DEMÁS. «Agregar personal» es del
 * operativo: repetirlo por persona ofrecería tres botones que abren el mismo panel, y el
 * tercero parecería hacer algo distinto.
 *
 * SIN NADIE ASIGNADO SIGUE HABIENDO UNA FILA, con la celda de personal vacía: es la que
 * lleva ALV-01. Un operativo sin personal es el que más falta hace ver —y en esta
 * pantalla, además, es el que el DMIT viene a resolver—.
 *
 * `rowSpan` SOLO SE EMITE CON MÁS DE UN RENGLÓN: con uno, el marcado queda idéntico al
 * de antes de este cambio.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const Fila: FC<{
  fila: FilaJornada;
  seccion: SeccionJornada;
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  bloqueado: boolean;
  motivoBloqueo: string | null;
  bandaGris: boolean;
}> = ({
  fila,
  seccion,
  onEditarPersonal,
  bloqueado,
  motivoBloqueo,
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
            cargo: null,
            esResponsable: false,
            horaInicio: "",
            horaFin: "",
          },
        ];

  const anclaDeFila = useAnclaDeFila();

  // HORARIO POR PERSONA cuando los turnos difieren (2026-09-08): va bajo el nombre de cada una.
  const horarioPorPersona =
    fila.personal.length > 1 &&
    fila.personal.some(
      (p) =>
        p.horaInicio !== fila.personal[0].horaInicio ||
        p.horaFin !== fila.personal[0].horaFin,
    );

  const { ancla, destello } = anclaDeFila(fila.id);
  const conNombre = personas.filter((persona) => persona.nombre);

  return (
    <tr
      // La fila es el ancla del operativo: la busca la nota «Comparte con X».
      {...ancla}
      className={`${destello}${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
    >
      <td className={`app-id ds-sin-salto px-3 py-1 align-top ${BORDE_OPERATIVO}`}>
        {fila.identificador}
        <LineaSinTramite sinTramite={fila.sinTramite} />
        <ChipEditado operativoId={fila.id} />
      </td>
      <td className={`px-3 py-1 align-top ${BORDE_OPERATIVO}`}>
        <CeldaHorario horario={horarioOperativoDeTexto(fila.horario)} />
        {fila.esNocturno && (
          <Badge variante="ghost" className="mt-1">
            Nocturno
          </Badge>
        )}
      </td>

      {/*
        TODAS LAS PERSONAS EN UNA CELDA (2026-11-27, D1 y D2): cada una con su cargo, su teléfono
        (RN-34, sale del maestro; que falte se dice con palabras) y, si los turnos difieren, su horario.
        Conserva su `CeldaAlerta`: ALV-01 se emite cuando NO hay nadie, y entonces va vacía.
      */}
      <CeldaAlerta alertas={fila.alertas} campo="personal" className={BORDE_OPERATIVO}>
        {conNombre.length > 0 ? (
          <ul className="ds-celda-personas">
            {conNombre.map((persona) => (
              <li key={persona.funcionarioId}>
                {nombreConCargo(
                  persona.esResponsable ? `${persona.nombre} (R)` : persona.nombre,
                  persona.cargo,
                  {
                    telefono: persona.telefono ?? "Sin teléfono",
                    horario: horarioPorPersona ? formatHorarioOperativo(persona.horaInicio, persona.horaFin) : null,
                  },
                )}
                <EtiquetaDePersona fila={fila} persona={persona} />
              </li>
            ))}
          </ul>
        ) : seccion.acceso === "LECTURA" ? (
          /*
            ═══════════════════════════════════════════════════════════════════
            VACÍO NO ES «NO HAY NADIE». Regla 6, y aquí importa más que de costumbre.

            Desde el 2026-09-01 el servidor **no envía el personal de las secciones
            que este rol solo lee**: es lo que hace defendible haber abierto la
            jornada a los tres departamentos sin devolver el cuadro al WhatsApp.
            Ver `jornada.service.ts`.

            Una celda en blanco diría «ese operativo no tiene gente asignada», que es
            falso y además preocupante: quien lo leyera podría avisar de una falta
            que no existe. Se dice con palabras qué ocurre.
            ═══════════════════════════════════════════════════════════════════
          */
          <span className="text-xs text-app-muted">No se publica</span>
        ) : null}
      </CeldaAlerta>

      <RestoDeLaFila
        fila={fila}
        seccion={seccion}
        onEditarPersonal={onEditarPersonal}
        bloqueado={bloqueado}
        motivoBloqueo={motivoBloqueo}
      />
    </tr>
  );
};

/** Lo que es del operativo y no de la persona: celdas que abarcan los renglones. */
const RestoDeLaFila: FC<{
  fila: FilaJornada;
  seccion: SeccionJornada;
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  bloqueado: boolean;
  motivoBloqueo: string | null;
  abarca?: number;
  /**
   * Áreas pendientes a mostrar en «Falta …», si difieren de las de `fila`. En la PATRULLA es el
   * pendiente COLECTIVO del grupo (no el del código cabeza, que reclamaría áreas que otro código ya
   * cubre). 2026-09-21.
   */
  areasPendientes?: AreaPersonal[];
  /**
   * Registro por zonas (2026-10-28): una línea por zona —zonal, punto, tipo y sus identificadores—
   * que ocupa las tres columnas Zonal · Punto · Tipo; las instituciones, la unión del registro.
   */
  zonas?: { lineas: LineaDeZona[]; instituciones: string[] };
}> = ({
  fila,
  seccion,
  onEditarPersonal,
  bloqueado,
  motivoBloqueo,
  abarca,
  areasPendientes,
  zonas,
}) => {
  const conAcciones = useContext(ConAcciones);
  const revision = useContext(RevisionJornada);
  const transporte = transporteDeFila(fila, useContext(JornadaAprobada));

  return (
    <>
      {zonas ? (
        // Registro por zonas: una línea por zona en Lugar y Tipo de control; debajo, las instituciones.
        <td
          className={`px-3 py-1 align-top ${BORDE_OPERATIVO}`}
          rowSpan={abarca}
          colSpan={2}
        >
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
        TRANSPORTE COMO DISTINTIVO (2026-12-01, plan `PLAN-jornada-dia-franja.md`): «Propios medios»,
        «Sin conductor» o el conductor asignado, y debajo una línea («No pide vehículo a la DAF»,
        «Completo · la DAF lo asigna», la placa). Ya no hay celda amarilla: el motivo de la alerta
        (si lo hay) va en el `title`.
      */}
      <td
        className={`px-3 py-1 align-top ${BORDE_OPERATIVO}`}
        rowSpan={abarca}
        title={[textoDeAlerta(fila.alertas, "conductor"), textoDeAlerta(fila.alertas, "placa")].filter(Boolean).join(" · ") || undefined}
        data-transporte={transporte.clave}
      >
        <Badge variante={transporte.variante}>{transporte.texto}</Badge>
        <LineaSecundaria>{transporte.linea}</LineaSecundaria>
      </td>

      <td
        className={`px-3 py-1 align-top ${BORDE_OPERATIVO}`}
        rowSpan={abarca}
      >
        {/*
          MIENTRAS EL DEPARTAMENTO NO ENVÍA, «SIN ENVIAR» (2026-12-01): ni «Pendiente de aprobación»
          ni «Validación: …» en borrador. Después, la celda de la entrega unificada (2026-11-19).
        */}
        {revision?.estado === "BORRADOR" ? (
          <span data-sin-enviar>
            <Badge variante="ghost">Sin enviar</Badge>
          </span>
        ) : (
          <CeldaAprobacion fila={fila} />
        )}
      </td>

      {/*
        OBSERVACIONES SIN ALERTA (2026-09-14). Ya no es `CeldaAlerta`: la única alerta que tenía
        —ALV-05, «este operativo no tiene ninguna nota»— se retiró por ruido a petición del
        negocio, así que sin notas la celda queda VACÍA (ni «—» ni mensaje ni Amarillo de Alerta).

        NOTAS INDEPENDIENTES (bitácora, 2026-09-21): cada observación es una nota aparte y se pinta
        en SU renglón, separada de la anterior. Antes se pintaban seguidas y varias notas se leían
        como una sola. Mismo criterio que `TablaMatriz`.

        COMO TARJETAS (2026-10-19, plan «notas-jornada-matriz»): `NotasDeFila` → `NotasObservacion`,
        el mismo componente de Mis operativos, con la nota «Comparte con X». Sin notas, «—».
      */}
      <td
        className={`px-2 py-1 align-top ${BORDE_OPERATIVO}`}
        rowSpan={abarca}
      >
        <NotasDeFila fila={fila} />
        <ObservacionesDeFila fila={fila} />
      </td>

      {/*
        LA CELDA EXISTE SIEMPRE, EL BOTÓN NO.
        Es una sola tabla continua: quitar la celda en las secciones de lectura
        descuadraría las columnas de todas las demás. En lectura queda vacía, y quien
        quiera saber por qué lo lee en el banner de la sección —«solo lectura»—, que es
        donde se dice una vez en lugar de repetirse en cada fila.
        La excepción es la tabla entera (plantilla visual, 2026-10-24): si NINGUNA sección
        concede el camino, la columna no se pinta (`ConAcciones`), y nada se descuadra.

        ═══════════════════════════════════════════════════════════════════════════════
        Y LO DECIDE `puedeEditarPersonal`, NO `acceso`. 2026-09-01.

        Preguntaba `acceso !== "LECTURA"`, que es «participo en este formulario». No es la
        misma pregunta que «asigno personal DESDE aquí»: cuando esta rejilla se abrió a los
        tres departamentos, ese mismo día, los dos nuevos tenían ESCRITURA en sus propios
        formularios y por tanto la acción, cuando la decisión del negocio decía **solo en
        lectura**. Tienen P-01 y P-02 para eso, que son sus pantallas.

        EL SERVIDOR LO RESUELVE CONTRA `t_formulario_rol`, así que aquí no se comprueba
        ningún rol y conceder o retirar el camino es un `UPDATE`. Escribir el nombre de un
        departamento en este `if` habría creado la segunda fuente de verdad sobre permisos
        que este módulo lleva evitando desde el 2026-08-25.
        ═══════════════════════════════════════════════════════════════════════════════
      */}
      {conAcciones && (
        <td
          className={`ds-sin-salto px-3 py-1 align-top ${BORDE_OPERATIVO}`}
          rowSpan={abarca}
        >
          <AccionesRevision fila={fila} seccion={seccion} />
          <AccionDePersonal
            fila={fila}
            seccion={seccion}
            onEditarPersonal={onEditarPersonal}
            bloqueado={bloqueado}
            motivoBloqueo={motivoBloqueo}
            areasPendientes={areasPendientes}
          />
        </td>
      )}
    </>
  );
};

/**
 * «Agregar personal» y el «Falta …» del departamento: la acción de la fila. Salió de
 * `RestoDeLaFila` el 2026-10-31 para que la use también el registro por zonas (`GrupoPorZonas`).
 */
const AccionDePersonal: FC<{
  fila: FilaJornada;
  seccion: SeccionJornada;
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  bloqueado: boolean;
  motivoBloqueo: string | null;
  areasPendientes?: AreaPersonal[];
}> = ({ fila, seccion, onEditarPersonal, bloqueado, motivoBloqueo, areasPendientes }) =>
  seccion.puedeEditarPersonal ? (
    <>
      {/* Icono con su tooltip (plantilla visual, 2026-10-24); apagado, el motivo. */}
      <RowActions
        procesando={bloqueado}
        acciones={[
          {
            icono: "agregar",
            etiqueta: "Agregar personal",
            nombreAccesible: `Agregar personal ${fila.identificador}`,
            motivo: bloqueado ? motivoBloqueo : null,
            onClick: () => onEditarPersonal(fila, seccion),
          },
        ]}
      />

      {/*
        QUÉ FALTA DE LO QUE A ESTE DEPARTAMENTO LE TOCA PONER.
        Es el aviso por fila, y ocupa el sitio de la notificación que no existe:
        cuando otro departamento registra el operativo, esta línea es lo que le dice
        al que consulta que le toca mover ficha.

        EN TEXTO NEUTRO Y A PROPÓSITO. El color de atención va en el resumen de la
        cabecera, que se lee una vez; aquí, en una tabla de doce columnas y decenas de
        filas, un distintivo de color por fila deja de señalar nada. Y el nombre se
        escribe entero —nunca el código del enumerado— porque `NOMBRE_AREA` es la
        única traducción del sistema.
      */}
      {(areasPendientes ?? fila.areasPendientesDelRol).length > 0 && (
        <span className="mt-1 block text-xs text-app-muted">
          Falta{" "}
          {(areasPendientes ?? fila.areasPendientesDelRol)
            .map((area) => NOMBRE_AREA[area])
            .join(", ")}
        </span>
      )}
    </>
  ) : null;

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LAS COPIAS DEL FORMULARIO 8, AGRUPADAS (mismo criterio que `TablaMatriz`). 2026-09-14.
 *
 * El identificador baja a la fila de cada operativo; TODO lo demás —incluida la columna de
 * acciones— se fusiona en una celda que abarca el grupo (`rowSpan`), con el personal mostrando
 * «Nombre (n)». Reutiliza `RestoDeLaFila` para las columnas del operativo y su acción.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const GrupoForm8: FC<{
  filas: FilaJornada[];
  seccion: SeccionJornada;
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  bloqueado: boolean;
  motivoBloqueo: string | null;
  bandaGris: boolean;
}> = ({ filas, seccion, onEditarPersonal, bloqueado, motivoBloqueo, bandaGris }) => {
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
            className={`app-id ds-sin-salto px-3 py-1 align-top${indice === 0 ? ` ${BORDE_OPERATIVO}` : ""}`}
          >
            {fila.identificador}
            <LineaSinTramite sinTramite={fila.sinTramite} />
            <ChipEditado operativoId={fila.id} />
          </td>

          {/* Todo lo demás se fusiona en la primera fila, abarca el grupo y va CENTRADO. */}
          {indice === 0 && (
            <>
              <td className={`px-3 py-1 align-top ${BORDE_OPERATIVO}`} rowSpan={total}>
                <CeldaHorario horario={horarioOperativoDeTexto(cabeza.horario)} />
                {cabeza.esNocturno && (
                  <Badge variante="ghost" className="mt-1">
                    Nocturno
                  </Badge>
                )}
              </td>

              <CeldaAlerta
                alertas={cabeza.alertas}
                campo="personal"
                rowSpan={total}
                className={BORDE_OPERATIVO}
              >
                {nombreConCargo(nombreConConteo, persona.cargo, {
                  telefono: persona.telefono ?? "Sin teléfono",
                })}
              </CeldaAlerta>

              <RestoDeLaFila
                fila={cabeza}
                seccion={seccion}
                onEditarPersonal={onEditarPersonal}
                bloqueado={bloqueado}
                motivoBloqueo={motivoBloqueo}
                abarca={total}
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
 * LA PATRULLA DEL FORM 5/6, AGRUPADA. 2026-09-17 (igual que `TablaMatriz`).
 *
 * Personas DISTINTAS del mismo registro-lote (`grupoRegistro`): la PATRULLA del 5/6 (una por área) y
 * el REGISTRO del 8 (varias personas, cada una con sus copias). El identificador baja por fila; la
 * PERSONA y el TELÉFONO se fusionan POR PERSONA —con «(n)» cuando lleva varios operativos—; el resto
 * —incluida la acción «Agregar personal»— se fusiona con `rowSpan` para todo el grupo.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const GrupoForm6: FC<{
  filas: FilaJornada[];
  seccion: SeccionJornada;
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  bloqueado: boolean;
  motivoBloqueo: string | null;
  bandaGris: boolean;
}> = ({ filas: llegadas, seccion, onEditarPersonal, bloqueado, motivoBloqueo, bandaGris }) => {
  const idDePersona = (fila: FilaJornada): string =>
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

  // PENDIENTE COLECTIVO DE LA PATRULLA (2026-09-21). Cada código reclama las áreas que ÉL no tiene;
  // un área solo le falta a la patrulla si NO la cubre NINGÚN código, es decir, si está pendiente en
  // TODOS ellos: la INTERSECCIÓN. Así «Falta …» no reclama Instrucción cuando otro código ya la puso.
  const areasPendientes = filas
    .map((fila) => fila.areasPendientesDelRol)
    .reduce((comunes, propias) =>
      comunes.filter((area) => propias.includes(area)),
    );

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
              className={`app-id ds-sin-salto px-3 py-1 align-top${indice === 0 ? ` ${BORDE_OPERATIVO}` : ""}`}
            >
              {fila.identificador}
              <LineaSinTramite sinTramite={fila.sinTramite} />
              <ChipEditado operativoId={fila.id} />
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
                    <Badge variante="ghost" className="mt-1">
                      Nocturno
                    </Badge>
                  )}
                </td>
              )
            ) : (
              indice === 0 && (
                <td className={`px-3 py-1 align-top ${BORDE_OPERATIVO}`} rowSpan={total}>
                  <CeldaHorario horario={horarioOperativoDeTexto(cabeza.horario)} />
                  {cabeza.esNocturno && (
                    <Badge variante="ghost" className="mt-1">
                      Nocturno
                    </Badge>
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
                {nombreConCargo(etiquetaPersonal, persona?.cargo, {
                  telefono: persona?.telefono ?? "Sin teléfono",
                })}
                <EtiquetaDePersona fila={fila} persona={persona} />
              </CeldaAlerta>
            )}

            {/* El resto del operativo y la acción, fusionados para toda la patrulla. */}
            {indice === 0 && (
              <RestoDeLaFila
                fila={cabeza}
                seccion={seccion}
                onEditarPersonal={onEditarPersonal}
                bloqueado={bloqueado}
                motivoBloqueo={motivoBloqueo}
                abarca={total}
                // «Falta …» muestra el pendiente COLECTIVO, no el del código cabeza.
                areasPendientes={areasPendientes}
                zonas={zonas}
              />
            )}
          </tr>
        );
      })}
    </>
  );
};

export default TablaJornada;

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Operativos
 * Archivo: TablaOperativos.tsx
 * Responsabilidad: Mostrar operativos en tabla, con las columnas que pida la pantalla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA COMPARTEN P-01 Y P-02, Y DESDE EL 2026-10-13 SE LEEN IGUAL.
 *
 * Las dos la montan dentro de `PanelOperativos`, con fila de filtros, paginación y el grupo de
 * acciones único (`AccionesOperativo`). Lo que cambia es la lista de columnas: P-02 lleva
 * «Formulario» y P-01 «Transporte». Duplicar el componente habría sido más cómodo hoy y peor
 * mañana: la celda con alerta es la pieza que traduce el color a texto (regla 6), y dos copias
 * empiezan a diferir en cuanto se corrige una.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * NO USA EL COMPONENTE `Table` GENÉRICO, y conviene decir por qué con precisión, porque
 * al cerrar M-22 anticipé lo contrario:
 *
 *   1. `Table` filtra y pagina **contra el servidor** (`manualFiltering`, `manualPagination`).
 *      `GET /operativos` solo admite `fecha` y `formulario`: los demás filtros llegarían y
 *      se ignorarían. Una fila de filtros que no filtra es peor que ninguna.
 *   2. Sus acciones por fila abren modales del registro `ModalType`, y el diseño dice
 *      justo lo contrario para el retiro: la confirmación (`MensajeModal`) se usa directamente
 *      (FASE5 §4.6, y el comentario de `interfaces/Modal.ts`).
 *   3. Trae dos botones fijos de exportación a CSV y PDF **que no hacen nada**. Sacar el
 *      cuadro a un archivo no es una función que nadie haya pedido en esta pantalla, y en
 *      un sistema que nació de una filtración por WhatsApp no es un detalle menor.
 *
 * `Table` sigue siendo lo correcto donde la consulta la resuelva el servidor —P-07, con
 * cincuenta y dos funcionarios y filtros reales—; y allí sí habrá que memoizar
 * `findRecordsFn` con `useCallback`, como advierte el plan.
 *
 * PLANTILLA VISUAL (2026-10-24): la cabecera lleva el estilo de las demás tablas y la fila de
 * filtros sigue debajo.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): las filas agrupadas y fusionadas (patrulla, copias del 8,
 * registro por zonas, cabecera por fecha) no son una lista, así que el marco es `ui/TableShell`, con
 * la fila de filtros del DS (`ds-filtro`). Sin filas, `EmptyState` con el mismo texto; mientras
 * carga, `Skeleton`. El horario se lee «08H00 a 16H30» (2026-12-04, `horarioOperativoDeTexto`) y en una
 * línea; el filtro sigue buscando por el texto del servidor. Los códigos y placas van con `app-id`.
 */

import {
  Fragment,
  createContext,
  isValidElement,
  useContext,
  type FC,
  type ReactNode,
} from "react";

import type { Operativo } from "../../interfaces/Operativo.ts";
import Badge from "../ui/Badge.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Skeleton from "../ui/Skeleton.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import { CeldaHorario, CeldaNumero, LineaSecundaria, PuntoDeColor } from "../ui/Celda.tsx";
import { TableShell, type VacioTabla } from "../ui/Table.tsx";
import Tooltip from "../ui/Tooltip.tsx";
import { horarioOperativoDeTexto } from "../../utils/horarioOperativo.util.ts";
import {
  COLUMNAS_FILTRABLES,
  COLUMNAS_SESION,
  SIN_TELEFONO,
  cabeceraDeFecha,
  columnasVisibles,
  filasDePersonal,
  horarioBajaPorPersona,
  operaPorPropiosMedios,
  tiposDelOperativo,
  tituloVisible,
  valorDeColumna,
  type ColumnaOperativo,
  type FiltrosListado,
} from "../../utils/listadoOperativos.util.ts";
import { ordenarPorPersona } from "../../utils/agrupacionForm8.util.ts";
import {
  bloquesDeZona,
  esOperativoAgrupado,
  prioridadDelTransporte,
  resumenDelRegistro,
  tieneVariasZonas,
  type BloqueDeZona,
} from "../../utils/zonasDelBloque.util.ts";
import { gruposDeOperativos } from "../../utils/grupoOperativos.util.ts";
import { notaDeComposicion, notasDe } from "../../utils/notasDeTabla.util.ts";
import { ATRIBUTO_FILA } from "../../hooks/useDestelloDeFila.ts";
import CeldaAlerta from "./CeldaAlerta.tsx";
import { claseDeAlerta } from "../../interfaces/Alerta.ts";
import { TEXTO_SIN_ASIGNAR } from "../../utils/estadoTransporte.util.ts";
import { nombreConCargo } from "./NombreConCargo.tsx";
import NotasObservacion from "../common/NotasObservacion.tsx";
import {
  CONDUCTOR_OTRA_INSTITUCION,
  DESCRIPCION_MACROOPERATIVO,
  opcionTransporte,
} from "../../utils/tipoTransporte.util.ts";

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LAS COLUMNAS QUE SE PARTEN POR PERSONA. El resto de la fila se combina.
 *
 * Es la agrupación del cuadro en Excel: un operativo con dos asignados ocupa dos
 * renglones, y todo lo que es **del operativo** —identificador, horario, punto, acciones—
 * es una sola celda que los abarca con `rowSpan`. Lo que es **de la persona** —su nombre
 * y su teléfono— tiene un renglón cada uno.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const COLUMNAS_POR_PERSONA: readonly ColumnaOperativo[] = [
  "personal",
  "telefono",
];

/**
 * TABLAS COMPLETAS (2026-11-27, plan `PLAN-tablas-completas.md`): la tabla va al ancho del panel,
 * sin scroll ni columnas fijas, y las celdas en varias líneas. Para que entre, cuatro columnas se
 * pintan dentro de otra (`COLUMNA_UNIDA`): el formulario bajo el identificador, el teléfono bajo
 * cada persona, el punto bajo la zonal y el conductor bajo el transporte. Solo el identificador, el
 * horario y las acciones no saltan de línea.
 *
 * Con varios días, P-02 ya no lleva columna «Fecha» (2026-10-13): una fila de cabecera por día.
 */
const ColumnasPedidas = createContext<readonly ColumnaOperativo[]>([]);

/** ¿La pantalla pidió esta columna? (Sirve para saber qué pintar dentro de otra.) */
const usePidio = (columna: ColumnaOperativo): boolean => useContext(ColumnasPedidas).includes(columna);

/** La celda de teléfono: una línea, del tamaño y la alineación de las demás (2026-11-27). */
const CLASE_TELEFONO = "px-2 py-1 whitespace-nowrap";

/** El número en cifras tabulares; sin número, «Sin teléfono» en gris (no es un dato, es su falta). */
const TextoTelefono: FC<{ telefono: string | null }> = ({ telefono }) => {
  if (!telefono) return null;
  if (telefono === SIN_TELEFONO) {
    return <span className="text-app-muted">{SIN_TELEFONO}</span>;
  }
  return <CeldaNumero>{telefono}</CeldaNumero>;
};

/**
 * El horario con la notación del cuadro (2026-12-04): «08H00 a 16H30», en una línea que no se parte.
 * `data-horario` conserva el texto del servidor para encontrarlo.
 */
const TextoHorario: FC<{ horario: string }> = ({ horario }) => {
  if (!horario) return null;
  return (
    <span data-horario={horario}>
      <CeldaHorario horario={horarioOperativoDeTexto(horario)} />
    </span>
  );
};

/** La columna de acciones de siempre; P-02 pasa la suya (2026-10-13). */
const COLUMNA_ACCIONES = { th: "", td: "" };

/**
 * Columnas que se pintan como celda con alerta, y a qué campo alertado corresponden. Desde el
 * 2026-10-13 el tipo de control va sin fondo ni negrita (el libre se marca «(libre)») y el conductor
 * con su distintivo compacto: quedan personal, punto y observaciones, las alertas del cuadro de
 * colores.
 */
const CAMPO_ALERTADO = {
  personal: "personal",
  punto: "puntoEncuentro",
  observaciones: "observaciones",
} as const;

/**
 * ¿La tabla tiene la columna «Transporte»? (2026-10-13). Si la tiene (P-01), el conductor de un
 * operativo por propios medios dice «—»: ya lo dice Transporte. Si no (P-02), «Propios medios».
 */
const ConColumnaTransporte = createContext(false);

/** Abre el detalle de otro operativo (la nota «Comparte con X»). Lo provee la tabla. */
const VerOperativo = createContext<((operativoId: number) => void) | undefined>(undefined);

/** El operativo cuya fila destella (lo pidió una nota «Comparte con X»), o `null`. */
const Destacado = createContext<number | null>(null);

/**
 * Cuántos códigos tiene cada registro (`grupoRegistro`) en TODO el listado (2026-10-30), para que
 * el «(n)» y «16 controles · 2 zonas» no cuenten solo lo que entra en la página o en el filtro.
 */
const TotalesPorRegistro = createContext<ReadonlyMap<string, number> | undefined>(undefined);

/**
 * Los atributos de la PRIMERA fila de un operativo: su ancla (`data-operativo-id`) para que la
 * nota «Comparte con X» la encuentre, y el destello si es la pedida (`useDestelloDeFila`).
 */
const anclaDeFila = (id: number): Record<string, number> => ({ [ATRIBUTO_FILA]: id });

/** La clase de destello de la fila del operativo, si es la pedida. */
const claseDestello = (id: number, destacadoId: number | null): string =>
  destacadoId === id ? "app-fila-destello " : "";

/** La nota informativa de composición del registro (2026-10-22), si la hay. */
const informativasDe = (operativo: Operativo): string[] => {
  const nota = notaDeComposicion(operativo.composicion?.areasPendientes);
  return nota ? [nota] : [];
};

/** ¿El vacío llega armado (título, texto y acción) o es un texto o un nodo? */
const esVacioTabla = (valor: ReactNode | VacioTabla): valor is VacioTabla =>
  typeof valor === "object" && valor !== null && !isValidElement(valor) && "titulo" in valor;

/** La tabla sin filas: `EmptyState` con el mensaje de la pantalla, tal cual. */
const VacioDeTabla: FC<{ mensaje: ReactNode | VacioTabla }> = ({ mensaje }) =>
  esVacioTabla(mensaje) ? (
    <EmptyState
      icono={mensaje.icono}
      titulo={mensaje.titulo}
      texto={mensaje.texto}
      accion={mensaje.accion}
    />
  ) : (
    <EmptyState titulo={mensaje} />
  );

/** El `title` de Transporte en los formularios que no habilitan vehículo (RN-41, RN-42). */
const AYUDA_SIN_VEHICULO = "Este formulario no pide vehículo a la DAF.";

type TablaOperativosProps = {
  operativos: Operativo[];
  /** Por defecto, las de P-01. */
  columnas?: ColumnaOperativo[];
  /**
   * Qué decir cuando no hay filas. La pantalla distingue «sin datos» de «sin coincidencias». Va en
   * `EmptyState`: un texto es su título; `VacioTabla` trae además el texto y la acción.
   */
  mensajeVacio?: ReactNode | VacioTabla;
  /** Mientras carga y sin filas: `Skeleton` (el texto de `mensajeVacio`, si es uno, es su etiqueta). */
  cargando?: boolean;
  /** Con `onFiltroChange` se dibuja la fila de filtros. Sin ella, no. */
  filtros?: FiltrosListado;
  onFiltroChange?: (columna: ColumnaOperativo, valor: string) => void;
  /** Contenido de la columna de acciones, POR OPERATIVO (no-patrulla). Sin ella, la columna no existe. */
  acciones?: (operativo: Operativo) => ReactNode;
  /**
   * PATRULLA (Form 5/6), con el grupo de acciones único (2026-10-13): UN grupo por fila, que sabe
   * si su fila es la cabeza de la patrulla —la acción principal va una vez, en la cabeza—. Si
   * falta, la patrulla cae a `acciones`.
   */
  accionesFilaPatrulla?: (
    operativo: Operativo,
    grupo: Operativo[],
    esCabeza: boolean,
  ) => ReactNode;
  /**
   * REGISTRO POR ZONAS DEL 8 (2026-10-31): las acciones del registro COMPLETO, una vez en la celda
   * combinada. El operativo es UNO aunque tenga varios códigos: Editar, Ver detalle y Eliminar
   * actúan sobre todos. Sin ella, cae a `accionesFilaPatrulla` con la cabeza.
   */
  accionesRegistro?: (cabeza: Operativo, grupo: Operativo[]) => ReactNode;
  /**
   * Clases de la columna de acciones (2026-10-13). P-02 la fija al ancho de su grupo y la alinea
   * a la derecha; sin ella, la de siempre.
   */
  columnaAcciones?: { th: string; td: string };
  /**
   * Operativo recién registrado (2026-10-08): su fila se resalta unos segundos para encontrarlo
   * —el adicional que se acaba de crear desde el cajón—. Solo en filas sueltas: un adicional no
   * forma grupo con sus hermanos.
   */
  resaltadoId?: number | null;
  /**
   * P-02 con varios días (2026-10-13): una fila de cabecera por fecha —«Martes 14/10/2026 · 3
   * operativos»— en lugar de la columna «Fecha». Las filas llegan ordenadas por fecha.
   */
  agruparPorFecha?: boolean;
  /**
   * Cuántos operativos tiene cada fecha en TODO lo filtrado, no solo en la página: la cabecera
   * dice el total del día aunque la paginación lo parta. Sin él, cuenta los de la página.
   */
  conteoPorFecha?: Record<string, number>;
  /** Abre el detalle del operativo con el que comparte unidad (la nota «Comparte con X»). */
  onVerOperativo?: (operativoId: number) => void;
  /** La fila que destella porque la pidió una nota «Comparte con X» (`useDestelloDeFila`). */
  destacadoId?: number | null;
  /** Códigos por registro en todo el listado (`useTablaOperativos`). Sin él, cuenta la página. */
  totalesPorRegistro?: ReadonlyMap<string, number>;
};

const TablaOperativos: FC<TablaOperativosProps> = ({
  operativos,
  columnas = COLUMNAS_SESION,
  mensajeVacio = "Los operativos que registre en esta sesión aparecerán aquí.",
  cargando = false,
  filtros,
  onFiltroChange,
  acciones,
  accionesFilaPatrulla,
  accionesRegistro,
  columnaAcciones = COLUMNA_ACCIONES,
  resaltadoId = null,
  agruparPorFecha = false,
  conteoPorFecha,
  onVerOperativo,
  destacadoId = null,
  totalesPorRegistro,
}) => {
  const conFiltros = Boolean(onFiltroChange);
  // La columna de acciones existe si hay acción por operativo O de patrulla.
  const hayAcciones = Boolean(acciones ?? accionesFilaPatrulla);
  // Las que se pintan: sin las que van dentro de otra (COLUMNA_UNIDA).
  const visibles = columnasVisibles(columnas);
  const totalColumnas = visibles.length + (hayAcciones ? 1 : 0);

  const grupos = gruposDeOperativos(operativos);
  const cuantosEl = (fecha: string): number =>
    conteoPorFecha?.[fecha] ??
    operativos.filter((operativo) => operativo.cuadroFecha === fecha).length;

  return (
    <ConColumnaTransporte.Provider value={columnas.includes("transporte")}>
    <VerOperativo.Provider value={onVerOperativo}>
    <Destacado.Provider value={destacadoId}>
    <TotalesPorRegistro.Provider value={totalesPorRegistro}>
    <ColumnasPedidas.Provider value={columnas}>
    <TableShell>
      {/*
        SIN `table-zebra`: rayaba por `<tr>`, y un operativo (o un grupo de copias del 8) puede
        ocupar varios `<tr>`, así que el bloque salía a dos tonos. La banda se pinta POR OPERATIVO
        —o por GRUPO— en `FilasDelOperativo`/`GrupoForm8Operativos` (2026-09-14, igual que la matriz
        y la jornada): un solo tono por operativo, gris y blanco alternos.
      */}
        <thead>
          <tr className="app-data-table-header-row">
            {visibles.map((columna) => (
              <th key={columna} scope="col">
                {tituloVisible(columna, columnas)}
              </th>
            ))}
            {hayAcciones && (
              <th scope="col" className={columnaAcciones.th || undefined}>
                Acciones
              </th>
            )}
          </tr>

          {conFiltros && (
            <tr>
              {visibles.map((columna) => (
                <th key={columna}>
                  {COLUMNAS_FILTRABLES.includes(columna) ? (
                    <input
                      type="search"
                      className="ds-filtro"
                      placeholder="Filtrar…"
                      aria-label={`Filtrar por ${tituloVisible(columna, columnas).toLowerCase()}`}
                      value={filtros?.[columna] ?? ""}
                      onChange={(evento) =>
                        onFiltroChange?.(columna, evento.target.value)
                      }
                    />
                  ) : null}
                </th>
              ))}
              {hayAcciones && <th />}
            </tr>
          )}
        </thead>

        <tbody>
          {operativos.length === 0 ? (
            <tr>
              <td colSpan={totalColumnas}>
                {cargando ? (
                  <Skeleton
                    filas={3}
                    etiqueta={typeof mensajeVacio === "string" ? mensajeVacio : undefined}
                  />
                ) : (
                  <VacioDeTabla mensaje={mensajeVacio} />
                )}
              </td>
            </tr>
          ) : (
            // Las copias del formulario 8 (varios operativos idénticos de una persona) se juntan
            // en un grupo; los demás quedan en grupos de uno. Ver `agrupacionForm8.util.ts`.
            // La clave de fusión incluye la fecha, así que un grupo nunca cruza dos días.
            grupos.map((grupo, indiceGrupo) => (
              <Fragment key={grupo[0].id}>
                {agruparPorFecha &&
                  (indiceGrupo === 0 ||
                    grupos[indiceGrupo - 1][0].cuadroFecha !== grupo[0].cuadroFecha) && (
                    <tr data-cabecera-fecha={grupo[0].cuadroFecha}>
                      <th
                        scope="colgroup"
                        colSpan={totalColumnas}
                        className="bg-base-300/60 px-2 py-1.5 text-left text-xs font-semibold text-app-strong"
                      >
                        {cabeceraDeFecha(grupo[0].cuadroFecha, cuantosEl(grupo[0].cuadroFecha))}
                      </th>
                    </tr>
                  )}
                {/*
                  La PATRULLA (Form 5/6, `esLote`) va SIEMPRE por su componente, aunque
                  lleve un solo código: así sus acciones fusionadas se ofrecen desde el primero.
                */}
                {/*
                  Registro por zonas del 8 (2026-11-06): SIEMPRE un operativo, con 1 o N zonas y
                  1 o N códigos (`esOperativoAgrupado`). Lo que solo vale entre zonas lo decide
                  dentro `tieneVariasZonas`.
                */}
                {esOperativoAgrupado(grupo) ? (
                <GrupoPorZonasOperativos
                  operativos={grupo}
                  columnas={visibles}
                  acciones={acciones}
                  accionesFilaPatrulla={accionesFilaPatrulla}
                  accionesRegistro={accionesRegistro}
                  claseAcciones={`${columnaAcciones.td} ds-sin-salto`}
                  bandaGris={indiceGrupo % 2 === 0}
                />
              ) : grupo[0].esLote ? (
                <GrupoForm6Operativos
                  operativos={grupo}
                  columnas={visibles}
                  acciones={acciones}
                  accionesFilaPatrulla={accionesFilaPatrulla}
                  accionesRegistro={accionesRegistro}
                  claseAcciones={`${columnaAcciones.td} ds-sin-salto`}
                  bandaGris={indiceGrupo % 2 === 0}
                />
              ) : grupo.length === 1 ? (
                <FilasDelOperativo
                  operativo={grupo[0]}
                  columnas={visibles}
                  acciones={acciones}
                  claseAcciones={`${columnaAcciones.td} ds-sin-salto`}
                  bandaGris={indiceGrupo % 2 === 0}
                  resaltado={grupo[0].id === resaltadoId}
                />
              ) : (
                <GrupoForm8Operativos
                  operativos={grupo}
                  columnas={visibles}
                  acciones={acciones}
                  claseAcciones={`${columnaAcciones.td} ds-sin-salto`}
                  bandaGris={indiceGrupo % 2 === 0}
                />
                )}
              </Fragment>
            ))
          )}
        </tbody>
    </TableShell>
    </ColumnasPedidas.Provider>
    </TotalesPorRegistro.Provider>
    </Destacado.Provider>
    </VerOperativo.Provider>
    </ConColumnaTransporte.Provider>
  );
};

/**
 * Los renglones de un operativo: uno por persona asignada, y uno si no hay nadie.
 *
 * SIN PERSONAL SIGUE HABIENDO UNA FILA, y su celda de personal vacía es la que lleva
 * ALV-01. Un operativo sin nadie es justo el que hay que ver.
 *
 * `rowSpan` solo se emite cuando de verdad hay más de un renglón: con uno, el marcado
 * queda **idéntico al de antes** de este cambio, que es la mayoría de las filas.
 */
const FilasDelOperativo: FC<{
  operativo: Operativo;
  columnas: ColumnaOperativo[];
  acciones?: (operativo: Operativo) => ReactNode;
  claseAcciones?: string;
  bandaGris: boolean;
  resaltado?: boolean;
}> = ({ operativo, columnas, acciones, claseAcciones = "", bandaGris, resaltado = false }) => {
  const destacadoId = useContext(Destacado);

  return (
    <tr
      // La fila es el ancla del operativo (la nota «Comparte con X» la busca).
      {...anclaDeFila(operativo.id)}
      // El recién registrado se resalta (`bg-primary/10`) en lugar de su banda, unos segundos.
      data-resaltado={resaltado || undefined}
      className={`${claseDestello(operativo.id, destacadoId)}${resaltado ? "bg-primary/10 " : bandaGris ? "bg-base-200 " : ""}transition-colors hover:bg-primary/5`}
    >
      {columnas.map((columna) =>
        columna === "personal" ? (
          <CeldaPersonal key={columna} operativo={operativo} />
        ) : (
          <Celda key={columna} operativo={operativo} columna={columna} />
        ),
      )}
      {acciones && <td className={`px-2 py-1 ${claseAcciones}`}>{acciones(operativo)}</td>}
    </tr>
  );
};

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TODAS LAS PERSONAS EN UNA CELDA (2026-11-27, plan `PLAN-tablas-completas.md`, D1 y D2).
 *
 * Antes cada persona tenía su renglón y el resto del operativo lo abarcaba con `rowSpan`. Ahora el
 * operativo es UNA fila y su celda Personal lista a todas, cada una con su cargo, su teléfono (si la
 * pantalla pide «Teléfono») y, si los turnos difieren (RN-66), su horario.
 *
 * Conserva su `CeldaAlerta`: ALV-01 se emite cuando el operativo no tiene a nadie, y entonces la
 * celda va vacía (`filasDePersonal` devuelve una fila sin nombre).
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const CeldaPersonal: FC<{ operativo: Operativo }> = ({ operativo }) => {
  const conTelefono = usePidio("telefono");
  const filas = filasDePersonal(operativo).filter((fila) => fila.nombre);
  const horarioPersonal = horarioBajaPorPersona(operativo);
  return (
    <CeldaAlerta alertas={operativo.alertas} campo="personal">
      {filas.length > 0 ? (
        <ul className="ds-celda-personas">
          {filas.map((fila, indice) => (
            <li key={`${fila.nombre}-${indice}`}>
              {nombreConCargo(fila.nombre, fila.cargo, {
                telefono: conTelefono ? fila.telefono : null,
                horario: horarioPersonal ? horarioOperativoDeTexto(fila.horario) : null,
              })}
            </li>
          ))}
        </ul>
      ) : null}
    </CeldaAlerta>
  );
};

/** El tooltip de «Sin conductor» (2026-10-13). */
const AYUDA_SIN_CONDUCTOR =
  "La DAF todavía no ha asignado conductor a este operativo.";

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA CELDA «CONDUCTOR», COMPACTA (2026-10-13).
 *
 * Antes la alerta del servidor se escribía entera dentro de la celda, sobre fondo amarillo, y
 * estiraba la fila. Ahora:
 *  - formulario sin vehículo (RN-41/42) o «Propios medios» elegido al registrar: texto gris;
 *  - con conductor asignado por la DAF: nombre y placa en dos líneas cortas (y «+N» si los
 *    tramos van con otros conductores, todos en el `title`);
 *  - con la alerta de conductor: el distintivo ámbar «Sin conductor» (sin icono), con la explicación en
 *    el `title`. La palabra va dentro: no depende del color (regla 6);
 *  - sin nada de lo anterior: «—».
 * Sin fondo de celda: el color está en el distintivo, no en la casilla.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
/** Lo que dice el conductor de un operativo, y si es «Sin asignar» (la celda va con su alerta). */
const useConductor = (operativo: Operativo): { contenido: ReactNode; sinAsignar: boolean } => {
  const conTransporte = useContext(ConColumnaTransporte);
  const asignados = operativo.transporteAsignado ?? [];
  const propios =
    valorDeColumna(operativo, "conductor") !== "" ||
    operativo.tipoTransporte === "PROPIOS_MEDIOS";
  const sinConductor = operativo.alertas.some((alerta) => alerta.campo === "conductor");

  const contenido = (() => {
    if (asignados.length > 0) {
      const [primero, ...resto] = asignados;
      const todos = asignados
        .map((par) => (par.placa ? `${par.conductor} · ${par.placa}` : par.conductor))
        .join(", ");
      return (
        <span className="block" title={resto.length > 0 ? todos : undefined}>
          <span className="block text-app-strong">{primero.conductor}</span>
          <span className="app-id block">
            {primero.placa ?? "Sin placa"}
            {resto.length > 0 && (
              <Badge variante="ghost" className="ml-1 font-sans">
                +{resto.length}
              </Badge>
            )}
          </span>
        </span>
      );
    }
    // Vehículo de otra institución (2026-10-23): «Otra institución». Con la columna «Transporte»
    // (P-01) ya se lee ahí: aquí basta el guion.
    if (operativo.tipoTransporte === "OTRA_INSTITUCION")
      return (
        <span className="text-app-muted">{conTransporte ? "—" : CONDUCTOR_OTRA_INSTITUCION}</span>
      );
    // Con la columna «Transporte» (P-01) ya se lee ahí: aquí basta el guion.
    if (propios)
      return (
        <span className="text-app-muted">{conTransporte ? "—" : "Propios medios"}</span>
      );
    // «Sin asignar» como en la Jornada y la Matriz (sistema de diseño, 2026-11-14): la celda
    // amarilla con borde, no una insignia.
    if (sinConductor) {
      return <span title={AYUDA_SIN_CONDUCTOR}>{TEXTO_SIN_ASIGNAR}</span>;
    }
    return <span className="text-app-muted">—</span>;
  })();
  const sinAsignar =
    asignados.length === 0 &&
    operativo.tipoTransporte !== "OTRA_INSTITUCION" &&
    !propios &&
    sinConductor;
  return { contenido, sinAsignar };
};

const CeldaConductor: FC<{
  operativo: Operativo;
  rowSpan?: number;
  alin: string;
  /** Una línea de contexto debajo (2026-10-30): «Prioridad: <zona principal>». */
  pie?: string | null;
}> = ({ operativo, rowSpan, alin, pie }) => {
  const { contenido, sinAsignar } = useConductor(operativo);
  return (
    <td
      className={`px-2 py-1 ${alin}${sinAsignar ? ` ${claseDeAlerta(operativo.alertas, "conductor")}` : ""}`}
      rowSpan={rowSpan}
    >
      {contenido}
      {pie && <span className="mt-1 block text-xs text-app-muted">{pie}</span>}
    </td>
  );
};

/** El tipo de transporte pedido, con su nombre dentro (regla 6) y su explicación en `title`. */
const BadgeTransporte: FC<{ operativo: Operativo }> = ({ operativo }) => {
  const opcion = opcionTransporte(operativo.tipoTransporte);
  const descripcion = operaPorPropiosMedios(operativo) ? AYUDA_SIN_VEHICULO : opcion.descripcion;
  const ayuda = operativo.esMacrooperativo
    ? `${descripcion} ${DESCRIPCION_MACROOPERATIVO}`
    : descripcion;
  return (
    // Gris si no pide vehículo (`-neutra`), azul claro si lo pide; la clase queda como marca.
    <Badge
      variante={opcion.claseEtiqueta.endsWith("-neutra") ? "ghost" : "info"}
      className={opcion.claseEtiqueta}
      title={ayuda}
    >
      {valorDeColumna(operativo, "transporte")}
    </Badge>
  );
};

/**
 * TRANSPORTE CON SU CONDUCTOR (2026-11-27, plan `PLAN-tablas-completas.md`): el tipo pedido y,
 * debajo, el conductor y la placa —o «Sin asignar» con la celda en alerta, «Propios medios»…, lo
 * mismo que decía la columna Conductor—. `pie`: «Prioridad: <zona principal>» del registro por zonas.
 */
const CeldaTransporte: FC<{
  operativo: Operativo;
  rowSpan?: number;
  alin: string;
  pie?: string | null;
}> = ({ operativo, rowSpan, alin, pie }) => {
  const { contenido, sinAsignar } = useConductor(operativo);
  return (
    <td
      className={`px-2 py-1 ${alin}${sinAsignar ? ` ${claseDeAlerta(operativo.alertas, "conductor")}` : ""}`}
      rowSpan={rowSpan}
    >
      <BadgeTransporte operativo={operativo} />
      <LineaSecundaria>{contenido}</LineaSecundaria>
      {pie && <LineaSecundaria>{pie}</LineaSecundaria>}
    </td>
  );
};

/** El formulario bajo el identificador: el punto de su color y «N · CÓDIGO» (el nombre en `title`). */
const LineaFormulario: FC<{ operativo: Operativo }> = ({ operativo }) => {
  const formulario = operativo.formulario;
  return (
    <LineaSecundaria>
      <span
        title={`${formulario.numero}. ${formulario.nombre}`}
        aria-label={`Formulario ${formulario.numero}. ${formulario.nombre}`}
      >
        <PuntoDeColor color={formulario.colorFondo} />
        {formulario.numero} · {formulario.codigo}
      </span>
    </LineaSecundaria>
  );
};

/**
 * Una celda. El texto sale siempre de `valorDeColumna`, que es también por lo que filtra
 * la fila de arriba: lo que se ve y lo que se busca no pueden separarse.
 */
const Celda: FC<{
  operativo: Operativo;
  columna: ColumnaOperativo;
  rowSpan?: number;
  /** Centra la celda: los grupos de copias del 8 la fusionan y el dato va centrado. */
  centrado?: boolean;
  /**
   * Registro por zonas (2026-10-31): centrada solo en vertical —el texto sigue a la izquierda—,
   * como todas las celdas combinadas del bloque, y con el borde que abre la zona si toca.
   */
  alMedio?: boolean;
  borde?: string;
}> = ({ operativo, columna, rowSpan, centrado, alMedio, borde }) => {
  const texto = valorDeColumna(operativo, columna);
  const alin = `${centrado ? "align-middle text-center" : alMedio ? "align-middle" : "align-top"}${borde ? ` ${borde}` : ""}`;
  const verOperativo = useContext(VerOperativo);
  const conFormulario = usePidio("formulario");
  const conPunto = usePidio("punto");
  const conConductor = usePidio("conductor");

  // Lugar (2026-11-27): la zonal y, debajo, el punto; la celda lleva la alerta del punto.
  if (columna === "zonal" && conPunto) {
    const punto = valorDeColumna(operativo, "punto");
    return (
      <CeldaAlerta
        alertas={operativo.alertas}
        campo="puntoEncuentro"
        rowSpan={rowSpan}
        centrado={centrado}
        alMedio={alMedio}
        className={borde}
      >
        {texto || "—"}
        {punto && <LineaSecundaria>{punto}</LineaSecundaria>}
      </CeldaAlerta>
    );
  }

  // Transporte (2026-11-27): el tipo y, debajo, el conductor y la placa.
  if (columna === "transporte" && conConductor) {
    return <CeldaTransporte operativo={operativo} rowSpan={rowSpan} alin={alin} />;
  }

  if (columna === "conductor") {
    return <CeldaConductor operativo={operativo} rowSpan={rowSpan} alin={alin} />;
  }

  if (columna in CAMPO_ALERTADO) {
    return (
      <CeldaAlerta
        alertas={operativo.alertas}
        campo={CAMPO_ALERTADO[columna as keyof typeof CAMPO_ALERTADO]}
        rowSpan={rowSpan}
        centrado={centrado}
        alMedio={alMedio}
        className={borde}
      >
        {columna === "observaciones" ? (
          // Una tarjeta por nota (2026-10-19), con la compartida: `NotasObservacion`, el mismo
          // componente de la Jornada y la Matriz. El «Vehículo exclusivo» va encima, fuera de él.
          <span className="flex flex-col items-start gap-1">
            {operativo.esMacrooperativo && (
              <Badge variante="outline" title={operativo.justificacionExclusivo ?? undefined}>
                Vehículo exclusivo
              </Badge>
            )}
            {(notasDe(operativo).length > 0 ||
              notaDeComposicion(operativo.composicion?.areasPendientes) !== null ||
              !operativo.esMacrooperativo) && (
              <NotasObservacion
                notas={notasDe(operativo)}
                // La composición del registro, como nota informativa (2026-10-22): quien
                // registra decide si agrega a esa persona.
                informativas={informativasDe(operativo)}
                onIrA={verOperativo}
                etiqueta={`Observaciones de ${operativo.identificador}`}
              />
            )}
          </span>
        ) : (
          texto || null
        )}
      </CeldaAlerta>
    );
  }

  /*
    Formulario compacto (2026-10-19): el punto de su color —lo entrega el servidor, regla 3— y
    «N · CÓDIGO» en una línea; el nombre completo, en el tooltip. El filtro busca por número,
    código o nombre (`valorDeColumna`).
  */
  if (columna === "formulario") {
    const formulario = operativo.formulario;
    return (
      <td className={`px-2 py-1 ${alin}`} rowSpan={rowSpan}>
        <Tooltip texto={`${formulario.numero}. ${formulario.nombre}`}>
          <span
            tabIndex={0}
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
            aria-label={`Formulario ${formulario.numero}. ${formulario.nombre}`}
          >
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: formulario.colorFondo }}
            />
            {formulario.numero} · {formulario.codigo}
          </span>
        </Tooltip>
      </td>
    );
  }

  /*
    Transporte requerido (2026-10-07): la etiqueta del tipo, con su nombre dentro (regla 6) y su
    explicación en `title`. Una sola forma con borde (2026-10-13): azul claro si pide vehículo,
    gris si es por propios medios. En los formularios que no habilitan vehículo —la antigua
    columna «Vehículo · No se activa»— el `title` lo dice.
  */
  if (columna === "transporte") {
    return (
      <td className={`px-2 py-1 ${alin}`} rowSpan={rowSpan}>
        <BadgeTransporte operativo={operativo} />
      </td>
    );
  }

  // El estado lleva color **y** palabra: el distintivo se resuelve por el mismo texto que
  // lee el funcionario, así que nunca pueden desalinearse (regla 6 de CLAUDE.md).
  if (columna === "estado" || columna === "asignacion") {
    return (
      <td className={`px-2 py-1 ${alin}`} rowSpan={rowSpan}>
        <StatusBadge estado={texto} />
      </td>
    );
  }

  /**
   * El identificador, y debajo de qué operativo nació si es un adicional.
   *
   * SE ESCRIBE CON PALABRAS, no con un color ni un icono (regla 6 de CLAUDE.md): en un
   * sistema llamado *cuadro de colores* esa disciplina exige atención deliberada. Y son
   * exactamente las palabras que devuelve `valorDeColumna`, así que quien filtre por
   * `OCPMO-004` encuentra el operativo y sus adicionales.
   */
  if (columna === "identificador") {
    return (
      <td className={`px-2 py-1 align-top${borde ? ` ${borde}` : ""}`} rowSpan={rowSpan}>
        {/* Una sola línea (2026-10-13): el código no se parte por sus guiones. */}
        <span className="app-id ds-sin-salto">{operativo.identificador}</span>
        {conFormulario && <LineaFormulario operativo={operativo} />}
        {operativo.origen && (
          <span className="mt-1 block">
            <Badge variante="outline">Adicional de {operativo.origen.identificador}</Badge>
          </span>
        )}
      </td>
    );
  }

  /*
    Tipo de control (2026-10-13): hasta dos tipos separados por coma y, si hay más, «+N» con
    todos en el `title`. El «Otro tipo (adicional)» va en una segunda línea gris, marcado como
    libre. Sin ninguno, «—». El filtro busca en todos y en el libre (`valorDeColumna`).
  */
  if (columna === "tipoControl") {
    const tipos = tiposDelOperativo(operativo);
    const libre = operativo.tipoLibre;

    return (
      <td className={`px-2 py-1 ${alin}`} rowSpan={rowSpan}>
        {tipos.length === 0 && !libre ? (
          "—"
        ) : (
          <>
            {tipos.length > 0 && <span>{tipos.join(", ")}</span>}
            {libre && (
              <LineaSecundaria>
                {libre} <em>(libre)</em>
              </LineaSecundaria>
            )}
          </>
        )}
      </td>
    );
  }

  return (
    <td
      className={`px-2 py-1 ${alin}`}
      rowSpan={rowSpan}
    >
      {/* Sin zonal se dice con «—», no con una celda en blanco que parezca un fallo de carga. */}
      {columna === "zonal" && texto === "" ? (
        "—"
      ) : columna === "horario" ? (
        <TextoHorario horario={texto} />
      ) : (
        texto
      )}
    </td>
  );
};

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LAS COPIAS DEL FORMULARIO 8, AGRUPADAS. 2026-09-14, a petición del negocio.
 *
 * El 8 genera N operativos idénticos de UNA persona (solo cambia el identificador). Se pintan
 * como un bloque: el IDENTIFICADOR y las ACCIONES bajan a la fila de cada operativo —así se
 * puede seguir editando/retirando cada código—, y TODO lo demás se fusiona en una celda que
 * abarca el grupo (`rowSpan`), con el personal mostrando «Nombre (n)». Reutiliza `Celda` para
 * cada columna del operativo.
 *
 * ALINEADO ARRIBA, NO CENTRADO (2026-09-21). Antes las celdas fusionadas se centraban
 * verticalmente, así que en un grupo de tres los datos salían pegados a la fila del MEDIO y las
 * otras dos parecían filas vacías —a la vista, operativos distintos—. Con `align-top` los datos
 * arrancan en la primera fila y el bloque se lee como UN solo operativo. Igual que la patrulla.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const GrupoForm8Operativos: FC<{
  operativos: Operativo[];
  columnas: ColumnaOperativo[];
  acciones?: (operativo: Operativo) => ReactNode;
  claseAcciones?: string;
  bandaGris: boolean;
}> = ({ operativos, columnas, acciones, claseAcciones = "", bandaGris }) => {
  const cabeza = operativos[0];
  const total = operativos.length;
  const nombreConConteo = `${valorDeColumna(cabeza, "personal")} (${total})`;
  const destacadoId = useContext(Destacado);
  const conTelefono = usePidio("telefono");

  return (
    <>
      {operativos.map((operativo, indice) => (
        <tr
          key={operativo.id}
          {...anclaDeFila(operativo.id)}
          className={`${claseDestello(operativo.id, destacadoId)}${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
        >
          {columnas.map((columna) => {
            // El identificador NO se fusiona: una fila (y una acción) por operativo.
            if (columna === "identificador") {
              return (
                <Celda
                  key={columna}
                  operativo={operativo}
                  columna={columna}
                />
              );
            }
            // El resto se pinta una vez, en la primera fila, y abarca el grupo.
            if (indice !== 0) return null;
            if (columna === "personal") {
              return (
                <CeldaAlerta
                  key={columna}
                  alertas={cabeza.alertas}
                  campo="personal"
                  rowSpan={total}
                >
                  {nombreConCargo(nombreConConteo, filasDePersonal(cabeza)[0]?.cargo, {
                    telefono: conTelefono ? filasDePersonal(cabeza)[0]?.telefono : null,
                  })}
                </CeldaAlerta>
              );
            }
            return (
              <Celda
                key={columna}
                operativo={cabeza}
                columna={columna}
                rowSpan={total}
              />
            );
          })}

          {/* La acción va por operativo: se conserva editar/retirar de cada código. */}
          {acciones && (
            <td className={`px-2 py-1 align-top ${claseAcciones}`}>{acciones(operativo)}</td>
          )}
        </tr>
      ))}
    </>
  );
};

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN REGISTRO CON LOTE, AGRUPADO. 2026-09-17 (igual que la matriz y la jornada).
 *
 * Los operativos de un mismo `grupoRegistro`: la PATRULLA del 5/6 (una persona por área) y —desde
 * el 2026-09-21— el REGISTRO del 8 (varias personas/copias del mismo registro). El IDENTIFICADOR
 * baja a la fila de cada código; la PERSONA y el TELÉFONO se fusionan POR PERSONA —con «(n)» en el
 * nombre cuando lleva varios operativos, las copias del 8—; el resto se fusiona sobre todo el grupo
 * con `rowSpan`, y el bloque lleva UN solo color. La patrulla ofrece «Agregar Personal» (aporte); el
 * 8 no —su rol no aporta—, así que sale solo «Editar» y el «Eliminar» por código.
 *
 * ALINEADA COMO LAS DEMÁS (2026-09-18): las celdas fusionadas NO se centran —`align-top`, como
 * cualquier otro operativo—, para que la patrulla recién registrada salga alineada con el resto y
 * no como un bloque centrado aparte.
 *
 * ACCIONES (2026-09-18; grupo único desde el 2026-10-13): el registro es UN operativo. La PATRULLA
 * (5/6) lleva desde el 2026-10-31 UNA celda combinada sobre todos sus códigos, «Todo el operativo»
 * (`accionesRegistro`): sin «Eliminar» por persona. El lote del 8 que no es patrulla sigue con su
 * grupo por fila (`accionesFilaPatrulla`). Sin ninguno, cae a la acción por operativo.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const GrupoForm6Operativos: FC<{
  operativos: Operativo[];
  columnas: ColumnaOperativo[];
  acciones?: (operativo: Operativo) => ReactNode;
  accionesFilaPatrulla?: (
    operativo: Operativo,
    grupo: Operativo[],
    esCabeza: boolean,
  ) => ReactNode;
  /** Las acciones de la patrulla COMPLETA (2026-10-31): una vez, en una celda combinada. */
  accionesRegistro?: (cabeza: Operativo, grupo: Operativo[]) => ReactNode;
  claseAcciones?: string;
  bandaGris: boolean;
}> = ({
  operativos,
  columnas,
  acciones,
  accionesFilaPatrulla,
  accionesRegistro,
  claseAcciones = "",
  bandaGris,
}) => {
  const destacadoId = useContext(Destacado);
  const conTelefono = usePidio("telefono");
  // La patrulla (5/6) lleva sus acciones UNA vez, sobre todos sus códigos (2026-10-31).
  const esPatrullaConAcciones =
    Boolean(accionesRegistro) && operativos[0]?.formulario.esPatrulla === true;
  // ORDEN DETERMINISTA DE LA PATRULLA (2026-09-18). Los códigos del grupo pueden llegar en distinto
  // orden según la pantalla (P-01 antepone los aportes recién puestos; P-02 los trae del servidor).
  // Se ordenan por identificador para que la CABEZA —de la que cuelgan «Editar»/«Agregar Personal»—
  // sea SIEMPRE la misma (el código del registrante, IGNECU), y así los botones se comporten IGUAL
  // en las dos tablas.
  // Y CADA PERSONA SEGUIDA (2026-10-28, la corrección de la Jornada y la Matriz): sobre ese orden,
  // `ordenarPorPersona` junta los códigos de cada quien sin mover la cabeza. El registro por zonas
  // ya no pasa por aquí: va siempre por `GrupoPorZonasOperativos` (2026-11-06).
  const porIdentificador = [...operativos].sort((una, otra) =>
    una.identificador.localeCompare(otra.identificador),
  );
  const personaDe = (operativo: Operativo): string =>
    String(operativo.personal[0]?.funcionarioId ?? `sin-${operativo.id}`);
  const ordenados = ordenarPorPersona(
    porIdentificador,
    personaDe,
    (operativo) => operativo.identificador,
  );
  const cabeza = ordenados[0];
  const total = ordenados.length;

  // HORARIO POR PERSONA cuando las ventanas de los códigos difieren (RN-66): cada persona de la
  // patrulla puede tener su turno propio. Si difieren, el horario BAJA por fila (como personal); si
  // todos coinciden, se fusiona como el resto. Así el código a otra hora deja de salirse del grupo.
  const horarioPorPersona =
    new Set(ordenados.map((operativo) => valorDeColumna(operativo, "horario")))
      .size > 1;

  // FUSIÓN POR PERSONA (2026-09-21). Una persona puede traer VARIOS códigos: las copias del 8
  // comparten funcionario (el mismo inspector con «cantidad de operativos» N). El NOMBRE, el
  // TELÉFONO y —si difiere— el HORARIO se fusionan por persona en vez de repetirse por fila, y el
  // nombre muestra el total de operativos de esa persona: «VILLAVICENCIO VACA MIGUEL ANGEL (2)».
  // En la patrulla (Form 5/6) cada persona trae UN solo código (n=1): no se muestra el conteo y el
  // marcado queda idéntico al de antes. Como `ordenados` va por identificador y el prefijo codifica
  // el área de cada persona, los códigos de una misma persona quedan contiguos y el `rowSpan` calza.
  const idDePersona = personaDe;
  const conteoPorPersona = new Map<string, number>();
  for (const operativo of ordenados) {
    const clave = idDePersona(operativo);
    conteoPorPersona.set(clave, (conteoPorPersona.get(clave) ?? 0) + 1);
  }

  return (
    <>
      {ordenados.map((operativo, indice) => {
        // Cada operativo de la patrulla lleva UNA persona: su nombre y teléfono van por fila.
        const persona = filasDePersonal(operativo)[0];
        // Cuántos códigos lleva esta persona en el grupo, y si esta es su PRIMERA fila (donde se
        // pintan sus celdas fusionadas). El resto de sus filas las omite el `rowSpan`.
        const codigosDeLaPersona = conteoPorPersona.get(idDePersona(operativo)) ?? 1;
        const abarcaPersona =
          codigosDeLaPersona > 1 ? codigosDeLaPersona : undefined;
        const esPrimeraDeLaPersona =
          ordenados.findIndex(
            (otro) => idDePersona(otro) === idDePersona(operativo),
          ) === indice;

        return (
          <tr
            key={operativo.id}
            {...anclaDeFila(operativo.id)}
            className={`${claseDestello(operativo.id, destacadoId)}${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
          >
            {columnas.map((columna) => {
              // El identificador baja POR FILA: una fila (y una acción) por cada código.
              if (columna === "identificador") {
                return (
                  <Celda
                    key={columna}
                    operativo={operativo}
                    columna={columna}
                  />
                );
              }
              // Personal y teléfono se fusionan POR PERSONA: solo en su primera fila, con «(n)» en
              // el nombre cuando la persona lleva varios operativos (las copias del 8).
              if (COLUMNAS_POR_PERSONA.includes(columna)) {
                if (!esPrimeraDeLaPersona) return null;
                if (columna === "personal") {
                  const etiqueta =
                    codigosDeLaPersona > 1
                      ? `${persona.nombre} (${codigosDeLaPersona})`
                      : persona.nombre;
                  return (
                    <CeldaAlerta
                      key={columna}
                      alertas={operativo.alertas}
                      campo="personal"
                      rowSpan={abarcaPersona}
                    >
                      {nombreConCargo(etiqueta, persona.cargo, {
                        telefono: conTelefono ? persona.telefono : null,
                      })}
                    </CeldaAlerta>
                  );
                }
                return (
                  <td
                    key={columna}
                    className={CLASE_TELEFONO}
                    rowSpan={abarcaPersona}
                  >
                    <TextoTelefono telefono={persona.telefono} />
                  </td>
                );
              }
              // El horario baja POR PERSONA cuando difiere entre los códigos (cada persona el suyo,
              // fusionado sobre sus copias).
              if (columna === "horario" && horarioPorPersona) {
                if (!esPrimeraDeLaPersona) return null;
                return (
                  <Celda
                    key={columna}
                    operativo={operativo}
                    columna={columna}
                    rowSpan={abarcaPersona}
                  />
                );
              }
              // El resto —horario (si coincide), zonal, punto…— se fusiona en la primera fila y
              // abarca el grupo. SIN `centrado`: se alinea arriba, como cualquier otro operativo.
              if (indice !== 0) return null;
              return (
                <Celda
                  key={columna}
                  operativo={cabeza}
                  columna={columna}
                  rowSpan={total}
                />
              );
            })}

            {/*
              LA PATRULLA (5/6) ES UN OPERATIVO (2026-10-31): sus acciones van UNA vez, en una celda
              combinada sobre todos sus códigos («Todo el operativo», `accionesRegistro`), y actúan
              sobre toda la patrulla. Ya no hay «Eliminar» por persona: quitar a una sola se hace en
              «Editar operativo». El lote del 8 que no es patrulla sigue con una celda por fila.
            */}
            {esPatrullaConAcciones ? (
              indice === 0 && (
                <td className={`px-2 py-1 align-middle ${claseAcciones}`} rowSpan={total}>
                  {accionesRegistro?.(cabeza, ordenados)}
                </td>
              )
            ) : accionesFilaPatrulla ? (
              <td className={`px-2 py-1 align-top ${claseAcciones}`}>
                {accionesFilaPatrulla(operativo, ordenados, indice === 0)}
              </td>
            ) : (
              acciones && (
                <td className={`px-2 py-1 align-top ${claseAcciones}`}>{acciones(operativo)}</td>
              )
            )}
          </tr>
        );
      })}
    </>
  );
};

/** Las zonas de un registro por zonas del listado (ver `bloquesDeZona`). */
const bloquesDeOperativos = (operativos: readonly Operativo[]): BloqueDeZona<Operativo>[] =>
  bloquesDeZona(operativos, {
    zonal: (operativo) => valorDeColumna(operativo, "zonal"),
    punto: (operativo) => valorDeColumna(operativo, "punto"),
    tipo: (operativo) => valorDeColumna(operativo, "tipoControl"),
    instituciones: (operativo) => operativo.instituciones.join(", "),
    identificador: (operativo) => operativo.identificador,
    esPrincipal: (operativo) => operativo.esZonaPrincipal,
  });

/** El borde que abre cada zona: separa un bloque de zona del siguiente, como en el Excel. */
const BORDE_ZONA = "border-t border-base-300";

/** Columnas que cambian por zona: abarcan solo las filas de su zona. */
const COLUMNAS_DE_ZONA: readonly ColumnaOperativo[] = ["zonal", "punto", "tipoControl"];

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL REGISTRO POR ZONAS DEL 8, EN DOS NIVELES. 2026-10-30 (igual que la Matriz y su PDF).
 *
 *   · lo del OPERATIVO —formulario, horario, persona, teléfono, transporte, conductor, estado,
 *     notas y ACCIONES— es una celda que abarca todas las filas;
 *   · lo de la ZONA —zonal (con «IG-001 a IG-010 · 10 controles» y «Zona principal»), punto y
 *     tipo— abarca solo las filas de su zona, y cada zona abre con un borde;
 *   · el identificador va por fila, con la marca de su zona (Z1, Z2…).
 * El «(n)» y «16 controles · 2 zonas» cuentan el registro entero (`TotalesPorRegistro`).
 *
 * CON UNA SOLA ZONA (2026-11-06) sigue siendo UN operativo: la zona es una celda que abarca todos
 * sus códigos con «IG-001 a IG-005 · 5 controles», la persona dice «Nombre (5)» y «5 controles · 1
 * zona», y las acciones van una vez. Sin la marca Z1, sin «Zona principal» ni «Prioridad: …», que
 * solo dicen algo entre varias zonas (`tieneVariasZonas`). Con UN solo código se lee como una fila
 * normal —sin «(1)», sin el resumen ni el rango—, pero sus acciones siguen siendo las del registro.
 *
 * LAS ACCIONES SON DEL REGISTRO COMPLETO (2026-10-31): el operativo es UNO aunque tenga varios
 * códigos. Van una vez, en la celda combinada (`accionesRegistro`), y la página las arma sobre TODO
 * el registro: «Editar» abre el cajón con todas sus zonas (`editarPorZonas`), «Ver detalle» el
 * registro completo y «Eliminar» retira todos sus códigos (`DELETE /operativos/registro/:grupo`).
 * Antes se pasaba la cabeza a `accionesFilaPatrulla` y «Eliminar» borraba solo el primer código.
 * Lo mismo vale para la patrulla 5/6 (2026-10-31): sus acciones van una vez, sin «Eliminar» por persona.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const GrupoPorZonasOperativos: FC<{
  operativos: Operativo[];
  columnas: ColumnaOperativo[];
  acciones?: (operativo: Operativo) => ReactNode;
  accionesFilaPatrulla?: (
    operativo: Operativo,
    grupo: Operativo[],
    esCabeza: boolean,
  ) => ReactNode;
  /** Las acciones del registro COMPLETO (2026-10-31): Editar, Ver detalle y Eliminar actúan sobre todo. */
  accionesRegistro?: (cabeza: Operativo, grupo: Operativo[]) => ReactNode;
  claseAcciones?: string;
  bandaGris: boolean;
}> = ({
  operativos,
  columnas,
  acciones,
  accionesFilaPatrulla,
  accionesRegistro,
  claseAcciones = "",
  bandaGris,
}) => {
  const destacadoId = useContext(Destacado);
  const totales = useContext(TotalesPorRegistro);
  const conTelefono = usePidio("telefono");
  const conPunto = usePidio("punto");
  const conConductor = usePidio("conductor");
  const bloques = bloquesDeOperativos(operativos);
  const filas = bloques.flatMap((bloque) => bloque.filas);
  const cabeza = filas[0];
  const total = filas.length;
  const enElRegistro = totales?.get(cabeza.grupoRegistro) ?? total;
  const persona = filasDePersonal(cabeza)[0];
  const varias = tieneVariasZonas(bloques);
  // Un registro de un solo código se lee como una fila normal (sin «(1)», resumen ni rango).
  const unSoloCodigo = enElRegistro === 1;
  const resumen = unSoloCodigo ? undefined : resumenDelRegistro(bloques, enElRegistro);

  return (
    <>
      {bloques.map((bloque) =>
        bloque.filas.map((operativo, enLaZona) => {
          const indice = filas.indexOf(operativo);
          const abarcaZona = bloque.filas.length > 1 ? bloque.filas.length : undefined;
          return (
            <tr
              key={operativo.id}
              {...anclaDeFila(operativo.id)}
              className={`${claseDestello(operativo.id, destacadoId)}${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
            >
              {columnas.map((columna) => {
                if (columna === "identificador") {
                  return (
                    <td
                      key={columna}
                      className={`px-2 py-1 align-top${enLaZona === 0 ? ` ${BORDE_ZONA}` : ""}`}
                    >
                      <span className="ds-sin-salto">
                        {varias && (
                          <Badge
                            variante={bloque.esPrincipal ? "outline" : "ghost"}
                            title={bloque.zonal}
                            className="mr-1"
                          >
                            {bloque.marca}
                          </Badge>
                        )}
                        <span className="app-id">{operativo.identificador}</span>
                      </span>
                    </td>
                  );
                }

                if (COLUMNAS_DE_ZONA.includes(columna)) {
                  if (enLaZona !== 0) return null;
                  if (columna === "zonal") {
                    return (
                      <td
                        key={columna}
                        // Ancho mínimo (2026-10-31): «Zonal La Mariscal» en una o dos líneas y el
                        // rango «IG-001 a IG-010 · 10 controles» en una sola.
                        className={`px-2 py-1 align-middle ${BORDE_ZONA}`}
                        rowSpan={abarcaZona}
                      >
                        <span className="block font-semibold text-app-strong">{bloque.zonal}</span>
                        {conPunto && valorDeColumna(bloque.filas[0], "punto") && (
                          <LineaSecundaria>{valorDeColumna(bloque.filas[0], "punto")}</LineaSecundaria>
                        )}
                        {!unSoloCodigo && <LineaSecundaria>{bloque.rango}</LineaSecundaria>}
                        {varias && bloque.esPrincipal && (
                          <span className="block text-xs font-semibold text-primary">
                            Zona principal
                          </span>
                        )}
                      </td>
                    );
                  }
                  return (
                    <Celda
                      key={columna}
                      operativo={bloque.filas[0]}
                      columna={columna}
                      rowSpan={abarcaZona}
                      alMedio
                      borde={BORDE_ZONA}
                    />
                  );
                }

                // Lo del operativo: una vez, en la primera fila, abarcando el registro entero.
                if (indice !== 0) return null;
                if (columna === "personal") {
                  return (
                    <CeldaAlerta
                      key={columna}
                      alertas={cabeza.alertas}
                      campo="personal"
                      rowSpan={total}
                      alMedio
                      pie={resumen}
                    >
                      {persona &&
                        nombreConCargo(
                          unSoloCodigo ? persona.nombre : `${persona.nombre} (${enElRegistro})`,
                          persona.cargo,
                          { telefono: conTelefono ? (persona.telefono ?? SIN_TELEFONO) : null },
                        )}
                    </CeldaAlerta>
                  );
                }
                if (columna === "telefono") {
                  return (
                    <td
                      key={columna}
                      className="px-2 py-1 align-middle whitespace-nowrap text-xs"
                      rowSpan={total}
                    >
                      <TextoTelefono telefono={persona?.telefono ?? null} />
                    </td>
                  );
                }
                if (columna === "transporte" && conConductor) {
                  return (
                    <CeldaTransporte
                      key={columna}
                      operativo={cabeza}
                      rowSpan={total}
                      alin="align-middle"
                      pie={varias ? prioridadDelTransporte(bloques) : undefined}
                    />
                  );
                }
                if (columna === "conductor") {
                  return (
                    <CeldaConductor
                      key={columna}
                      operativo={cabeza}
                      rowSpan={total}
                      alin="align-middle"
                      pie={varias ? prioridadDelTransporte(bloques) : undefined}
                    />
                  );
                }
                return (
                  <Celda
                    key={columna}
                    operativo={cabeza}
                    columna={columna}
                    rowSpan={total}
                    alMedio
                  />
                );
              })}

              {/* Las acciones, UNA vez por operativo: una celda que abarca el registro entero. */}
              {indice === 0 && (accionesRegistro || accionesFilaPatrulla || acciones) && (
                <td className={`px-2 py-1 align-middle ${claseAcciones}`} rowSpan={total}>
                  {accionesRegistro
                    ? accionesRegistro(cabeza, filas)
                    : accionesFilaPatrulla
                      ? accionesFilaPatrulla(cabeza, filas, true)
                      : acciones?.(cabeza)}
                </td>
              )}
            </tr>
          );
        }),
      )}
    </>
  );
};

export default TablaOperativos;

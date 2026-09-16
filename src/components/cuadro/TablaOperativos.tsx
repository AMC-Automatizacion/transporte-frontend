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
 * LA COMPARTEN P-01 Y P-02, QUE MIRAN LO MISMO CON DISTINTO PROPÓSITO.
 *
 *   · **P-01** la usa como «resultado inmediato» (FASE5 §4.1): quien registra ve la fila
 *     aparecer sin cambiar de pantalla. Sin filtros, sin paginar, sin acciones.
 *   · **P-02** la usa como listado de la jornada: con fila de filtros, paginación y las
 *     acciones de editar y retirar.
 *
 * Las diferencias viajan **como propiedades opcionales cuyo valor por defecto es lo que
 * P-01 ya hacía**. Duplicar el componente habría sido más cómodo hoy y peor mañana: la
 * celda con alerta es la pieza que traduce el color a texto (regla 6), y dos copias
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
 *      justo lo contrario para el retiro: `ModalConfirmacion` se usa directamente
 *      (FASE5 §4.6, y el comentario de `interfaces/Modal.ts`).
 *   3. Trae dos botones fijos de exportación a CSV y PDF **que no hacen nada**. Sacar el
 *      cuadro a un archivo no es una función que nadie haya pedido en esta pantalla, y en
 *      un sistema que nació de una filtración por WhatsApp no es un detalle menor.
 *
 * `Table` sigue siendo lo correcto donde la consulta la resuelva el servidor —P-07, con
 * cincuenta y dos funcionarios y filtros reales—; y allí sí habrá que memoizar
 * `findRecordsFn` con `useCallback`, como advierte el plan.
 */

import type { FC, ReactNode } from "react";

import type { Operativo } from "../../interfaces/Operativo.ts";
import { colorEstado } from "../../config/env.ts";
import {
  COLUMNAS_FILTRABLES,
  COLUMNAS_SESION,
  TITULO_COLUMNA,
  filasDePersonal,
  horarioBajaPorPersona,
  nombreEstadoTransporte,
  valorDeColumna,
  type ColumnaOperativo,
  type FiltrosListado,
} from "../../utils/listadoOperativos.util.ts";
import { agruparConsecutivos } from "../../utils/agrupacionForm8.util.ts";
import CeldaAlerta from "./CeldaAlerta.tsx";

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
 * Columnas que se comparan para decidir si dos operativos son «la misma copia» del formulario 8
 * (todas menos identificador y formulario). Se comparan por su TEXTO —lo mismo que ve el usuario—
 * vía `valorDeColumna`, así la celda fusionada nunca miente.
 */
const COLUMNAS_DE_FUSION: readonly ColumnaOperativo[] = [
  "horario",
  "personal",
  "telefono",
  "zonal",
  "punto",
  "tipo",
  "conductor",
  "vehiculo",
  "estado",
  "observaciones",
];

/**
 * Clave de fusión de las copias del formulario 8: operativos de UNA sola persona idénticos salvo
 * el identificador. `null` = no se agrupa (más de una persona). Ver `agrupacionForm8.util.ts`.
 */
const claveDeFusion = (operativo: Operativo): string | null => {
  if (operativo.personal.length !== 1) return null;
  return JSON.stringify([
    operativo.personal[0].funcionarioId,
    operativo.esAdicional,
    ...COLUMNAS_DE_FUSION.map((columna) => valorDeColumna(operativo, columna)),
  ]);
};

/** Columnas que se pintan como celda con alerta, y a qué campo alertado corresponden. */
const CAMPO_ALERTADO = {
  personal: "personal",
  punto: "puntoEncuentro",
  tipo: "tipoControl",
  conductor: "conductor",
  vehiculo: "placa",
  observaciones: "observaciones",
} as const;

type TablaOperativosProps = {
  operativos: Operativo[];
  /** Por defecto, las de P-01. */
  columnas?: ColumnaOperativo[];
  /** Qué decir cuando no hay filas. La pantalla distingue «sin datos» de «sin coincidencias». */
  mensajeVacio?: ReactNode;
  /** Con `onFiltroChange` se dibuja la fila de filtros. Sin ella, no. */
  filtros?: FiltrosListado;
  onFiltroChange?: (columna: ColumnaOperativo, valor: string) => void;
  /** Contenido de la columna de acciones. Sin ella, la columna no existe. */
  acciones?: (operativo: Operativo) => ReactNode;
};

const TablaOperativos: FC<TablaOperativosProps> = ({
  operativos,
  columnas = COLUMNAS_SESION,
  mensajeVacio = "Los operativos que registre en esta sesión aparecerán aquí.",
  filtros,
  onFiltroChange,
  acciones,
}) => {
  const conFiltros = Boolean(onFiltroChange);
  const totalColumnas = columnas.length + (acciones ? 1 : 0);

  return (
    <div className="overflow-x-auto">
      {/*
        SIN `table-zebra`: rayaba por `<tr>`, y un operativo (o un grupo de copias del 8) puede
        ocupar varios `<tr>`, así que el bloque salía a dos tonos. La banda se pinta POR OPERATIVO
        —o por GRUPO— en `FilasDelOperativo`/`GrupoForm8Operativos` (2026-09-14, igual que la matriz
        y la jornada): un solo tono por operativo, gris y blanco alternos.
      */}
      <table className="table table-sm">
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th
                key={columna}
                scope="col"
              >
                {TITULO_COLUMNA[columna]}
              </th>
            ))}
            {acciones && <th scope="col">Acciones</th>}
          </tr>

          {conFiltros && (
            <tr>
              {columnas.map((columna) => (
                <th key={columna}>
                  {COLUMNAS_FILTRABLES.includes(columna) ? (
                    <input
                      type="search"
                      className="input input-xs w-full"
                      placeholder="Filtrar…"
                      aria-label={`Filtrar por ${TITULO_COLUMNA[columna].toLowerCase()}`}
                      value={filtros?.[columna] ?? ""}
                      onChange={(evento) =>
                        onFiltroChange?.(columna, evento.target.value)
                      }
                    />
                  ) : null}
                </th>
              ))}
              {acciones && <th />}
            </tr>
          )}
        </thead>

        <tbody>
          {operativos.length === 0 ? (
            <tr>
              <td
                colSpan={totalColumnas}
                className="px-2 py-6 text-center text-sm text-base-content/70"
              >
                {mensajeVacio}
              </td>
            </tr>
          ) : (
            // Las copias del formulario 8 (varios operativos idénticos de una persona) se juntan
            // en un grupo; los demás quedan en grupos de uno. Ver `agrupacionForm8.util.ts`.
            agruparConsecutivos(operativos, claveDeFusion).map((grupo, indiceGrupo) =>
              grupo.length === 1 ? (
                <FilasDelOperativo
                  key={grupo[0].id}
                  operativo={grupo[0]}
                  columnas={columnas}
                  acciones={acciones}
                  bandaGris={indiceGrupo % 2 === 0}
                />
              ) : (
                <GrupoForm8Operativos
                  key={grupo[0].id}
                  operativos={grupo}
                  columnas={columnas}
                  acciones={acciones}
                  bandaGris={indiceGrupo % 2 === 0}
                />
              ),
            )
          )}
        </tbody>
      </table>
    </div>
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
  bandaGris: boolean;
}> = ({ operativo, columnas, acciones, bandaGris }) => {
  const filas = filasDePersonal(operativo);
  const abarca = filas.length > 1 ? filas.length : undefined;

  /*
    RN-66: el horario baja a la fila de cada persona cuando los turnos difieren, igual que
    en `TablaMatriz`. Con turnos iguales —o una sola persona— sigue abarcando con `rowSpan`.
  */
  const horarioPersonal = horarioBajaPorPersona(operativo);
  const esPorPersona = (columna: ColumnaOperativo): boolean =>
    COLUMNAS_POR_PERSONA.includes(columna) ||
    (columna === "horario" && horarioPersonal);

  const textoDePersona = (
    columna: ColumnaOperativo,
    fila: { nombre: string; telefono: string; horario: string },
  ): string =>
    columna === "personal"
      ? fila.nombre
      : columna === "horario"
        ? fila.horario
        : fila.telefono;

  return (
    <>
      {filas.map((fila, indice) => (
        <tr
          key={indice}
          className={`${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
        >
          {columnas.map((columna) =>
            esPorPersona(columna) ? (
              <CeldaDePersona
                key={columna}
                operativo={operativo}
                columna={columna}
                texto={textoDePersona(columna, fila)}
              />
            ) : (
              // Lo que es del operativo se pinta una vez, en el primer renglón.
              indice === 0 && (
                <Celda
                  key={columna}
                  operativo={operativo}
                  columna={columna}
                  rowSpan={abarca}
                />
              )
            ),
          )}

          {acciones && indice === 0 && (
            <td
              className="px-2 py-1 align-top"
              rowSpan={abarca}
            >
              {acciones(operativo)}
            </td>
          )}
        </tr>
      ))}
    </>
  );
};

/**
 * La celda de una persona: su nombre o su teléfono, en su propio renglón.
 *
 * La de personal conserva su `CeldaAlerta` **sin `rowSpan`**: ALV-01 solo se emite cuando
 * el operativo no tiene a nadie, y entonces hay un único renglón. Con gente asignada no
 * hay alerta que pintar y la celda es una corriente.
 */
const CeldaDePersona: FC<{
  operativo: Operativo;
  columna: ColumnaOperativo;
  texto: string;
}> = ({ operativo, columna, texto }) => {
  if (columna === "personal") {
    return (
      <CeldaAlerta
        alertas={operativo.alertas}
        campo="personal"
      >
        {texto || null}
      </CeldaAlerta>
    );
  }

  return (
    <td className="px-2 py-1 align-top whitespace-nowrap font-mono text-xs">
      {texto}
    </td>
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
}> = ({ operativo, columna, rowSpan, centrado }) => {
  const texto = valorDeColumna(operativo, columna);
  const alin = centrado ? "align-middle text-center" : "align-top";

  if (columna in CAMPO_ALERTADO) {
    /*
      En conductor y vehículo el único texto propio posible es una condición que deriva
      del formulario —«Propios medios», «No se activa»—, nunca un nombre ni una placa:
      `Operativo` no los trae. Se pinta como distintivo para que no se lea como un dato
      capturado, igual que los campos calculados de la regla 5.
    */
    const derivado =
      texto !== "" && (columna === "conductor" || columna === "vehiculo");

    return (
      <CeldaAlerta
        alertas={operativo.alertas}
        campo={CAMPO_ALERTADO[columna as keyof typeof CAMPO_ALERTADO]}
        rowSpan={rowSpan}
        centrado={centrado}
      >
        {derivado ? (
          <span className="badge badge-ghost badge-sm">{texto}</span>
        ) : (
          texto || null
        )}
      </CeldaAlerta>
    );
  }

  // El estado lleva color **y** palabra: el distintivo se resuelve por el mismo texto que
  // lee el funcionario, así que nunca pueden desalinearse (regla 6 de CLAUDE.md).
  if (columna === "estado") {
    return (
      <td
        className={`px-2 py-1 ${alin}`}
        rowSpan={rowSpan}
      >
        <span
          className={`badge badge-sm ${colorEstado(
            nombreEstadoTransporte[operativo.estadoTransporte],
          )}`}
        >
          {texto}
        </span>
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
      <td
        className="px-2 py-1 align-top"
        rowSpan={rowSpan}
      >
        <span className="font-mono text-xs font-semibold">
          {operativo.identificador}
        </span>
        {operativo.origen && (
          <span className="badge badge-outline badge-xs mt-1 block w-fit">
            Adicional de {operativo.origen.identificador}
          </span>
        )}
      </td>
    );
  }

  return (
    <td
      className={`px-2 py-1 ${alin}`}
      rowSpan={rowSpan}
    >
      {texto}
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
 * ═══════════════════════════════════════════════════════════════════════════════
 */
const GrupoForm8Operativos: FC<{
  operativos: Operativo[];
  columnas: ColumnaOperativo[];
  acciones?: (operativo: Operativo) => ReactNode;
  bandaGris: boolean;
}> = ({ operativos, columnas, acciones, bandaGris }) => {
  const cabeza = operativos[0];
  const total = operativos.length;
  const nombreConConteo = `${valorDeColumna(cabeza, "personal")} (${total})`;

  return (
    <>
      {operativos.map((operativo, indice) => (
        <tr
          key={operativo.id}
          className={`${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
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
                  centrado
                >
                  {nombreConConteo}
                </CeldaAlerta>
              );
            }
            return (
              <Celda
                key={columna}
                operativo={cabeza}
                columna={columna}
                rowSpan={total}
                centrado
              />
            );
          })}

          {/* La acción va por operativo: se conserva editar/retirar de cada código. */}
          {acciones && (
            <td className="px-2 py-1 align-top">{acciones(operativo)}</td>
          )}
        </tr>
      ))}
    </>
  );
};

export default TablaOperativos;

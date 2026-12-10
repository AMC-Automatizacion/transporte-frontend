/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro por zonas del formulario 8 · Matriz y Jornada
 * Archivo: GrupoPorZonas.tsx
 * Responsabilidad: Pintar un registro por zonas en DOS NIVELES con `rowSpan`, el mismo en la
 *   Matriz Consolidada y en la Jornada del Día.
 * Fecha: 2026-10-31
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN SOLO COMPONENTE PARA LAS DOS TABLAS. Nació en `TablaMatriz` el 2026-10-30 y salió aquí cuando
 * la Jornada pidió la misma estructura: dos copias habrían empezado a diferir con el primer ajuste.
 * Las dos tablas tienen las mismas doce columnas —la Jornada suma «Acciones», que llega por
 * `acciones`— y la misma forma de fila (`FilaPorZonas`).
 *
 * Una persona, varias zonas, un mismo `grupoRegistro`, como en el Excel:
 *   · lo del OPERATIVO —horario, persona, teléfono, conductor, placa, estado, notas y acciones—
 *     abarca todas las filas (`rowSpan` = total);
 *   · lo de la ZONA —zonal (con el rango «IG-001 a IG-010 · 10 controles» y «Zona principal»),
 *     punto, tipo e instituciones— abarca solo las filas de esa zona;
 *   · el identificador va por fila, con la marca de su zona (Z1, Z2…).
 * La zona principal va primero y cada zona abre con el borde de separación, que cruza el
 * identificador y las columnas de zona. Desde el 2026-11-19 (entrega unificada) todo va arriba
 * (`align-top`), como el resto de la fila, y la columna «Aprobación» lleva `CeldaAprobacion`.
 *
 * CON UNA SOLA ZONA (2026-11-06) también es UN operativo (`esOperativoAgrupado`): la zona es una
 * celda que abarca todos sus códigos con el rango «IG-001 a IG-005 · 5 controles», y sin la marca
 * Z1, sin «Zona principal» ni «Prioridad: …», que solo dicen algo entre varias (`tieneVariasZonas`).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC, ReactNode } from "react";

import CeldaAlerta from "./CeldaAlerta.tsx";
import NotasDeFila from "./NotasDeFila.tsx";
import { ChipEditado, ObservacionesDeFila } from "../jornada/RevisionJornada.tsx";
import { CeldaAprobacion } from "./AprobacionPorPersona.tsx";
import Badge from "../ui/Badge.tsx";
import { CeldaHorario, CeldaNumero, LineaSecundaria } from "../ui/Celda.tsx";
import type { Alerta } from "../../interfaces/Alerta.ts";
import type { AreaPersonal } from "../../interfaces/Formulario.ts";
import type { AprobacionCompartida, AprobacionOperativo } from "../../interfaces/Aprobacion.ts";
import type {
  EstadoTransporte,
  EstadoTransporteVisible,
  NotaOperativo,
} from "../../interfaces/Operativo.ts";
import { useAnclaDeFila } from "../../hooks/useAnclaDeFila.ts";
import { horarioOperativoDeTexto } from "../../utils/horarioOperativo.util.ts";
import {
  bloquesDeFilas,
  prioridadDelTransporte,
  resumenDelRegistro,
  tieneVariasZonas,
  type BloqueDeZona,
} from "../../utils/zonasDelBloque.util.ts";

/** Lo que el bloque lee de una fila: la forma común de `FilaMatriz` y `FilaJornada`. */
export interface FilaPorZonas {
  id: number;
  identificador: string;
  esLote: boolean;
  esZonaPrincipal?: boolean | null;
  horario: string;
  esNocturno: boolean;
  personal: {
    nombre: string;
    telefono: string | null;
    cargo?: string | null;
    esResponsable: boolean;
  }[];
  zonales: string[];
  puntoEncuentro: string;
  tipoControl: string;
  instituciones: string[];
  conductor: string | null;
  placa: string | null;
  estadoTransporte: EstadoTransporte;
  estadoVisible?: EstadoTransporteVisible;
  tipoTransporte?: string | null;
  aprobacionOperativo?: AprobacionOperativo;
  aprobacionCompartida?: AprobacionCompartida | null;
  alertas: Alerta[];
  notas?: NotaOperativo[];
  observaciones: string[];
  composicionPorInformar?: AreaPersonal[];
}

/** El borde que abre cada operativo y cada zona (`border-t border-base-300`, del inventario). */
const BORDE = "border-t border-base-300";

type GrupoPorZonasProps<F extends FilaPorZonas> = {
  filas: F[];
  bandaGris: boolean;
  /** Contenido de la celda «Acciones» del operativo (la Jornada). Sin él, no hay columna. */
  acciones?: (cabeza: F, filas: F[]) => ReactNode;
};

const GrupoPorZonas = <F extends FilaPorZonas>({
  filas: llegadas,
  bandaGris,
  acciones,
}: GrupoPorZonasProps<F>) => {
  const bloques = bloquesDeFilas(llegadas);
  const filas = bloques.flatMap((bloque) => bloque.filas);
  const cabeza = filas[0];
  const persona = cabeza.personal[0];
  const total = filas.length;
  const varias = tieneVariasZonas(bloques);
  const anclaDeFila = useAnclaDeFila();
  const nombre = persona?.nombre
    ? `${persona.esResponsable ? `${persona.nombre} (R)` : persona.nombre} (${total})`
    : null;

  return (
    <>
      {bloques.map((bloque) =>
        bloque.filas.map((fila, enLaZona) => {
          const indice = filas.indexOf(fila);
          return (
            <tr
              key={fila.id}
              {...anclaDeFila(fila.id).ancla}
              className={`${anclaDeFila(fila.id).destello}${bandaGris ? "bg-base-200 " : ""}hover:bg-primary/5`}
            >
              <td
                className={`ds-sin-salto px-3 py-1 align-top font-mono font-semibold${enLaZona === 0 ? ` ${BORDE}` : ""}`}
              >
                {varias && (
                  <Badge
                    variante={bloque.esPrincipal ? "outline" : "ghost"}
                    title={bloque.zonal}
                    className="mr-2"
                  >
                    {bloque.marca}
                  </Badge>
                )}
                {fila.identificador}
                <ChipEditado operativoId={fila.id} />
              </td>

              {indice === 0 && (
                <>
                  <td className={`px-3 py-1 align-top ${BORDE}`} rowSpan={total}>
                    <CeldaHorario horario={horarioOperativoDeTexto(cabeza.horario)} />
                    {cabeza.esNocturno && (
                      <Badge variante="ghost" className="mt-1">Nocturno</Badge>
                    )}
                  </td>
                  <CeldaAlerta
                    alertas={cabeza.alertas}
                    campo="personal"
                    rowSpan={total}
                    className={BORDE}
                  >
                    {nombre && (
                      <>
                        <span className="block font-semibold text-app-strong">{nombre}</span>
                        {persona?.cargo && <LineaSecundaria>{persona.cargo}</LineaSecundaria>}
                        {/* El teléfono bajo la persona (2026-11-27, plan `PLAN-tablas-completas.md`). */}
                        <LineaSecundaria rotulo="Tel.">
                          <CeldaNumero>{persona?.telefono ?? "Sin teléfono"}</CeldaNumero>
                        </LineaSecundaria>
                        <LineaSecundaria>{resumenDelRegistro(bloques)}</LineaSecundaria>
                      </>
                    )}
                  </CeldaAlerta>
                </>
              )}

              {enLaZona === 0 && <CeldasDeZona bloque={bloque} varias={varias} />}

              {indice === 0 && (
                <>
                  <CeldaAlerta
                    alertas={cabeza.alertas}
                    campo="conductor"
                    textoCorto="Sin asignar"
                    rowSpan={total}
                    className={BORDE}
                    pie={varias ? prioridadDelTransporte(bloques) : null}
                  >
                    {/* Transporte: el conductor y, debajo, la placa (2026-11-27). */}
                    {cabeza.conductor ? (
                      <>
                        {cabeza.conductor}
                        <LineaSecundaria>
                          <CeldaNumero>{cabeza.placa || "Sin asignar"}</CeldaNumero>
                        </LineaSecundaria>
                      </>
                    ) : null}
                  </CeldaAlerta>
                  <td className={`px-3 py-1 align-top ${BORDE}`} rowSpan={total}>
                    <CeldaAprobacion fila={cabeza} />
                  </td>
                  <td className={`px-2 py-1 align-top ${BORDE}`} rowSpan={total}>
                    <NotasDeFila fila={cabeza} />
                    {/* Las observaciones del Aprobador (2026-11-12); solo con su contexto (Jornada). */}
                    <ObservacionesDeFila fila={cabeza} />
                  </td>
                  {acciones && (
                    <td className={`ds-sin-salto px-3 py-1 align-top ${BORDE}`} rowSpan={total}>
                      {acciones(cabeza, filas)}
                    </td>
                  )}
                </>
              )}
            </tr>
          );
        }),
      )}
    </>
  );
};

/**
 * Lugar (la zonal con su punto, su rango y, entre varias, «Zona principal») y Tipo de control (con
 * sus instituciones debajo) de UNA zona (columnas agrupadas, 2026-11-27).
 */
const CeldasDeZona: FC<{ bloque: BloqueDeZona<FilaPorZonas>; varias: boolean }> = ({
  bloque,
  varias,
}) => {
  const primera = bloque.filas[0];
  const abarca = bloque.filas.length > 1 ? bloque.filas.length : undefined;
  return (
    <>
      <CeldaAlerta
        alertas={primera.alertas}
        campo="puntoEncuentro"
        rowSpan={abarca}
        className={BORDE}
      >
        <span className="block font-semibold text-app-strong">{bloque.zonal}</span>
        {bloque.punto && <LineaSecundaria>{bloque.punto}</LineaSecundaria>}
        <LineaSecundaria>{bloque.rango}</LineaSecundaria>
        {varias && bloque.esPrincipal && (
          <span className="block text-xs font-semibold text-primary">Zona principal</span>
        )}
      </CeldaAlerta>
      <CeldaAlerta
        alertas={primera.alertas}
        campo="tipoControl"
        rowSpan={abarca}
        className={BORDE}
      >
        {bloque.tipo || bloque.instituciones ? (
          <>
            {bloque.tipo}
            {bloque.instituciones && <LineaSecundaria>{bloque.instituciones}</LineaSecundaria>}
          </>
        ) : null}
      </CeldaAlerta>
    </>
  );
};

export default GrupoPorZonas;

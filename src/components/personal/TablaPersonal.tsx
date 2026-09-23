/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: TablaPersonal.tsx
 * Responsabilidad: Listar el maestro con su situación, y dejar obrar sobre cada ficha.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * NI LA AUSENCIA NI LA BAJA DEPENDEN DEL COLOR. Regla 6, casos 3 y 4 del plan.
 *
 *   · Quien está ausente lleva `badge badge-warning` **con la situación y hasta cuándo**:
 *     «Vacaciones hasta el 2026-08-08», no un cuadrito naranja.
 *   · Quien está de baja lleva la fila atenuada **y** un distintivo que dice «Inactivo».
 *     La atenuación sola es indistinguible de una fila normal para quien no percibe bien
 *     el contraste, y en un maestro de personal confundir activo con inactivo significa
 *     convocar a alguien que ya no trabaja aquí.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LA CÉDULA Y EL TELÉFONO SE MUESTRAN AQUÍ Y EN NINGÚN OTRO SITIO. Es la única pantalla
 * cuyo contrato los devuelve —`FuncionarioResponseDto`, solo `ADMINISTRADOR`—; el resto
 * del sistema trabaja con nombre y área. Ver RN-34.
 */

import type { FC } from "react";

import Iconos from "../common/Iconos.tsx";

import type { Disponibilidad, Funcionario } from "../../interfaces/Personal.ts";
import type { Zonal } from "../../interfaces/Formulario.ts";
import {
  NOMBRE_AREA,
  NOMBRE_CONTRATO,
  ausenciaVigente,
  nombreCompleto,
  textoDeAusencia,
} from "../../utils/personal.util.ts";

type TablaPersonalProps = {
  personal: Funcionario[];
  /**
   * Catálogo de zonales, para mostrar el NOMBRE de la zona que gestiona cada persona
   * (la ficha guarda solo el `zonalId`). Solo el personal DMIP la lleva; el resto va sin ella.
   */
  zonales: Zonal[];
  /** Ausencias ya consultadas, por funcionario. Ausente = todavía no se sabe. */
  ausencias: Record<number, Disponibilidad[]>;
  hoy: string;
  seleccionadoId: number | null;
  onSeleccionar: (funcionario: Funcionario) => void;
  onEditar: (funcionario: Funcionario) => void;
  onDarDeBaja: (funcionario: Funcionario) => void;
  /** Reingreso de una ficha desactivada. Sin él, las inactivas no se pueden readmitir. */
  onReactivar?: (funcionario: Funcionario) => void;
  /**
   * Si quien mira administra el maestro. Falso para los tres roles departamentales, que
   * desde el 2026-08-27 consultan la ficha y anotan ausencias, pero no editan ni dan de
   * baja.
   *
   * SE OCULTAN LOS BOTONES, NO SE APAGAN. Un botón apagado insinúa que en otro momento
   * serviría, y a ese perfil no le servirá nunca: el servidor los cierra con su propio
   * `@Roles`. Mismo criterio que el modo «solo personal» de P-02.
   */
  puedeAdministrar: boolean;
  mensajeVacio: string;
};

const TablaPersonal: FC<TablaPersonalProps> = ({
  personal,
  zonales,
  ausencias,
  hoy,
  seleccionadoId,
  onSeleccionar,
  onEditar,
  onDarDeBaja,
  onReactivar,
  puedeAdministrar,
  mensajeVacio,
}) => {
  // La ficha guarda `zonalId`; aquí se pinta el nombre de la zona que gestiona la persona.
  const nombreZonal = new Map(zonales.map((zonal) => [zonal.id, zonal.nombre]));

  return (
  <div className="overflow-x-auto">
    <table className="table table-sm table-zebra">
      <thead>
        <tr className="text-xs uppercase tracking-wider text-base-content/70">
          <th scope="col">Cédula</th>
          <th scope="col">Apellidos y nombres</th>
          <th scope="col">Área</th>
          <th scope="col">Zonal</th>
          <th scope="col">Contrato</th>
          <th scope="col">Teléfono</th>
          <th scope="col">Correo</th>
          <th scope="col">Estado</th>
          <th scope="col">Acciones</th>
        </tr>
      </thead>
      <tbody>
        {personal.length === 0 ? (
          <tr>
            <td
              colSpan={9}
              className="px-3 py-6 text-center text-sm text-base-content/70"
            >
              {mensajeVacio}
            </td>
          </tr>
        ) : (
          personal.map((funcionario) => {
            const suyas = ausencias[funcionario.id];
            const ausente = suyas ? ausenciaVigente(suyas, hoy) : null;

            return (
              <tr
                key={funcionario.id}
                className={[
                  funcionario.activo ? "" : "opacity-60",
                  funcionario.id === seleccionadoId
                    ? "bg-primary/5"
                    : "hover:bg-primary/5",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <td className="px-3 py-1 align-top font-mono text-xs">
                  {funcionario.cedula}
                </td>
                <td className="px-3 py-1 align-top font-medium">
                  {nombreCompleto(funcionario)}
                  {funcionario.cargo && (
                    <span className="block text-xs font-normal text-base-content/70">
                      {funcionario.cargo}
                    </span>
                  )}
                </td>
                <td className="px-3 py-1 align-top">
                  {NOMBRE_AREA[funcionario.area]}
                </td>
                {/*
                  LA ZONA QUE GESTIONA LA PERSONA. Solo el personal DMIP la lleva; para el resto,
                  la raya dice «no hay», igual que en teléfono y correo (regla 6). Si la zonal
                  quedó fuera del catálogo vigente, también se ve la raya en vez de un id crudo.
                */}
                <td className="px-3 py-1 align-top">
                  {funcionario.zonalId != null
                    ? (nombreZonal.get(funcionario.zonalId) ?? "—")
                    : "—"}
                </td>
                <td className="px-3 py-1 align-top">
                  {NOMBRE_CONTRATO[funcionario.tipoContrato]}
                </td>
                <td className="px-3 py-1 align-top">
                  {funcionario.telefono ?? "—"}
                </td>
                {/*
                  LA RAYA DICE «NO HAY», IGUAL QUE EN EL TELÉFONO. Una celda vacía se
                  confunde con una columna que no cargó; el guion afirma que se miró y no
                  hay dato, que es información distinta (regla 6).
                */}
                <td className="px-3 py-1 align-top">
                  {funcionario.correo ?? "—"}
                </td>

                <td className="px-3 py-1 align-top">
                  {!funcionario.activo ? (
                    <span className="badge badge-ghost badge-sm">Inactivo</span>
                  ) : ausente ? (
                    <span
                      className="badge badge-warning badge-sm"
                      title={ausente.motivo ?? undefined}
                    >
                      {textoDeAusencia(ausente)}
                    </span>
                  ) : suyas ? (
                    <span className="badge badge-success badge-sm">Activo</span>
                  ) : (
                    /* Sin consultar todavía: se dice, en lugar de afirmar «Activo». */
                    <span className="badge badge-ghost badge-sm">
                      Consultando…
                    </span>
                  )}
                </td>

                <td className="px-3 py-1 align-top">
                  {/*
                    LOS TRES ICONOS ACOMPAÑAN, NINGUNO SUSTITUYE (regla 13). El rótulo se
                    queda: es lo que sostiene el significado, y en «Dar de baja» además
                    corrige lo que el tacho sugiere — la ficha **no se borra**, se retira
                    del maestro y su histórico sobrevive.

                    Sin `aria-label` y sin color propio: FontAwesome ya pone `aria-hidden`,
                    y el rojo lo pone `text-error` del botón, que el icono hereda por
                    `currentColor`.
                  */}
                  <div className="flex flex-wrap gap-1">
                    {puedeAdministrar && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => onEditar(funcionario)}
                      >
                        <Iconos nombre="editar" />
                        Editar
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => onSeleccionar(funcionario)}
                    >
                      <Iconos nombre="ausencias" />
                      Ausencias
                    </button>
                    {puedeAdministrar &&
                      (funcionario.activo ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-error"
                          onClick={() => onDarDeBaja(funcionario)}
                        >
                          <Iconos nombre="eliminar" />
                          Dar de baja
                        </button>
                      ) : (
                        /*
                          REINGRESO. La misma columna que da de baja es la que readmite:
                          la ficha desactivada vuelve al maestro con su historial intacto.
                          El icono es un giro de vuelta y el color pasa a `success` —lo que
                          estaba fuera se readmite—. Antes aquí el botón se deshabilitaba y
                          la ficha inactiva quedaba atascada.
                        */
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-success"
                          onClick={() => onReactivar?.(funcionario)}
                          disabled={!onReactivar}
                        >
                          <Iconos nombre="activar" />
                          Reactivar
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  </div>
  );
};

export default TablaPersonal;

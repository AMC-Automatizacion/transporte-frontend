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
 */

import type { FC } from "react";

import BannerFormulario from "./BannerFormulario.tsx";
import CeldaAlerta from "../cuadro/CeldaAlerta.tsx";
import FilaSinInformacion from "./FilaSinInformacion.tsx";
import type { FilaMatriz, SeccionMatriz } from "../../interfaces/Documento.ts";
import { colorEstado } from "../../config/env.ts";
import { nombreEstadoTransporte } from "../../utils/listadoOperativos.util.ts";
import { comoHorario } from "../../utils/horario.util.ts";

/** Las once columnas de FASE5 §4.3, en su orden. */
const COLUMNAS = [
  "Identificador",
  "Horario",
  "Personal",
  "Teléfono",
  "Zonal",
  "Punto",
  "Tipo",
  "Instituciones",
  "Conductor",
  "Placa",
  "Estado",
  "Observaciones",
];

type TablaMatrizProps = {
  secciones: SeccionMatriz[];
  mensajeVacio: string;
};

const TablaMatriz: FC<TablaMatrizProps> = ({ secciones, mensajeVacio }) => (
  /*
   * El desplazamiento vive **dentro** del contenedor, no en la página. Es el caso 8 del
   * plan: a 375 px las once columnas no caben de ninguna manera, y lo que no puede pasar
   * es que la página entera se desplace en horizontal y arrastre la navegación con ella.
   */
  <div className="overflow-x-auto">
    <table className="table table-sm">
      <thead>
        <tr className="text-xs uppercase tracking-wider text-base-content/70">
          {COLUMNAS.map((titulo) => (
            <th
              key={titulo}
              scope="col"
            >
              {titulo}
            </th>
          ))}
        </tr>
      </thead>

      <tbody>
        {secciones.length === 0 ? (
          <tr>
            <td
              colSpan={COLUMNAS.length}
              className="px-3 py-6 text-center text-sm text-base-content/70"
            >
              {mensajeVacio}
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
    </table>
  </div>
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

    {seccion.filas.map((fila) => (
      <Fila
        key={fila.id}
        fila={fila}
      />
    ))}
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
const Fila: FC<{ fila: FilaMatriz }> = ({ fila }) => {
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

  const abarca = personas.length > 1 ? personas.length : undefined;

  /*
    HORARIO POR PERSONA CUANDO LOS TURNOS DIFIEREN. 2026-09-08. Si el operativo reúne
    personas con ventanas distintas —una de 07H00 a 16H00 y otra de 09H00 a 18H00—, el
    horario baja a la fila de cada quien en vez de una sola celda del operativo. En el caso
    normal —todas heredan el horario del operativo— el marcado queda idéntico al de antes.
  */
  const horarioPorPersona =
    fila.personal.length > 1 &&
    fila.personal.some(
      (p) =>
        p.horaInicio !== fila.personal[0].horaInicio ||
        p.horaFin !== fila.personal[0].horaFin,
    );

  return (
    <>
      {personas.map((persona, indice) => (
        <tr
          key={persona.funcionarioId || "sin-personal"}
          className="hover:bg-info/10"
        >
          {indice === 0 && (
            <td
              className="px-3 py-1 align-top font-mono text-xs font-semibold"
              rowSpan={abarca}
            >
              {fila.identificador}
            </td>
          )}
          {horarioPorPersona ? (
            <td className="px-3 py-1 align-top">
              {comoHorario(persona.horaInicio, persona.horaFin)}
              {indice === 0 && fila.esNocturno && (
                <span className="badge badge-ghost badge-xs ml-2">Nocturno</span>
              )}
            </td>
          ) : (
            indice === 0 && (
              <td
                className="px-3 py-1 align-top"
                rowSpan={abarca}
              >
                {fila.horario}
                {fila.esNocturno && (
                  <span className="badge badge-ghost badge-xs ml-2">
                    Nocturno
                  </span>
                )}
              </td>
            )
          )}

          {/*
            LA CELDA DE PERSONAL NO LLEVA `rowSpan`: es la que se parte.
            Conserva su `CeldaAlerta` porque ALV-01 se emite cuando NO hay nadie, y
            entonces hay un solo renglón. El responsable se sigue distinguiendo.
          */}
          <CeldaAlerta
            alertas={fila.alertas}
            campo="personal"
          >
            {persona.nombre
              ? persona.esResponsable
                ? `${persona.nombre} (R)`
                : persona.nombre
              : null}
          </CeldaAlerta>

          {/* RN-34. Sale del maestro; que falte es un caso real y se dice con palabras. */}
          <td className="px-3 py-1 align-top whitespace-nowrap font-mono text-xs">
            {persona.nombre
              ? (persona.telefono ?? "Sin teléfono")
              : ""}
          </td>

          {indice === 0 && (
            <RestoDeLaFila
              fila={fila}
              abarca={abarca}
            />
          )}
        </tr>
      ))}
    </>
  );
};

/** Lo que es del operativo y no de la persona: una celda que abarca los renglones. */
const RestoDeLaFila: FC<{ fila: FilaMatriz; abarca?: number }> = ({
  fila,
  abarca,
}) => (
  <>
    <td
      className="px-3 py-1 align-top"
      rowSpan={abarca}
    >
      {fila.zonales.join(", ")}
    </td>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="puntoEncuentro"
      rowSpan={abarca}
    >
      {fila.puntoEncuentro || null}
    </CeldaAlerta>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="tipoControl"
      rowSpan={abarca}
    >
      {fila.tipoControl || null}
    </CeldaAlerta>

    <td
      className="px-3 py-1 align-top"
      rowSpan={abarca}
    >
      {fila.instituciones.join(", ")}
    </td>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="conductor"
      rowSpan={abarca}
    >
      {fila.conductor}
    </CeldaAlerta>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="placa"
      rowSpan={abarca}
    >
      {fila.placa}
    </CeldaAlerta>

    <td
      className="px-3 py-1 align-top"
      rowSpan={abarca}
    >
      <span
        className={`badge badge-sm ${colorEstado(
          nombreEstadoTransporte[fila.estadoTransporte],
        )}`}
      >
        {nombreEstadoTransporte[fila.estadoTransporte]}
      </span>
    </td>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="observaciones"
      rowSpan={abarca}
    >
      {/* Notas independientes (bitácora, 2026-09-09): cada una en su renglón, separadas. */}
      {fila.observaciones.length > 0
        ? fila.observaciones.map((texto, indice) => (
            <div
              key={indice}
              className={
                indice > 0 ? "mt-1 border-t border-base-300 pt-1" : undefined
              }
            >
              {texto}
            </div>
          ))
        : null}
    </CeldaAlerta>
  </>
);

export default TablaMatriz;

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
 */

import type { FC } from "react";

import BannerJornada from "./BannerJornada.tsx";
import CeldaAlerta from "../cuadro/CeldaAlerta.tsx";
import FilaSinCarga from "./FilaSinCarga.tsx";
import type { FilaJornada, SeccionJornada } from "../../interfaces/Jornada.ts";
import { colorEstado } from "../../config/env.ts";
import { nombreEstadoTransporte } from "../../utils/listadoOperativos.util.ts";

/** Las once columnas del cuadro, más la de acciones. */
const COLUMNAS = [
  "Identificador",
  "Horario",
  "Personal",
  "Zonal",
  "Punto",
  "Tipo",
  "Instituciones",
  "Conductor",
  "Placa",
  "Estado",
  "Observaciones",
  "Acciones",
];

type TablaJornadaProps = {
  secciones: SeccionJornada[];
  mensajeVacio: string;
  /** Abre el panel de personal de una fila. Solo se ofrece donde el acceso lo permite. */
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  /** RN-58. Con el cuadro cerrado no se asigna personal, y el botón lo dice. */
  bloqueado: boolean;
  motivoBloqueo: string | null;
};

const TablaJornada: FC<TablaJornadaProps> = ({
  secciones,
  mensajeVacio,
  onEditarPersonal,
  bloqueado,
  motivoBloqueo,
}) => (
  /*
   * El desplazamiento vive **dentro** del contenedor, no en la página: a 375 px las doce
   * columnas no caben de ninguna manera, y lo que no puede pasar es que la página entera
   * se desplace en horizontal y arrastre la navegación con ella.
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
              onEditarPersonal={onEditarPersonal}
              bloqueado={bloqueado}
              motivoBloqueo={motivoBloqueo}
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
 * Fragmento y no un `<tbody>` por sección, para no romper el cálculo común de anchos:
 * varios `<tbody>` siguen alineados, pero el navegador los trata como grupos
 * independientes para el desplazamiento con teclado, y la jornada se lee de corrido.
 */
const Seccion: FC<{
  seccion: SeccionJornada;
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  bloqueado: boolean;
  motivoBloqueo: string | null;
}> = ({ seccion, onEditarPersonal, bloqueado, motivoBloqueo }) => (
  <>
    <BannerJornada
      seccion={seccion}
      columnas={COLUMNAS.length}
    />

    {seccion.evidencia && (
      <FilaSinCarga
        evidencia={seccion.evidencia}
        columnas={COLUMNAS.length}
      />
    )}

    {seccion.filas.map((fila) => (
      <Fila
        key={fila.id}
        fila={fila}
        seccion={seccion}
        onEditarPersonal={onEditarPersonal}
        bloqueado={bloqueado}
        motivoBloqueo={motivoBloqueo}
      />
    ))}
  </>
);

const Fila: FC<{
  fila: FilaJornada;
  seccion: SeccionJornada;
  onEditarPersonal: (fila: FilaJornada, seccion: SeccionJornada) => void;
  bloqueado: boolean;
  motivoBloqueo: string | null;
}> = ({ fila, seccion, onEditarPersonal, bloqueado, motivoBloqueo }) => (
  <tr className="hover:bg-info/10">
    <td className="px-3 py-1 align-top font-mono text-xs font-semibold">
      {fila.identificador}
    </td>
    <td className="px-3 py-1 align-top">
      {fila.horario}
      {fila.esNocturno && (
        <span className="badge badge-ghost badge-xs ml-2">Nocturno</span>
      )}
    </td>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="personal"
    >
      {fila.personal.length > 0
        ? fila.personal
            .map((persona) =>
              // El responsable de la patrulla se distingue del resto del personal.
              persona.esResponsable ? `${persona.nombre} (R)` : persona.nombre,
            )
            .join(", ")
        : null}
    </CeldaAlerta>

    <td className="px-3 py-1 align-top">{fila.zonales.join(", ")}</td>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="puntoEncuentro"
    >
      {fila.puntoEncuentro || null}
    </CeldaAlerta>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="tipoControl"
    >
      {fila.tipoControl || null}
    </CeldaAlerta>

    <td className="px-3 py-1 align-top">{fila.instituciones.join(", ")}</td>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="conductor"
    >
      {fila.conductor}
    </CeldaAlerta>

    <CeldaAlerta
      alertas={fila.alertas}
      campo="placa"
    >
      {fila.placa}
    </CeldaAlerta>

    <td className="px-3 py-1 align-top">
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
    >
      {fila.observaciones}
    </CeldaAlerta>

    {/*
      LA CELDA EXISTE SIEMPRE, EL BOTÓN NO.
      Es una sola tabla continua: quitar la celda en las secciones de lectura
      descuadraría las columnas de todas las demás. En lectura queda vacía, y quien
      quiera saber por qué lo lee en el banner de la sección —«solo lectura»—, que es
      donde se dice una vez en lugar de repetirse en cada fila.
    */}
    <td className="px-3 py-1 align-top">
      {seccion.acceso !== "LECTURA" && (
        <button
          type="button"
          className="btn btn-ghost btn-xs"
          onClick={() => onEditarPersonal(fila, seccion)}
          disabled={bloqueado}
          title={bloqueado ? (motivoBloqueo ?? undefined) : undefined}
        >
          Personal
        </button>
      )}
    </td>
  </tr>
);

export default TablaJornada;

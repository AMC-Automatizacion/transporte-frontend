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
import { NOMBRE_AREA } from "../../utils/personal.util.ts";
import { colorEstado } from "../../config/env.ts";
import { nombreEstadoTransporte } from "../../utils/listadoOperativos.util.ts";
import { comoHorario } from "../../utils/horario.util.ts";

/** Las doce columnas del cuadro, más la de acciones. */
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
}> = ({ fila, seccion, onEditarPersonal, bloqueado, motivoBloqueo }) => {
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

  // HORARIO POR PERSONA cuando los turnos difieren (2026-09-08); si todas heredan el del
  // operativo, el marcado queda idéntico al de antes.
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
            {persona.nombre ? (
              persona.esResponsable ? (
                `${persona.nombre} (R)`
              ) : (
                persona.nombre
              )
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
              <span className="text-xs text-base-content/70">
                No se publica
              </span>
            ) : null}
          </CeldaAlerta>

          {/* RN-34. Sale del maestro; que falte es un caso real y se dice con palabras. */}
          <td className="px-3 py-1 align-top whitespace-nowrap font-mono text-xs">
            {persona.nombre ? (persona.telefono ?? "Sin teléfono") : ""}
          </td>

          {indice === 0 && (
            <RestoDeLaFila
              fila={fila}
              seccion={seccion}
              onEditarPersonal={onEditarPersonal}
              bloqueado={bloqueado}
              motivoBloqueo={motivoBloqueo}
              abarca={abarca}
            />
          )}
        </tr>
      ))}
    </>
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
}> = ({
  fila,
  seccion,
  onEditarPersonal,
  bloqueado,
  motivoBloqueo,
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
      {fila.observaciones}
    </CeldaAlerta>

    {/*
      LA CELDA EXISTE SIEMPRE, EL BOTÓN NO.
      Es una sola tabla continua: quitar la celda en las secciones de lectura
      descuadraría las columnas de todas las demás. En lectura queda vacía, y quien
      quiera saber por qué lo lee en el banner de la sección —«solo lectura»—, que es
      donde se dice una vez en lugar de repetirse en cada fila.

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
    <td
      className="px-3 py-1 align-top"
      rowSpan={abarca}
    >
      {seccion.puedeEditarPersonal && (
        <>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => onEditarPersonal(fila, seccion)}
            disabled={bloqueado}
            title={bloqueado ? (motivoBloqueo ?? undefined) : undefined}
          >
            Agregar personal
          </button>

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
          {fila.areasPendientesDelRol.length > 0 && (
            <span className="mt-1 block text-xs text-base-content/70">
              Falta{" "}
              {fila.areasPendientesDelRol
                .map((area) => NOMBRE_AREA[area])
                .join(", ")}
            </span>
          )}
        </>
      )}
    </td>
  </>
);

export default TablaJornada;

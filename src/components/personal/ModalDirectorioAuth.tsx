/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: ModalDirectorioAuth.tsx
 * Responsabilidad: Elegir del directorio de Auth a quién se le va a crear la ficha.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-24
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES EL PRIMER PASO DEL ALTA, NO UNA CONSULTA.
 *
 * Hasta el 2026-08-24 el directorio era una pestaña al lado del maestro y «Nuevo
 * funcionario» abría una ficha en blanco. Ahora el alta empieza aquí: se elige a la
 * persona y el formulario llega con lo que Auth ya sabe de ella.
 *
 * Auth central es la base de usuarios de la institución —`GET /users` devuelve la AMC
 * entera, y este módulo solo descarta a los inactivos—, así que teclear una ficha desde
 * cero es, casi siempre, copiar a mano algo que ya está escrito en otro sitio. Es PV-02.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LA SALIDA MANUAL NO ES UN ADORNO Y NO SE QUITA. `CLAUDE.md` §7 lo exige: «el maestro
 * sigue administrándose igual. No acople una a la otra». Con Auth caído, o con alguien a
 * quien Auth no conoce —o conoce **sin cédula**, que es un caso real de la propia tabla—,
 * **«Crear Funcionario Operativo»** abre la ficha en blanco y `POST /administracion/personal`
 * no toca Auth por ningún lado. Está comprobado en el servidor: `funcionarios.service.ts`
 * no tiene ni una referencia a Auth.
 *
 * SE LLAMABA «REGISTRAR A MANO» HASTA EL 2026-08-31. El rótulo lo cambió el negocio; lo
 * que hace el botón, y la garantía que sostiene, no se movieron ni un milímetro.
 *
 * Por eso el pie con esa salida se pinta **siempre**, también —y sobre todo— cuando el
 * directorio no está disponible.
 *
 * SE FILTRA EN MEMORIA. El servidor entrega la lista entera de una vez y no admite buscar:
 * el mismo criterio que en el maestro, y el mismo que usa el módulo de Instrucción.
 */

import { useState, type FC } from "react";

import MarcoModal from "../common/MarcoModal.tsx";
import Paginacion from "../common/Paginacion.tsx";
import {
  NOMBRE_TIPO_INSPECTOR,
  type FilaDirectorio,
} from "../../interfaces/DirectorioAuth.ts";
import { normalizar } from "../../utils/texto.util.ts";

/** Busca en lo que se ve de la fila: cédula, nombre, usuario, correo y dependencia. */
const coincide = (fila: FilaDirectorio, busqueda: string): boolean => {
  const aguja = normalizar(busqueda);
  if (!aguja) return true;

  return [fila.cedula, fila.nombre, fila.usuario, fila.correo, fila.dependencia]
    .filter((campo): campo is string => Boolean(campo))
    .some((campo) => normalizar(campo).includes(aguja));
};

import type { PropositoDirectorio } from "./propositoDirectorio.ts";

type ModalDirectorioAuthProps = {
  abierto: boolean;
  /** Qué se viene a crear. Cambia el vocabulario, no el comportamiento. */
  proposito: PropositoDirectorio;
  personas: FilaDirectorio[];
  /** `false` cuando Auth no se pudo consultar. No es un error: es el estado. */
  disponible: boolean;
  /** Lo que dijo el servidor. Se muestra tal cual (regla 7). */
  motivo: string | null;
  cargando: boolean;
  procesando: boolean;
  onElegir: (fila: FilaDirectorio) => void;
  /** La salida que no pasa por Auth. Abre la ficha en blanco. */
  onRegistrarAMano: () => void;
  onActualizar: () => void;
  onCerrar: () => void;
};

const ModalDirectorioAuth: FC<ModalDirectorioAuthProps> = ({
  abierto,
  proposito,
  personas,
  disponible,
  motivo,
  cargando,
  procesando,
  onElegir,
  onRegistrarAMano,
  onActualizar,
  onCerrar,
}) => {
  const [busqueda, setBusqueda] = useState("");
  /**
   * NACE ACTIVADA, y no es lo que hacía la pestaña.
   *
   * Allí era una consulta y tenía sentido ver a todos. Aquí se ha pulsado «Nuevo
   * funcionario»: lo que se busca es precisamente a quien todavía no tiene ficha.
   */
  const [soloSinLoSuyo, setSoloSinLoSuyo] = useState(true);
  const [pagina, setPagina] = useState(0);
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * CUATRO FILAS, desde el 2026-08-31. Antes eran diez.
   *
   * Cada persona ocupa una tarjeta de tres o cuatro renglones —nombre, cédula y usuario,
   * dependencia, y los distintivos de rol— no un renglón de tabla. Con diez, la ventana
   * crecía hasta obligar a desplazarse dentro del modal para llegar al pie, que es donde
   * están «Cancelar» y la salida manual.
   *
   * EL 4 VA TAMBIÉN EN LAS OPCIONES DEL SELECTOR, y eso no es opcional: `Paginacion`
   * declara `opciones = [10, 25, 50]` por defecto, así que con el tamaño en 4 y las
   * opciones sin tocar el `<select>` tendría un valor que ninguna de sus opciones
   * contiene y el navegador lo pintaría **en blanco**.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const [tamanio, setTamanio] = useState(4);

  if (!abierto) return null;

  const filtradas = personas.filter(
    (fila) =>
      (!soloSinLoSuyo || proposito.loSuyo(fila) === null) &&
      coincide(fila, busqueda),
  );

  const sinLoSuyo = personas.filter(
    (fila) => proposito.loSuyo(fila) === null,
  ).length;

  const desde = pagina * tamanio;
  const visibles = filtradas.slice(desde, desde + tamanio);

  return (
    <MarcoModal
      abierto={abierto}
      etiqueta={`${proposito.antetitulo}: elegir del directorio de Auth central`}
      ancho="2xl"
      onCerrar={procesando ? undefined : onCerrar}
      antetitulo={proposito.antetitulo}
      titulo="Elegir del directorio de Auth central"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <p className="max-w-md text-xs text-base-content/70">
          Los datos que Auth conoce llegan al formulario; el área, el tipo de
          contrato y el teléfono se completan allí.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {/*
            EL RECUENTO SIGUE AL FILTRO, desde el 2026-08-31. Antes decía siempre cuántas
            personas del directorio no tienen ficha, un número fijo que no cambiaba al
            buscar: con cuatro filas por página y la lista recortada, quien buscaba no
            tenía forma de saber cuántas había encontrado.
          */}
          {!cargando && disponible && (
            <span className="badge badge-ghost badge-sm">
              {filtradas.length}
              {filtradas.length === 1 ? " coincidencia" : " coincidencias"}
            </span>
          )}
          {!cargando && disponible && sinLoSuyo > 0 && (
            <span className="badge badge-warning badge-sm">
              {sinLoSuyo} {proposito.contador}
            </span>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onActualizar}
            disabled={cargando || procesando}
          >
            {cargando ? "Consultando…" : "Actualizar"}
          </button>
        </div>
      </div>

      {/* El motivo lo redacta el servidor. La ventana no lo reescribe (regla 7). */}
      {!disponible && motivo && (
        <div
          className="alert alert-warning mb-4"
          role="alert"
        >
          <span className="text-sm">{motivo}</span>
        </div>
      )}

      {disponible && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input
            type="search"
            className="input input-bordered input-sm w-full sm:max-w-xs"
            placeholder="Buscar por cédula, nombre, correo o dependencia…"
            aria-label="Buscar en el directorio de Auth"
            value={busqueda}
            onChange={(evento) => {
              setBusqueda(evento.target.value);
              setPagina(0);
            }}
          />
          <label className="label cursor-pointer gap-2 text-sm">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              checked={soloSinLoSuyo}
              onChange={(evento) => {
                setSoloSinLoSuyo(evento.target.checked);
                setPagina(0);
              }}
            />
            <span className="label-text">{proposito.filtro}</span>
          </label>
        </div>
      )}

      {filtradas.length === 0 ? (
        /*
          ═══════════════════════════════════════════════════════════════════════
          CUATRO ESTADOS VACÍOS DISTINTOS, Y CADA UNO DICE QUÉ HACER. 2026-08-31.

          Antes eran dos frases genéricas —«Ninguna persona coincide con el filtro»— y
          quien buscaba a alguien que no está en Auth se quedaba sin saber que podía
          crearlo igualmente: el camino existía, en el pie, y nada lo señalaba.

          Se distingue además **buscar sin encontrar** de **filtrar sin encontrar**: en
          el segundo la persona probablemente SÍ está, solo que ya tiene ficha, y decir
          «no existe» sería falso. Se mira `busqueda` antes que `soloSinFicha` porque es
          la acción deliberada del usuario; el filtro viene puesto de fábrica.
          ═══════════════════════════════════════════════════════════════════════
        */
        <div className="py-6 text-center text-sm text-base-content/70">
          {cargando ? (
            "Consultando el directorio de Auth central…"
          ) : !disponible ? (
            `El directorio no está disponible. Puede crearlo igualmente con «${proposito.salidaManual}», abajo.`
          ) : busqueda.trim() ? (
            <>
              <p className="font-semibold text-base-content">
                Funcionario no existe.
              </p>
              <p className="mt-1">
                Nadie coincide con «{busqueda.trim()}» en el directorio de Auth
                central. Pulse <strong>{proposito.salidaManual}</strong>, aquí abajo,
                para crearlo a mano.
              </p>
              {soloSinLoSuyo && (
                // Puede que sí esté y ya tenga ficha: el filtro nace activado.
                <p className="mt-1 text-xs">
                  También puede quitar el filtro «{proposito.filtro}» por si ya
                  estuviera registrado.
                </p>
              )}
            </>
          ) : soloSinLoSuyo ? (
            `Todas las personas del directorio ya tienen ${proposito.nombre}. Quite el filtro para verlas.`
          ) : (
            "Auth central no devolvió personas activas."
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {visibles.map((fila) => (
            <li
              key={fila.authId}
              className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-base-300 p-2 hover:bg-primary/5"
            >
              {/*
                `flex-1` para que esta columna absorba el espacio libre, desde el
                2026-08-31. Sin ella cada tarjeta se ajustaba a su contenido y la columna
                de la derecha quedaba a una distancia distinta en cada fila: los botones
                «Crear ficha» no formaban columna. Con esto quedan todos al mismo borde.
              */}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-semibold">{fila.nombre}</span>

                <span className="text-xs text-base-content/70">
                  {fila.cedula ? (
                    <span className="font-mono">{fila.cedula}</span>
                  ) : (
                    <span className="badge badge-warning badge-sm">
                      Sin cédula en Auth
                    </span>
                  )}
                  {" · "}
                  {fila.usuario}
                  {fila.correo ? ` · ${fila.correo}` : ""}
                </span>

                <span className="text-xs text-base-content/70">
                  {fila.dependencia ?? "Sin dependencia"}
                </span>

                {/*
                  Los roles llegan de Auth como `(Subsistema) Rol` y NO se filtran por
                  subsistema: aquí se ven también los de Instrucción o Resolución. Es
                  correcto —el directorio es la institución entera— y ayuda a reconocer
                  a la persona.
                */}
                {(fila.roles.length > 0 || fila.inspector) && (
                  <div className="flex flex-wrap gap-1">
                    {fila.roles.map((rol) => (
                      <span
                        key={rol}
                        /* `min-w-0` + `truncate`: un rol largo de Auth se recorta en la
                           columna del modal en vez de desbordarla; valor íntegro en `title`. */
                        className="badge badge-outline badge-xs min-w-0 max-w-full"
                        title={rol}
                      >
                        <span className="min-w-0 truncate">{rol}</span>
                      </span>
                    ))}
                    {/* La sigla NO va sola: `IT` no significa nada para quien no conoce
                        la nomenclatura de Auth. Regla 6. */}
                    {fila.inspector && (
                      <span
                        /* Lleva el nombre de zonal (dato de longitud libre) tras el tipo;
                           `min-w-0` + `truncate` para que se recorte en vez de desbordar. */
                        className="badge badge-info badge-xs min-w-0 max-w-full"
                        title={`${
                          NOMBRE_TIPO_INSPECTOR[fila.inspector.tipo] ??
                          fila.inspector.tipo
                        }${fila.inspector.zonal ? ` · ${fila.inspector.zonal}` : ""}`}
                      >
                        <span className="min-w-0 truncate">
                          {NOMBRE_TIPO_INSPECTOR[fila.inspector.tipo] ??
                            fila.inspector.tipo}
                          {fila.inspector.zonal ? ` · ${fila.inspector.zonal}` : ""}
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                {proposito.loSuyo(fila) ? (
                  <>
                    <span
                      className={`badge badge-sm ${
                        proposito.loSuyo(fila)?.activo
                          ? "badge-success"
                          : "badge-ghost"
                      }`}
                    >
                      {proposito.loSuyo(fila)?.activo
                        ? proposito.yaTiene
                        : proposito.dadoDeBaja}
                    </span>
                    <span className="text-xs text-base-content/70">
                      {proposito.detalle(fila)}
                    </span>
                  </>
                ) : (
                  /*
                    ═══════════════════════════════════════════════════════════════
                    SIN DISTINTIVO, desde el 2026-08-31. Aquí iba «Sin ficha: no puede
                    ser convocado», y lo retiró el negocio.

                    En esta ventana decía lo mismo en todas las filas: nace filtrando
                    «Solo quienes no tienen ficha», así que el distintivo se repetía en
                    cada tarjeta sin distinguir ninguna de otra. Lo que separa una fila
                    con ficha de una sin ella sigue estando —la de arriba lleva «Con
                    ficha» y el nombre; ésta, el botón de crearla—.

                    QUEDA UNA CONSECUENCIA SIN DECIR, y conviene saberlo: la frase «no
                    puede ser convocado» era lo único que explicaba QUÉ PASA si nadie
                    crea la ficha —que esa persona no aparece en el selector de P-01 el
                    día que la busquen—. `CLAUDE.md` §7 punto 3 todavía lo exige, y el
                    manual del administrador lo documenta. Está reportado.
                    ═══════════════════════════════════════════════════════════════
                  */
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-xs"
                      onClick={() => onElegir(fila)}
                      disabled={procesando || proposito.impedimento(fila) !== null}
                      title={proposito.impedimento(fila) ?? undefined}
                    >
                      {proposito.crear}
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {filtradas.length > tamanio && (
        <div className="mt-3">
          <Paginacion
            page={pagina}
            pageSize={tamanio}
            total={filtradas.length}
            onPage={setPagina}
            onPageSize={setTamanio}
            // Ver la nota de `tamanio`: sin el 4 aquí, el selector queda en blanco.
            opciones={[4, 10, 25]}
            etiqueta="personas"
          />
        </div>
      )}

      {/* SIEMPRE VISIBLE, también con el directorio caído. Ver la cabecera. */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-3">
        <p className="text-xs text-base-content/70">
          ¿La persona no está en Auth central, o no tiene cédula registrada
          allí?
        </p>
        <div className="flex gap-2">
          {/*
            `btn-ghost`: cancelar es redundante con el aspa de la cabecera y con Escape, así
            que cede prominencia a la salida manual, que es la acción con contenido del pie.
          */}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCerrar}
            disabled={procesando}
          >
            Cancelar
          </button>
          {/*
            AFFORDANCE DE BOTÓN, Y JERARQUÍA POR IMPORTANCIA. 2026-09-15.

            Con resultados en pantalla la acción principal es «Crear ficha» de cada fila; esta
            salida manual es la secundaria y va `btn-outline` —bordeada, se lee como botón—, no
            `btn-ghost`, que sobre el pie blanco parecía texto. Cuando la búsqueda no encuentra
            a nadie —o el directorio está caído— deja de ser alternativa y es lo único que se
            puede hacer: toma `btn-primary`. Las tres clases están en el inventario de FASE5
            §2.2; no se introduce ninguna nueva (regla 1).
          */}
          <button
            type="button"
            className={
              filtradas.length === 0
                ? "btn btn-primary btn-sm"
                : "btn btn-outline btn-sm"
            }
            onClick={onRegistrarAMano}
            disabled={procesando}
          >
            {proposito.salidaManual}
          </button>
        </div>
      </div>
    </MarcoModal>
  );
};

export default ModalDirectorioAuth;

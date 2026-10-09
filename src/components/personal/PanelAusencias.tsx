/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: PanelAusencias.tsx
 * Responsabilidad: Registrar y quitar los periodos de ausencia de una persona.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REDISEÑO DEL 2026-10-08 · MODAL CENTRADO DE CABECERA BLANCA.
 *
 *   · Cabecera: icono, «Ausencias», «NOMBRE · cédula» y ✕ (como «Editar ventana de carga»).
 *   · «Registrar ausencia» en una caja gris: Situación, Desde y Hasta en tres columnas y el Motivo
 *     a todo el ancho. Debajo, un MENSAJE EN VIVO: «N días · del dd/mm/aaaa al dd/mm/aaaa», o el
 *     error de rango, o el de solape con una ausencia ya registrada, o —tras intentar sin fechas—
 *     «Indique desde y hasta». Lo calcula `diagnosticarRango` (espejo; el servidor vuelve a
 *     comprobar y responde 409 `AUSENCIA_SOLAPADA`).
 *   · Con un rango válido se consultan los operativos que la persona YA TIENE en esas fechas y se
 *     avisa en ámbar. La ausencia NO los retira y no se notifica a nadie: el texto lo dice.
 *   · «Registrar ausencia» se ve apagado hasta que el rango es válido, pero recibe el clic
 *     (`aria-disabled`): así puede decir qué falta.
 *   · «Registradas (N)» con su estado —En curso / Próxima / Pasada— y «Quitar» con confirmación en
 *     la propia fila; las pasadas no se quitan (el servidor responde 409 `AUSENCIA_PASADA`).
 *
 * FECHAS COMO TEXTO `AAAA-MM-DD` (regla 12); en pantalla, dd/mm/aaaa.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useId, useMemo, useState, type FC } from "react";

import Iconos from "../common/Iconos.tsx";
import MarcoModal from "../common/MarcoModal.tsx";
import type {
  Disponibilidad,
  EstadoDisponibilidad,
  Funcionario,
  OperativoDeLaPersona,
} from "../../interfaces/Personal.ts";
import { PersonalService } from "../../services/personal.service.ts";
import {
  NOMBRE_ESTADO_DISPONIBILIDAD,
  SITUACIONES_DE_AUSENCIA,
  nombreCompleto,
} from "../../utils/personal.util.ts";
import {
  NOMBRE_MOMENTO,
  VARIANTE_MOMENTO,
  diagnosticarRango,
  estadoDeAusencia,
  fechaLarga,
} from "../../utils/ausencias.util.ts";

export type ValoresAusencia = {
  estado: EstadoDisponibilidad;
  desde: string;
  hasta: string;
  motivo: string;
};

type PanelAusenciasProps = {
  funcionario: Funcionario;
  ausencias: Disponibilidad[];
  cargando: boolean;
  guardando: boolean;
  hoy: string;
  /** Error del servidor, tal cual (regla 7). */
  aviso: string | null;
  /** Devuelve si se registró: solo entonces se limpia el formulario. */
  onRegistrar: (valores: ValoresAusencia) => Promise<boolean>;
  onRetirar: (periodoId: number) => void;
  onCerrar: () => void;
};

const VACIO: ValoresAusencia = {
  estado: "VACACIONES",
  desde: "",
  hasta: "",
  motivo: "",
};

/** El aviso de operativos ya asignados, con el texto acordado. */
const textoOperativos = (operativos: OperativoDeLaPersona[]): string =>
  operativos.length === 1
    ? `Tiene un operativo asignado el ${fechaLarga(operativos[0].fecha)} (${operativos[0].identificador}). La ausencia no lo retira: avise al responsable para reemplazarlo.`
    : `Tiene ${operativos.length} operativos asignados: ${operativos
        .map((op) => `el ${fechaLarga(op.fecha)} (${op.identificador})`)
        .join(", ")}. La ausencia no los retira: avise al responsable para reemplazarlos.`;

const PanelAusencias: FC<PanelAusenciasProps> = ({
  funcionario,
  ausencias,
  cargando,
  guardando,
  hoy,
  aviso,
  onRegistrar,
  onRetirar,
  onCerrar,
}) => {
  const idTitulo = useId();
  const [valores, setValores] = useState<ValoresAusencia>(VACIO);
  const [intento, setIntento] = useState(false);
  const [porQuitar, setPorQuitar] = useState<number | null>(null);
  const [operativos, setOperativos] = useState<OperativoDeLaPersona[]>([]);

  const diagnostico = useMemo(
    () => diagnosticarRango(valores, ausencias),
    [valores, ausencias],
  );
  const valido = diagnostico.tipo === "valido";

  // Operativos ya asignados en el rango: solo con un rango válido, y se descarta la respuesta
  // de un rango que ya cambió.
  useEffect(() => {
    if (!valido) return undefined;
    let vigente = true;
    PersonalService.operativosDe(funcionario.id, valores.desde, valores.hasta)
      .then((lista) => {
        if (vigente) setOperativos(lista);
      })
      .catch(() => {
        // No poder preguntarlo no impide registrar: el aviso es una ayuda.
        if (vigente) setOperativos([]);
      });
    return () => {
      vigente = false;
    };
  }, [valido, funcionario.id, valores.desde, valores.hasta]);

  const cambiar = (campo: keyof ValoresAusencia, valor: string) => {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
    if (campo === "desde" || campo === "hasta") setOperativos([]);
  };

  const registrar = async () => {
    setIntento(true);
    if (!valido || guardando) return;
    const ok = await onRegistrar(valores);
    if (ok) {
      setValores(VACIO);
      setIntento(false);
      setOperativos([]);
    }
  };

  /** El mensaje en vivo bajo el formulario. */
  const mensajeEnVivo = (() => {
    switch (diagnostico.tipo) {
      case "incompleto":
        return intento ? (
          <span className="text-error">Indique desde y hasta.</span>
        ) : (
          <span className="text-app-muted">Ambas fechas se incluyen.</span>
        );
      case "invertido":
        return (
          <span className="text-error">
            «Hasta» no puede ser anterior a «Desde».
          </span>
        );
      case "solapado":
        return (
          <span className="text-error">
            Se cruza con una ausencia ya registrada (del{" "}
            {fechaLarga(diagnostico.con.desde)} al{" "}
            {fechaLarga(diagnostico.con.hasta)}).
          </span>
        );
      case "valido":
        return (
          <span className="text-app-strong">
            {diagnostico.dias === 1 ? "1 día" : `${diagnostico.dias} días`} · del{" "}
            {fechaLarga(valores.desde)} al {fechaLarga(valores.hasta)}
          </span>
        );
    }
  })();

  const cabecera = (
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Iconos nombre="ausencias" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3
          id={idTitulo}
          className="text-lg font-semibold"
        >
          Ausencias
        </h3>
        <p className="truncate text-sm text-app-muted">
          {nombreCompleto(funcionario)} ·{" "}
          <span className="font-mono">{funcionario.cedula}</span>
        </p>
      </div>
      {!guardando && (
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          aria-label="Cerrar"
          title="Cerrar (Esc)"
          onClick={onCerrar}
        >
          ✕
        </button>
      )}
    </div>
  );

  const pie = (
    <div className="flex justify-end">
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={onCerrar}
        disabled={guardando}
      >
        Cerrar
      </button>
    </div>
  );

  return (
    <MarcoModal
      abierto
      etiqueta={`Ausencias de ${nombreCompleto(funcionario)}`}
      etiquetadoPor={idTitulo}
      ancho="2xl"
      cabecera={cabecera}
      pie={pie}
      /* Mientras se guarda, Escape y el aspa desaparecen: no se interrumpe la escritura. */
      onCerrar={guardando ? undefined : onCerrar}
    >
      <div className="flex flex-col gap-4">
        {aviso && (
          <div
            className="alert alert-error"
            role="alert"
          >
            <span>{aviso}</span>
          </div>
        )}

        <form
          className="flex flex-col gap-3 rounded-md border border-base-300 bg-base-200 p-4"
          noValidate
          onSubmit={(evento) => {
            evento.preventDefault();
            void registrar();
          }}
        >
          <h4 className="text-sm font-semibold text-app-strong">
            Registrar ausencia
          </h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="form-control w-full">
              <span className="label-text mb-1">
                Situación
                <span
                  className="text-error ml-1"
                  aria-hidden="true"
                >
                  *
                </span>
              </span>
              <select
                className="select select-bordered w-full"
                aria-required
                value={valores.estado}
                onChange={(evento) => cambiar("estado", evento.target.value)}
              >
                {SITUACIONES_DE_AUSENCIA.map((estado) => (
                  <option
                    key={estado}
                    value={estado}
                  >
                    {NOMBRE_ESTADO_DISPONIBILIDAD[estado]}
                  </option>
                ))}
              </select>
            </label>
            {(["desde", "hasta"] as const).map((campo) => (
              <label
                key={campo}
                className="form-control w-full"
              >
                <span className="label-text mb-1">
                  {campo === "desde" ? "Desde" : "Hasta"}
                  <span
                    className="text-error ml-1"
                    aria-hidden="true"
                  >
                    *
                  </span>
                </span>
                {/*
                  Fecha nativa con su texto `AAAA-MM-DD`. No usa `DateInput` de `FormikField`, que
                  convierte a `Date` y en Quito (UTC−5) movería el día (regla 12).
                */}
                <input
                  type="date"
                  className="input input-bordered w-full"
                  aria-required
                  aria-invalid={
                    diagnostico.tipo === "invertido" ||
                    diagnostico.tipo === "solapado" ||
                    (intento && diagnostico.tipo === "incompleto")
                      ? true
                      : undefined
                  }
                  value={valores[campo]}
                  onChange={(evento) => cambiar(campo, evento.target.value)}
                />
              </label>
            ))}
          </div>
          <label className="form-control w-full">
            <span className="label-text mb-1">Motivo (opcional)</span>
            <input
              type="text"
              className="input input-bordered w-full"
              maxLength={220}
              placeholder="Ej. Memorando GADDMQ-AMC-2026-0123"
              value={valores.motivo}
              onChange={(evento) => cambiar("motivo", evento.target.value)}
            />
          </label>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p
              className="text-sm"
              role="status"
              aria-live="polite"
            >
              {mensajeEnVivo}
            </p>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              aria-disabled={!valido || guardando ? true : undefined}
            >
              {guardando ? (
                <>
                  <span
                    className="loading loading-spinner loading-sm"
                    aria-hidden="true"
                  />
                  Registrando…
                </>
              ) : (
                "Registrar ausencia"
              )}
            </button>
          </div>

          {valido && operativos.length > 0 && (
            <div
              className="alert alert-warning"
              role="status"
            >
              <span className="text-sm">{textoOperativos(operativos)}</span>
            </div>
          )}
        </form>

        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-app-strong">
            Registradas ({ausencias.length})
          </h4>
          {cargando ? (
            <p className="py-4 text-center text-sm text-app-muted">
              Consultando sus ausencias…
            </p>
          ) : ausencias.length === 0 ? (
            <p className="rounded-md border border-dashed border-base-300 py-4 text-center text-sm text-app-muted">
              No tiene ausencias registradas.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-sm table-zebra">
                <thead>
                  <tr className="text-xs uppercase tracking-wider">
                    <th scope="col">Situación</th>
                    <th scope="col">Desde</th>
                    <th scope="col">Hasta</th>
                    <th scope="col">Motivo</th>
                    <th scope="col">Estado</th>
                    <th scope="col">
                      <span className="sr-only">Acción</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ausencias.map((periodo) => {
                    const momento =
                      periodo.momento ?? estadoDeAusencia(periodo, hoy);
                    const pasada = momento === "PASADA";
                    return (
                      <tr key={periodo.id}>
                        <td className="px-3 py-1 align-top">
                          {NOMBRE_ESTADO_DISPONIBILIDAD[periodo.estado] ??
                            periodo.estado}
                        </td>
                        <td className="px-3 py-1 align-top whitespace-nowrap">
                          {fechaLarga(periodo.desde)}
                        </td>
                        <td className="px-3 py-1 align-top whitespace-nowrap">
                          {fechaLarga(periodo.hasta)}
                        </td>
                        {/* El motivo puede describir una condición de salud: no sale de aquí. */}
                        <td className="px-3 py-1 align-top">
                          {periodo.motivo ?? "—"}
                        </td>
                        <td className="px-3 py-1 align-top">
                          <span
                            className={`badge badge-sm whitespace-nowrap ${VARIANTE_MOMENTO[momento]}`}
                          >
                            {NOMBRE_MOMENTO[momento]}
                          </span>
                        </td>
                        <td className="px-3 py-1 align-top">
                          {porQuitar === periodo.id ? (
                            <div
                              className="flex flex-wrap items-center gap-1"
                              role="group"
                              aria-label="Confirmar quitar la ausencia"
                            >
                              <span className="text-xs font-semibold">
                                ¿Quitar?
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs text-error"
                                onClick={() => {
                                  setPorQuitar(null);
                                  onRetirar(periodo.id);
                                }}
                                disabled={guardando}
                                autoFocus
                              >
                                Sí, quitar
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => setPorQuitar(null)}
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs text-error"
                              onClick={() => setPorQuitar(periodo.id)}
                              disabled={guardando || pasada}
                              title={
                                pasada
                                  ? "Una ausencia que ya terminó es historial: no se quita."
                                  : undefined
                              }
                            >
                              <Iconos nombre="eliminar" />
                              Quitar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="text-xs text-app-muted">
          Mientras esté ausente no aparecerá como disponible al asignar personal a
          operativos ni en la cobertura por turnos.
        </p>
      </div>
    </MarcoModal>
  );
};

export default PanelAusencias;

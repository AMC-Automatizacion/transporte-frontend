/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: OrdenesServicioPage.tsx
 * Responsabilidad: Pantalla P-05. Emitir las órdenes de la jornada, y comprobar qué dicen.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EMITIR ES UN ACTO DE LA DIRECCIÓN, Y ES LA SALIDA DEL SISTEMA.
 *
 * Una orden emitida se entrega a una persona: ya no se puede recoger. Reemitir no borra
 * la anterior —la marca no vigente y la conserva—, así que el error no se deshace, se
 * documenta. Por eso la emisión pasa por confirmación y por eso, antes de emitir, la
 * pantalla muestra **qué va a decir cada hoja**.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * DE DÓNDE SALE LA LISTA DE OPERATIVOS. El plan asigna a este módulo dos endpoints de
 * órdenes y ninguno que enumere operativos. La lista se toma de `GET /matriz/:fecha`, que
 * ya se consume en P-04, es exclusivo del `DIRECTOR` y trae de cada fila justo lo que hace
 * falta: su identificador, su personal —para el caso 4— y el estado del cuadro. Pedirla
 * por `GET /operativos` habría traído lo mismo con un contrato más y sin el estado.
 */

import { useCallback, useEffect, useMemo, useState } from "react";

import ModalConfirmacion from "../components/common/ModalConfirmacion.tsx";
import ModalExito from "../components/common/ModalExito.tsx";
import VistaPreviaOrden from "../components/ordenes/VistaPreviaOrden.tsx";
import { colorEstado } from "../config/env.ts";
import { nombreEstadoCuadro } from "../interfaces/CuadroDiario.ts";
import type { Matriz, OrdenServicio } from "../interfaces/Documento.ts";
import { DocumentoService } from "../services/documento.service.ts";
import { claseDeAviso, presentarError } from "../utils/errorApi.util.ts";
import { DatetimeUtil } from "../utils/datetime.util.ts";
import {
  motivoParaNoEmitir,
  operativosDeLaMatriz,
  type OperativoEmisible,
} from "../utils/ordenes.util.ts";

const OrdenesServicioPage = () => {
  const hoy = useMemo(() => DatetimeUtil.formatDate(new Date()), []);
  const [fecha, setFecha] = useState(hoy);

  const [matriz, setMatriz] = useState<Matriz | null>(null);
  const [cargando, setCargando] = useState(true);
  const [sinJornada, setSinJornada] = useState(false);

  const [seleccionado, setSeleccionado] = useState<OperativoEmisible | null>(
    null,
  );
  const [emitidas, setEmitidas] = useState<OrdenServicio[]>([]);
  const [cargandoEmitidas, setCargandoEmitidas] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [emitiendo, setEmitiendo] = useState(false);

  const [aviso, setAviso] = useState<{ texto: string; clase: string } | null>(
    null,
  );
  const [exito, setExito] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setSinJornada(false);
    setSeleccionado(null);
    setEmitidas([]);

    try {
      setMatriz(await DocumentoService.consultarMatriz(fecha));
      setAviso(null);
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setMatriz(null);

      if (error.estado === 404) {
        setSinJornada(true);
      } else {
        setAviso({ texto: error.mensaje, clase: claseDeAviso(error.trato) });
      }
    } finally {
      setCargando(false);
    }
  }, [fecha]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const cuadroCerrado = matriz?.cabecera.estado === "CERRADO";
  const operativos = useMemo(() => operativosDeLaMatriz(matriz), [matriz]);

  /** Lo ya emitido para el operativo elegido, para no reemitir a ciegas. */
  const cargarEmitidas = useCallback(async (operativoId: number) => {
    setCargandoEmitidas(true);

    try {
      setEmitidas(
        await DocumentoService.consultarOrdenesDeOperativo(operativoId),
      );
    } catch {
      // Que no haya emisiones previas no es un fallo del que haya que informar: la vista
      // previa simplemente queda vacía hasta que se emita.
      setEmitidas([]);
    } finally {
      setCargandoEmitidas(false);
    }
  }, []);

  const elegir = useCallback(
    (operativo: OperativoEmisible) => {
      setSeleccionado(operativo);
      setAviso(null);
      void cargarEmitidas(operativo.id);
    },
    [cargarEmitidas],
  );

  const emitir = useCallback(async () => {
    if (!seleccionado) return;

    setEmitiendo(true);
    setAviso(null);

    try {
      const nuevas = await DocumentoService.emitirOrdenes(seleccionado.id);
      setEmitidas(nuevas);
      setConfirmando(false);
      setExito(
        `Se emitieron ${nuevas.length} ${
          nuevas.length === 1 ? "orden" : "órdenes"
        } para ${seleccionado.identificador}, una por funcionario.`,
      );
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setConfirmando(false);
      setAviso({ texto: error.mensaje, clase: claseDeAviso(error.trato) });
    } finally {
      setEmitiendo(false);
    }
  }, [seleccionado]);

  const cabecera = matriz?.cabecera;
  const estado = cabecera ? nombreEstadoCuadro[cabecera.estado] : null;

  return (
    <section className="app-page-shell">
      <header className="flex flex-col gap-2">
        <p className="page-heading-kicker text-sm font-semibold uppercase tracking-[0.18em]">
          Dirección
        </p>
        <h1 className="page-heading-title text-2xl font-semibold">
          Órdenes de servicio
        </h1>

        {cabecera && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-ghost badge-sm">
              {cabecera.ordenTrabajo}
            </span>
            <span className="badge badge-ghost badge-sm">
              {cabecera.fechaNatural}
            </span>
            <span className={`badge badge-sm ${colorEstado(estado ?? "")}`}>
              {estado}
            </span>
          </div>
        )}

        <div className="form-control w-fit">
          <label
            className="label"
            htmlFor="fechaOrdenes"
          >
            <span className="label-text text-xs font-semibold uppercase tracking-[0.12em]">
              Fecha del cuadro
            </span>
          </label>
          <input
            id="fechaOrdenes"
            type="date"
            className="input input-bordered input-sm"
            value={fecha}
            onChange={(evento) => setFecha(evento.target.value)}
          />
        </div>
      </header>

      {sinJornada && (
        <div className="alert alert-info">
          <span>
            No hay una jornada abierta para el {fecha}. El administrador debe
            abrir el cuadro del día.
          </span>
        </div>
      )}

      {/*
        El flujo aprobado es cerrar el cuadro y después emitir (FASE5 §6.1 y §7). Mientras
        no esté cerrado se explica, y los botones quedan deshabilitados con el motivo.
      */}
      {matriz && !cuadroCerrado && (
        <div className="alert alert-warning">
          <span>
            El cuadro del {fecha} todavía está {estado?.toLowerCase()}. Las
            órdenes se emiten una vez cerrado, desde la Matriz Consolidada.
          </span>
        </div>
      )}

      {aviso && (
        <div
          className={`alert ${aviso.clase}`}
          role="alert"
        >
          <span>{aviso.texto}</span>
        </div>
      )}

      <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
        <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="app-section-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary/95">
            Operativos de la jornada
          </h2>
        </div>

        <div className="app-data-panel-body flex flex-col gap-3 px-2 pb-4 pt-2 md:px-4">
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-gray-500">
                  <th scope="col">Identificador</th>
                  <th scope="col">Formulario</th>
                  <th scope="col">Horario</th>
                  <th scope="col">Personal</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {operativos.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-6 text-center text-sm text-gray-500"
                    >
                      {cargando
                        ? "Cargando la jornada…"
                        : "No hay operativos registrados en esta fecha."}
                    </td>
                  </tr>
                ) : (
                  operativos.map((operativo) => {
                    const motivo = motivoParaNoEmitir(operativo, cuadroCerrado);

                    return (
                      <tr
                        key={operativo.id}
                        className={
                          operativo.id === seleccionado?.id
                            ? "bg-primary/5"
                            : "hover:bg-info/10"
                        }
                      >
                        <td className="px-3 py-1 align-top font-medium">
                          {operativo.identificador}
                        </td>
                        <td className="px-3 py-1 align-top">
                          {operativo.formulario}
                        </td>
                        <td className="px-3 py-1 align-top">
                          {operativo.horario}
                        </td>
                        <td className="px-3 py-1 align-top">
                          {operativo.personal.length > 0
                            ? `${operativo.personal.length} · ${operativo.personal.join(", ")}`
                            : "Sin personal"}
                        </td>
                        <td className="px-3 py-1 align-top">
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => elegir(operativo)}
                            /* Caso 4: deshabilitado, con la explicación en el `title`. */
                            disabled={motivo !== null || emitiendo}
                            title={motivo ?? undefined}
                          >
                            Revisar y emitir
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {seleccionado && (
        <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
          <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="app-section-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary/95">
              Órdenes de {seleccionado.identificador}
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-sm app-modules-panel-action"
                onClick={() => setSeleccionado(null)}
                disabled={emitiendo}
              >
                Cerrar
              </button>
              <button
                type="button"
                className="btn btn-sm app-modules-panel-action"
                onClick={() => setConfirmando(true)}
                disabled={emitiendo || !cuadroCerrado}
              >
                {emitidas.length > 0 ? "Reemitir órdenes" : "Emitir órdenes"}
              </button>
            </div>
          </div>

          <div className="app-data-panel-body flex flex-col gap-3 px-4 pb-4 pt-3 md:px-6">
            {cargandoEmitidas ? (
              <span className="badge badge-ghost badge-sm">
                Consultando lo emitido…
              </span>
            ) : emitidas.length > 0 ? (
              <VistaPreviaOrden ordenes={emitidas} />
            ) : (
              <p className="text-sm text-gray-500">
                Todavía no se han emitido órdenes para este operativo. Se
                emitirá una por cada una de las {seleccionado.personal.length}{" "}
                personas asignadas, y cada hoja contendrá únicamente horario,
                funcionario, conductor y placa.
              </p>
            )}
          </div>
        </div>
      )}

      <ModalConfirmacion
        abierto={confirmando}
        titulo={
          emitidas.length > 0
            ? "¿Reemitir las órdenes?"
            : "¿Emitir las órdenes de servicio?"
        }
        mensaje={
          seleccionado
            ? `Se emitirá una orden por cada una de las ${seleccionado.personal.length} personas de ${seleccionado.identificador}.${
                emitidas.length > 0
                  ? " Las órdenes anteriores quedarán marcadas como sustituidas; no se borran."
                  : ""
              }`
            : ""
        }
        textoSi={emitidas.length > 0 ? "Sí, reemitir" : "Sí, emitir"}
        textoNo="Cancelar"
        procesando={emitiendo}
        onConfirmar={() => void emitir()}
        onCancelar={() => setConfirmando(false)}
      />

      {exito && (
        <ModalExito
          abierto
          mensaje={exito}
          onClose={() => setExito(null)}
        />
      )}
    </section>
  );
};

export default OrdenesServicioPage;

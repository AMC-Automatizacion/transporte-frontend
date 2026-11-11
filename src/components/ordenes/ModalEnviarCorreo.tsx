/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · envío por correo
 * Archivo: ModalEnviarCorreo.tsx
 * Responsabilidad: Elegir a qué correos va cada orden firmada, enviarlas y mostrar el resultado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Cada orden muestra los correos de la ficha de su funcionario (institucional y personal) como casillas;
 * al abrir se marca el institucional de las que aún no se entregaron. Solo esos correos: el servidor
 * rechaza cualquier otro (cada orden es solo de su funcionario, RN-49).
 *
 * SE ENVÍA EN TANDAS DE 10 («Enviando 10 de 23…») para no pasar el minuto del proxy. Si el servicio no
 * responde, el servidor detiene la tanda y las que faltan vuelven «No enviada»: no se manda la tanda
 * siguiente. Al terminar, el mismo modal muestra el resultado de cada una y [Reintentar las no enviadas].
 */

import { useMemo, useState, type FC } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Boton from "../common/Boton.tsx";
import Insignia from "../common/Insignia.tsx";
import MensajeModal from "../common/MensajeModal.tsx";
import type {
  OrdenFirmadaParaCorreo,
  ResultadoEnvioOrden,
} from "../../interfaces/Documento.ts";
import { DocumentoService } from "../../services/documento.service.ts";
import { avisoDeFallo } from "../../utils/errorApi.util.ts";
import {
  ESTADO_ENVIO,
  TAMANO_TANDA_CORREO,
  enTandas,
  enviosDeSeleccion,
  resumenEnvio,
  seleccionInicial,
  textoUltimoEnvio,
  type SeleccionCorreos,
} from "../../utils/correoOrdenes.util.ts";
import { cantidadDeOrdenes } from "../../utils/ordenes.util.ts";

type Props = {
  ordenes: OrdenFirmadaParaCorreo[];
  /** Modo simulado del servidor: se avisa que no sale ningún correo real. */
  simulado: boolean;
  /** Terminó un envío (con o sin fallos): la página relee las firmadas. */
  onEnviado: () => void;
  onCerrar: () => void;
};

const ModalEnviarCorreo: FC<Props> = ({ ordenes, simulado, onEnviado, onCerrar }) => {
  const [seleccion, setSeleccion] = useState<SeleccionCorreos>(() => seleccionInicial(ordenes));
  const [enviando, setEnviando] = useState(false);
  const [avance, setAvance] = useState<{ hechas: number; total: number } | null>(null);
  const [resultados, setResultados] = useState<ResultadoEnvioOrden[] | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);

  const envios = useMemo(() => enviosDeSeleccion(ordenes, seleccion), [ordenes, seleccion]);
  const conCorreo = ordenes.filter((orden) => orden.correos.length > 0);
  const todasMarcadas =
    conCorreo.length > 0 && conCorreo.every((orden) => (seleccion[orden.ordenId] ?? []).length > 0);

  const alternar = (ordenId: number, direccion: string, marcado: boolean) =>
    setSeleccion((previa) => {
      const actuales = previa[ordenId] ?? [];
      return {
        ...previa,
        [ordenId]: marcado
          ? [...actuales, direccion]
          : actuales.filter((otra) => otra !== direccion),
      };
    });

  const marcarTodas = () =>
    setSeleccion(
      todasMarcadas
        ? {}
        : Object.fromEntries(
            conCorreo.map((orden) => [
              orden.ordenId,
              (seleccion[orden.ordenId] ?? []).length > 0
                ? seleccion[orden.ordenId]
                : [
                    (orden.correos.find((c) => c.tipo === "INSTITUCIONAL") ?? orden.correos[0])
                      .direccion,
                  ],
            ]),
          ),
    );

  const enviar = async (lista = envios) => {
    if (lista.length === 0) return;
    setEnviando(true);
    setFallo(null);
    setAvance({ hechas: 0, total: lista.length });
    const acumulados: ResultadoEnvioOrden[] = [];
    try {
      for (const tanda of enTandas(lista, TAMANO_TANDA_CORREO)) {
        const respuesta = await DocumentoService.enviarPorCorreo(tanda);
        acumulados.push(...respuesta.resultados);
        setAvance({ hechas: acumulados.length, total: lista.length });
        // El servicio no respondió: no se manda la tanda siguiente.
        if (respuesta.resultados.some((r) => r.estado === "FALLIDO")) break;
      }
    } catch (error) {
      setFallo(avisoDeFallo(error).texto);
    }
    const pendientes = lista
      .filter((envio) => !acumulados.some((r) => r.ordenId === envio.ordenId))
      .map<ResultadoEnvioOrden>((envio) => {
        const orden = ordenes.find((o) => o.ordenId === envio.ordenId);
        return {
          ordenId: envio.ordenId,
          codigo: orden?.codigo ?? null,
          funcionario: orden?.funcionario ?? null,
          estado: "NO_ENVIADA",
          aceptados: [],
          rechazados: [],
          motivo: "No se intentó: vuelva a enviarla.",
        };
      });
    setResultados([...acumulados, ...pendientes]);
    setEnviando(false);
    setAvance(null);
    if (acumulados.length > 0) onEnviado();
  };

  const noEnviadas = (resultados ?? []).filter(
    (r) => r.estado !== "ENVIADO" && r.estado !== "PARCIAL",
  );
  const reintentar = () => {
    const lista = enviosDeSeleccion(
      ordenes.filter((orden) => noEnviadas.some((r) => r.ordenId === orden.ordenId)),
      seleccion,
    );
    setResultados(null);
    void enviar(lista);
  };

  if (resultados) {
    return (
      <MensajeModal
        abierto
        variante={noEnviadas.length === 0 ? "exito" : "advertencia"}
        titulo="Envío por correo terminado"
        mensaje={resumenEnvio(resultados)}
        onSecundario={onCerrar}
        pie={
          <>
            {noEnviadas.length > 0 && (
              <Boton
                variante="secundario"
                tamano="lg"
                className="w-full"
                icono="actualizar"
                onClick={reintentar}
              >
                {`Reintentar las no enviadas (${noEnviadas.length})`}
              </Boton>
            )}
            <Boton variante="primario" tamano="lg" className="w-full" onClick={onCerrar}>
              Cerrar
            </Boton>
          </>
        }
      >
        <div className="flex w-full flex-col gap-3 text-left">
          {fallo && (
            <AvisoEnLinea variante="error" titulo="El envío se detuvo">
              {fallo}
            </AvisoEnLinea>
          )}
          <ul
            className="max-h-72 divide-y divide-base-200 overflow-y-auto rounded-box border border-base-300"
            aria-label="Resultado del envío"
          >
            {resultados.map((resultado) => {
              const estado = ESTADO_ENVIO[resultado.estado];
              return (
                <li key={resultado.ordenId} className="flex items-start justify-between gap-2 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold">{resultado.funcionario ?? resultado.codigo}</div>
                    {resultado.aceptados.length > 0 && <div>{resultado.aceptados.join(", ")}</div>}
                    {resultado.motivo && <div className="text-error">{resultado.motivo}</div>}
                  </div>
                  <Insignia variante={estado.variante}>{estado.texto}</Insignia>
                </li>
              );
            })}
          </ul>
        </div>
      </MensajeModal>
    );
  }

  return (
    <MensajeModal
      abierto
      variante="info"
      titulo={`Enviar ${cantidadDeOrdenes(ordenes.length)} por correo`}
      mensaje="Cada orden firmada va solo a su funcionario, con el PDF firmado adjunto. Elija a qué correos de su ficha. El servicio de correo de la AMC las deja en cola y las envía en unos minutos."
      onSecundario={enviando ? () => undefined : onCerrar}
      pie={
        <>
          <Boton
            variante="primario"
            tamano="lg"
            className="w-full"
            icono="correo"
            cargando={enviando}
            motivoDeshabilitado={envios.length === 0 ? "Marque al menos un correo." : null}
            onClick={() => void enviar()}
          >
            {`Enviar (${envios.length})`}
          </Boton>
          <Boton variante="enlace" tamano="sm" deshabilitado={enviando} onClick={onCerrar}>
            Cancelar
          </Boton>
        </>
      }
    >
      <div className="flex w-full flex-col gap-3 text-left">
        {simulado && (
          <AvisoEnLinea variante="info" rol="status">
            Modo de prueba: el servidor simula el envío y no sale ningún correo real.
          </AvisoEnLinea>
        )}

        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            className="checkbox checkbox-sm"
            checked={todasMarcadas}
            disabled={enviando || conCorreo.length === 0}
            onChange={marcarTodas}
          />
          Marcar o desmarcar todas
        </label>

        <ul
          className="max-h-72 divide-y divide-base-200 overflow-y-auto rounded-box border border-base-300"
          aria-label="Órdenes y correos"
        >
          {ordenes.map((orden) => (
            <li key={orden.ordenId} className="flex flex-col gap-1 px-3 py-2 text-xs">
              <div>
                <span className="font-semibold">{orden.funcionario}</span>
                {" · "}
                <span className="font-mono">{orden.numeroOrden ?? orden.codigo}</span>
                {" · "}
                <span className="font-mono">{orden.operativo}</span>
              </div>
              {orden.correos.length === 0 ? (
                <span className="text-app-muted">
                  Sin correo en su ficha: regístrelo en Personal y disponibilidad.
                </span>
              ) : (
                <div className="flex flex-wrap gap-x-4 gap-y-1" role="group" aria-label={`Correos de ${orden.funcionario}`}>
                  {orden.correos.map((correo) => (
                    <label key={correo.direccion} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm"
                        checked={(seleccion[orden.ordenId] ?? []).includes(correo.direccion)}
                        disabled={enviando}
                        onChange={(evento) =>
                          alternar(orden.ordenId, correo.direccion, evento.target.checked)
                        }
                      />
                      {correo.direccion}
                      <span className="text-app-muted">
                        · {correo.tipo === "INSTITUCIONAL" ? "Institucional" : "Personal"}
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {orden.ultimoEnvio && (
                <span className="text-app-muted">{textoUltimoEnvio(orden.ultimoEnvio)}</span>
              )}
            </li>
          ))}
        </ul>

        {avance && (
          <p role="status" aria-live="polite" className="text-xs font-semibold">
            {`Enviando ${avance.hechas} de ${avance.total}…`}
          </p>
        )}
      </div>
    </MensajeModal>
  );
};

export default ModalEnviarCorreo;

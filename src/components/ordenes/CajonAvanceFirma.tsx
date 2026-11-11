/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · firma en lote
 * Archivo: CajonAvanceFirma.tsx
 * Responsabilidad: Mostrar el avance de un lote de firma, orden por orden, y su resultado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-11
 *
 * El servidor firma en segundo plano; este cajón pide el avance cada 1,5 s hasta que el lote termina
 * (`GET /ordenes-servicio/firmar-lote/:loteId`):
 *
 *   · la barra «7 de 12» y una fila por orden con su estado en texto (En cola, Firmando, Firmada, Ya
 *     firmada o Falló, con el motivo), nunca solo con color;
 *   · al terminar, el resumen «11 firmadas · 1 fallo · 0 omitidas», [Reintentar fallidas] (un lote
 *     nuevo: la clave se vuelve a pedir porque no se guarda) y [Ver documento] en cada firmada.
 *
 * Cerrar el cajón no detiene el lote: el servidor sigue firmando.
 */

import { useEffect, useRef, useState, type FC } from "react";

import Boton from "../common/Boton.tsx";
import DrawerLateral from "../common/DrawerLateral.tsx";
import Insignia, { type VarianteInsignia } from "../common/Insignia.tsx";
import type { AvanceLoteFirma, EstadoItemLote, ItemLoteFirma } from "../../interfaces/Documento.ts";
import { DocumentoService } from "../../services/documento.service.ts";
import { avisoDeFallo } from "../../utils/errorApi.util.ts";
import { MS_SONDEO_LOTE, resumenDeLote } from "../../utils/ordenes.util.ts";

const ESTADO: Record<EstadoItemLote, { texto: string; variante: VarianteInsignia }> = {
  EN_COLA: { texto: "En cola", variante: "neutro" },
  FIRMANDO: { texto: "Firmando…", variante: "info" },
  FIRMADA: { texto: "Firmada", variante: "exito" },
  YA_FIRMADA: { texto: "Ya firmada", variante: "suave" },
  FALLIDA: { texto: "Falló", variante: "error" },
};

type Props = {
  loteId: string;
  /** El lote terminó: la página relee la tabla y el cajón abierto. Se llama una vez. */
  onTerminado: (avance: AvanceLoteFirma) => void;
  /** Un lote nuevo con las que fallaron (vuelve a pedir la clave). */
  onReintentar: (ordenIds: number[]) => void;
  /** Abre el cajón del operativo de esa orden, en su documento. */
  onVerDocumento: (item: ItemLoteFirma) => void;
  onCerrar: () => void;
};

const CajonAvanceFirma: FC<Props> = ({
  loteId,
  onTerminado,
  onReintentar,
  onVerDocumento,
  onCerrar,
}) => {
  const [avance, setAvance] = useState<AvanceLoteFirma | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  // La última versión de `onTerminado`, sin reiniciar el sondeo cuando la página la recrea.
  const alTerminar = useRef(onTerminado);
  useEffect(() => {
    alTerminar.current = onTerminado;
  }, [onTerminado]);

  useEffect(() => {
    let vigente = true;
    let espera: number | undefined;
    const pedir = async () => {
      try {
        const leido = await DocumentoService.avanceLoteFirma(loteId);
        if (!vigente) return;
        setAvance(leido);
        setFallo(null);
        if (leido.terminado) {
          alTerminar.current(leido);
          return;
        }
      } catch (error) {
        if (!vigente) return;
        setFallo(avisoDeFallo(error).texto);
      }
      espera = window.setTimeout(() => void pedir(), MS_SONDEO_LOTE);
    };
    void pedir();
    return () => {
      vigente = false;
      window.clearTimeout(espera);
    };
  }, [loteId]);

  const fallidas = avance?.items.filter((item) => item.estado === "FALLIDA") ?? [];

  return (
    <DrawerLateral
      abierto
      titulo={avance?.terminado ? "Firma terminada" : "Firmando órdenes"}
      subtitulo={avance ? resumenDeLote(avance) : "Preparando el lote…"}
      ancho="md"
      modo="lectura"
      onCerrar={onCerrar}
      accionesPie={
        avance?.terminado && fallidas.length > 0 ? (
          <Boton
            variante="secundario"
            tamano="lg"
            icono="actualizar"
            onClick={() => onReintentar(fallidas.map((item) => item.ordenId))}
          >
            {`Reintentar fallidas (${fallidas.length})`}
          </Boton>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-3">
        <div role="status" aria-live="polite" className="flex flex-col gap-1">
          <span className="text-sm font-semibold">
            {avance ? `${avance.procesadas} de ${avance.total}` : "…"}
            {avance && !avance.terminado && (
              <span className="font-normal text-app-muted">
                {" "}
                · Puede cerrar este panel: la firma sigue en el servidor.
              </span>
            )}
          </span>
          <progress
            className="progress progress-primary w-full"
            value={avance?.procesadas ?? 0}
            max={avance?.total ?? 1}
            aria-label="Avance de la firma"
          />
        </div>

        {fallo && <p className="text-xs text-error">{fallo} Se vuelve a intentar…</p>}

        <ul
          className="flex flex-col divide-y divide-base-200 rounded-box border border-base-300"
          aria-label="Órdenes del lote"
        >
          {avance?.items.map((item) => {
            const estado = ESTADO[item.estado];
            const firmada = item.estado === "FIRMADA" || item.estado === "YA_FIRMADA";
            return (
              <li
                key={item.ordenId}
                className="flex items-start justify-between gap-2 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-mono font-semibold">{item.numeroOrden ?? item.codigo}</div>
                  <div>
                    {item.funcionario} · <span className="font-mono">{item.operativo}</span>
                  </div>
                  {item.estado === "FALLIDA" && item.motivo && (
                    <div className="text-error">{item.motivo}</div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Insignia variante={estado.variante}>{estado.texto}</Insignia>
                  {firmada && (
                    <Boton
                      variante="enlace"
                      tamano="sm"
                      title={`Ver documento de ${item.funcionario}`}
                      onClick={() => onVerDocumento(item)}
                    >
                      Ver documento
                    </Boton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </DrawerLateral>
  );
};

export default CajonAvanceFirma;

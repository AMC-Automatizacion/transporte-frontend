/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: HistorialAprobacion.tsx
 * Responsabilidad: El panel lateral «Historial»: la línea de tiempo de envíos, retiros,
 *   devoluciones, reaperturas y aprobaciones, con su icono, autor, departamento, hora y comentario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Es una consulta: `ui/Drawer` en modo lectura (cabecera blanca y pie con «Cerrar»). Lo pide al
 * abrir; mientras llega, `Skeleton`; un fallo se dice dentro del cajón (`Alert`) y no cierra nada.
 *
 * ENTREGA UNIFICADA (2026-11-19, plan §6): cajón `sm` (480) y un icono circular por tipo con su color
 * tenue —envío ➤ azul, aprobado ✓ verde, devuelto ↩ y reabierto ↺ naranja, parcial ½ azul, retiro y
 * cambio neutros—. Tres líneas: el título, «autor · departamento · dd/mm 9:40 AM» y el comentario en
 * cursiva. Sin `tipo` (servidor anterior), sale de la acción.
 */

import { useEffect, useState, type FC } from "react";

import Alert from "../ui/Alert.tsx";
import Drawer from "../ui/Drawer.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Skeleton from "../ui/Skeleton.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type { EventoHistorial } from "../../interfaces/Aprobacion.ts";
import { AprobacionService } from "../../services/aprobacion.service.ts";
import { momentoCorto } from "../../utils/aprobacion.util.ts";
import { clasesDelCirculo, ICONO_EVENTO, tipoDeEvento } from "../../utils/iconoEvento.util.ts";
import { presentarError } from "../../utils/errorApi.util.ts";

type HistorialAprobacionProps = {
  abierto: boolean;
  fecha: string;
  departamento: RolDepartamental;
  onCerrar: () => void;
};

const HistorialAprobacion: FC<HistorialAprobacionProps> = ({
  abierto,
  fecha,
  departamento,
  onCerrar,
}) => {
  const [eventos, setEventos] = useState<EventoHistorial[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!abierto) return;
    // La página lo monta en cada apertura: el estado nace vacío y no hay que reponerlo aquí.
    let vigente = true;
    AprobacionService.historial(fecha, departamento)
      .then((lista) => {
        if (vigente) setEventos(lista);
      })
      .catch((fallo: unknown) => {
        if (vigente) setError(presentarError(fallo).mensaje);
      });
    return () => {
      vigente = false;
    };
  }, [abierto, fecha, departamento]);

  return (
    <Drawer
      abierto={abierto}
      titulo="Historial"
      subtitulo={`Aprobación · jornada ${fecha.split("-").reverse().join("/")}`}
      ancho="sm"
      modo="lectura"
      onCerrar={onCerrar}
    >
      {error && <Alert variante="error">{error}</Alert>}
      {!error && eventos === null && <Skeleton filas={4} etiqueta="Cargando el historial…" />}
      {eventos?.length === 0 && (
        <EmptyState icono="historial" titulo="La jornada aún no se ha enviado a aprobación." />
      )}
      {eventos && eventos.length > 0 && (
        <ol className="flex flex-col" aria-label="Línea de tiempo de la aprobación">
          {eventos.map((evento, indice) => {
            const tipo = tipoDeEvento(evento);
            const icono = ICONO_EVENTO[tipo];
            return (
              <li
                key={`${evento.momento}-${indice}`}
                className="flex gap-3 border-b border-base-200 py-2.5 text-sm"
                data-tipo-evento={tipo}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-8 shrink-0 items-center justify-center rounded-badge border text-sm font-semibold ${clasesDelCirculo(icono.familia)}`}
                >
                  {icono.simbolo}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <strong className="text-app-strong">{evento.titulo}</strong>
                  <span className="text-xs text-app-muted">
                    {[evento.autor, evento.departamentoNombre ?? evento.rol, momentoCorto(evento.momento)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {evento.comentario && <em className="text-xs">«{evento.comentario}»</em>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </Drawer>
  );
};

export default HistorialAprobacion;

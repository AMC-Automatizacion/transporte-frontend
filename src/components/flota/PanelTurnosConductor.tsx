/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Administración de flota
 * Archivo: PanelTurnosConductor.tsx
 * Responsabilidad: El panel lateral «Turnos del conductor» de «Flota y garajes»: el mes publicado de
 *                  un conductor en calendario, con su resumen, sin salir de la página.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 *
 * Plan `transporte-backend/docs/PLAN-flota-acciones-texto-panel-turnos.md` (D2 y D4). Es SOLO
 * consulta: lee la matriz del mes del servicio de siempre (`TurnosConductoresService.obtenerMatriz`)
 * y muestra lo PUBLICADO (`turnosPublicadosDe`). Para cambiar turnos, «Editar en Turnos del mes».
 *   · Selector ‹ mes › (el actual por omisión) y el distintivo «Publicado» / «Con cambios pendientes».
 *   · Cuatro tarjetas (`resumenDelMes`), el aviso de hoy y el próximo libre (solo en el mes en curso).
 *   · Calendario LU–DO: número y letra del turno (regla 6: la letra siempre acompaña al color), la
 *     ausencia con su código, los días pasados atenuados (`ds-turno-pasado`) y hoy con borde.
 *   · Mes sin turnos publicados: «Aún no hay turnos para <mes>».
 */

import { useEffect, useState, type FC, type ReactNode } from "react";

import { CONFIG_CONDUCTORES } from "./configTurnosConductores.ts";
import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Drawer from "../ui/Drawer.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Skeleton from "../ui/Skeleton.tsx";
import type { EstadoMesCobertura } from "../../interfaces/Cobertura.ts";
import type { Conductor } from "../../interfaces/Transporte.ts";
import { TurnosConductoresService } from "../../services/turnosConductores.service.ts";
import { desplazarMes, diaSemana, nombreMes } from "../../utils/cobertura.util.ts";
import { presentarError } from "../../utils/errorApi.util.ts";
import { NOMBRE_SECTOR, normalizarPlaca, tieneVehiculoUtil } from "../../utils/flota.util.ts";
import { turnoDeLetra } from "../../utils/paletaTurnos.util.ts";
import { nombrePropio } from "../../utils/texto.util.ts";
import {
  diaConSemana,
  hayTurnosPublicados,
  proximoLibre,
  resumenDelMes,
  turnosPublicadosDe,
  type DiaPublicado,
} from "../../utils/turnosConductores.util.ts";

const DIAS_DE_LA_SEMANA = ["LU", "MA", "MI", "JU", "VI", "SÁ", "DO"];

const ESTADOS = new Map(CONFIG_CONDUCTORES.estados.map((estado) => [estado.valor, estado]));
const AUSENCIAS = new Map(CONFIG_CONDUCTORES.ausencias.map((ausencia) => [ausencia.valor, ausencia]));

/** «turno de día»: cómo se lee el turno de hoy en el aviso. */
const textoDeHoy = (dia: DiaPublicado | undefined): string => {
  if (!dia || dia.turno === null) return "sin turno";
  if (dia.esAusencia) return (AUSENCIAS.get(dia.turno)?.nombre ?? dia.turno).toLocaleLowerCase("es");
  if (dia.turno === "LIBRE") return "libre";
  return `turno de ${(ESTADOS.get(dia.turno)?.nombre ?? dia.turno).toLocaleLowerCase("es")}`;
};

/** La letra y el color de un día del calendario. */
const aspectoDelDia = (dia: DiaPublicado): { letra: string; nombre: string; clase: string } => {
  if (dia.turno === null) {
    return { letra: "—", nombre: "Sin turno", clase: "border border-dashed border-base-300 bg-base-100" };
  }
  if (dia.esAusencia) {
    const ausencia = AUSENCIAS.get(dia.turno);
    return { letra: ausencia?.letra ?? "?", nombre: ausencia?.nombre ?? dia.turno, clase: ausencia?.clase ?? "" };
  }
  const estado = ESTADOS.get(dia.turno);
  const letra = estado?.letra ?? "?";
  return { letra, nombre: estado?.nombre ?? dia.turno, clase: turnoDeLetra(letra)?.clase ?? "bg-base-200" };
};

/** Lo leído para un mes; mientras `mes` no es el elegido, se está cargando. */
type Leido =
  | { mes: string; estado: "error"; mensaje: string }
  | { mes: string; estado: "listo"; dias: DiaPublicado[]; estadoMes: EstadoMesCobertura };

type Carga = { estado: "cargando" } | Leido;

type PanelTurnosConductorProps = {
  conductor: Conductor;
  /** «Día», de la matriz del mes en curso; sin dato, «—». */
  turnoBase?: string | null;
  /** Hoy en Quito, AAAA-MM-DD. */
  hoy: string;
  onCerrar: () => void;
  /** «Editar en Turnos del mes ↗»: navega a Turnos de conductores con ese conductor. */
  onEditarEnTurnos: () => void;
};

const PanelTurnosConductor: FC<PanelTurnosConductorProps> = ({
  conductor,
  turnoBase,
  hoy,
  onCerrar,
  onEditarEnTurnos,
}) => {
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const [leido, setLeido] = useState<Leido | null>(null);
  const carga: Carga = leido?.mes === mes ? leido : { estado: "cargando" };

  useEffect(() => {
    let vigente = true;
    TurnosConductoresService.obtenerMatriz(mes)
      .then((matriz) => {
        if (!vigente) return;
        const fila = matriz.personas.find((persona) => persona.funcionarioId === conductor.id);
        setLeido({ mes, estado: "listo", dias: turnosPublicadosDe(fila?.celdas ?? []), estadoMes: matriz.estadoMes });
      })
      .catch((fallo: unknown) => {
        if (vigente) setLeido({ mes, estado: "error", mensaje: presentarError(fallo).mensaje });
      });
    return () => {
      vigente = false;
    };
  }, [mes, conductor.id]);

  const habitual =
    conductor.vehiculoHabitual && tieneVehiculoUtil(conductor)
      ? normalizarPlaca(conductor.vehiculoHabitual.placa)
      : "sin vehículo habitual";
  const sector = conductor.sector ? `Sector ${NOMBRE_SECTOR[conductor.sector]}` : "Sin sector";
  const conTurnos = carga.estado === "listo" && hayTurnosPublicados(carga.dias);
  const esMesActual = mes === hoy.slice(0, 7);

  const contenido = (): ReactNode => {
    if (carga.estado === "cargando") return <Skeleton filas={6} columnas={7} etiqueta="Cargando los turnos…" />;
    if (carga.estado === "error") return <Alert variante="error">{carga.mensaje}</Alert>;
    if (!conTurnos) {
      return (
        <EmptyState
          icono="turnosConductores"
          titulo={`Aún no hay turnos para ${nombreMes(mes)}`}
          texto="Cuando se publiquen en Turnos del mes, se verán aquí."
        />
      );
    }
    const { dias } = carga;
    const resumen = resumenDelMes(dias);
    const deHoy = dias.find((dia) => dia.fecha === hoy);
    const libre = proximoLibre(dias, hoy);
    const vacios = dias.length > 0 ? (diaSemana(dias[0].fecha) + 6) % 7 : 0;
    return (
      <>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-resumen-turnos>
          {[
            { valor: resumen.dias, texto: "Días de turno", aviso: false },
            { valor: resumen.noches, texto: "Noches", aviso: false },
            { valor: resumen.libres, texto: "Libres", aviso: false },
            { valor: resumen.sinTurno, texto: "Sin turno", aviso: resumen.sinTurno > 0 },
          ].map((tarjeta) => (
            <div key={tarjeta.texto} className="rounded-card border border-base-300 bg-base-100 px-3 py-2">
              <b className={`block text-xl ${tarjeta.aviso ? "text-aviso-texto" : "text-secondary"}`}>
                {tarjeta.valor}
              </b>
              <span className="text-xs text-app-muted">{tarjeta.texto}</span>
            </div>
          ))}
        </div>

        {esMesActual && (
          <Alert variante="info" compacto>
            Hoy ({diaConSemana(hoy)}): <b>{textoDeHoy(deHoy)}</b> · próximo libre:{" "}
            {libre ? diaConSemana(libre) : "sin libre en el resto del mes"}. Solo se le asigna transporte los
            días con turno.
          </Alert>
        )}

        <div className="grid grid-cols-7 gap-1" role="grid" aria-label={`Turnos de ${nombreMes(mes)}`} data-calendario>
          <div role="row" className="contents">
            {DIAS_DE_LA_SEMANA.map((dia) => (
              <span key={dia} role="columnheader" className="text-center text-xs font-bold text-app-muted">
                {dia}
              </span>
            ))}
          </div>
          <div role="row" className="contents">
            {Array.from({ length: vacios }, (_, indice) => (
              <span key={`vacio-${indice}`} aria-hidden="true" />
            ))}
            {dias.map((dia) => {
              const aspecto = aspectoDelDia(dia);
              const numero = Number(dia.fecha.slice(8, 10));
              const esHoy = dia.fecha === hoy;
              return (
                <span
                  key={dia.fecha}
                  role="gridcell"
                  aria-label={`${diaConSemana(dia.fecha)}: ${aspecto.nombre}${esHoy ? " (hoy)" : ""}`}
                  title={aspecto.nombre}
                  data-fecha={dia.fecha}
                  data-hoy={esHoy || undefined}
                  className={[
                    "flex min-h-11 flex-col items-center justify-center rounded-field text-center",
                    aspecto.clase,
                    dia.fecha < hoy ? "ds-turno-pasado" : "",
                    esHoy ? "ring-2 ring-primary" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <small className="text-xs">{numero}</small>
                  <b className="text-sm">{aspecto.letra}</b>
                </span>
              );
            })}
          </div>
        </div>

        <ul className="flex flex-wrap gap-3 text-xs text-app-muted" aria-label="Leyenda">
          {(["D", "N", "E", "A", "L"] as const).map((letra) => (
            <li key={letra} className="inline-flex items-center gap-1">
              <span className={`inline-flex h-4 w-4 items-center justify-center rounded-field ${turnoDeLetra(letra)?.clase ?? ""}`}>
                {letra}
              </span>
              {turnoDeLetra(letra)?.nombre}
            </li>
          ))}
          <li className="inline-flex items-center gap-1">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-field border border-dashed border-base-300">
              —
            </span>
            Sin turno
          </li>
          <li>V · RM · C · P: ausencias</li>
          <li className="inline-flex items-center gap-1">
            <span className="inline-block h-4 w-4 rounded-field ring-2 ring-primary" aria-hidden="true" />
            Hoy
          </li>
        </ul>
      </>
    );
  };

  return (
    <Drawer
      abierto
      ancho="md"
      modo="lectura"
      kicker="Turnos del conductor"
      titulo={nombrePropio(conductor.nombreCompleto)}
      subtitulo={`${sector} · Turno base: ${turnoBase ?? "—"} · ${habitual}`}
      onCerrar={onCerrar}
      textoSalirLectura="Cerrar"
      textoAccionLectura="Editar en Turnos del mes ↗"
      onAccionLectura={onEditarEnTurnos}
    >
      <div className="grid content-start gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variante="outline" tamano="sm" cuadrado aria-label="Mes anterior" onClick={() => setMes(desplazarMes(mes, -1))}>
            ‹
          </Button>
          <b className="text-secondary" data-mes={mes}>
            {nombreMes(mes)}
          </b>
          <Button variante="outline" tamano="sm" cuadrado aria-label="Mes siguiente" onClick={() => setMes(desplazarMes(mes, 1))}>
            ›
          </Button>
          {conTurnos && carga.estado === "listo" && (
            <Badge variante={carga.estadoMes === "PUBLICADO_CON_CAMBIOS" ? "warning" : "success"} className="ml-auto">
              {carga.estadoMes === "PUBLICADO_CON_CAMBIOS" ? "Con cambios pendientes" : "Publicado"}
            </Badge>
          )}
        </div>
        {contenido()}
        <p className="text-xs text-app-muted">Solo consulta. Para cambiar turnos use «Editar en Turnos del mes».</p>
      </div>
    </Drawer>
  );
};

export default PanelTurnosConductor;

/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: NotificationsPopover.tsx
 * Responsabilidad: El contenido del panel de la campana con el aspecto de la sección 17 del DS:
 *   cabecera con el kicker «Notificaciones», la cuenta de nuevas y «Marcar todas como leídas» en
 *   botón fantasma; pestañas «Todas» / «Sin leer (N)»; lista con su propio desplazamiento y los grupos
 *   «Requiere su atención», «Hoy» y «Anteriores» en versalitas; punto de 8 px en lo no leído, texto de
 *   13 px y datos de 12 px; pie con «Últimos 7 días» y «Ver todas →».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Mismos datos y conducta que `navbar/ListaCampana` (que queda como adaptador), del panel compacto del
 * 2026-11-23 (plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md`):
 *   · «Requiere su atención (N)»: la única tarjeta completa —círculo de 30 px, título, «detalle ·
 *     tiempo», etiqueta naranja y punto—;
 *   · «Hoy (N)»: filas de una línea con círculo de 22 px, «dd/mm · depto», «×N» y hora corta (el texto
 *     entero en el `title`); los reportes listos son la primera fila;
 *   · «Anteriores»: acordeón cerrado («Anteriores · N · todas resueltas o leídas»);
 *   · «+N más en «Ver todas»» y el vacío «Está al día · No tiene notificaciones sin leer».
 * El clic en una fila o tarjeta entrega ESE aviso (la barra lo marca leído y abre su jornada).
 *
 * Vive DENTRO de `Dropdown` en su variante «panel» (por eso pinta `<li>`): el contenedor de 25rem,
 * radio de tarjeta, filete y sombra de capa lo pone el menú de la barra. El menú se cierra con
 * cualquier clic dentro: las pestañas, el acordeón y el enlace apagado detienen la propagación.
 */

import { useState, type FC, type MouseEvent } from "react";

import CirculoAviso from "../navbar/CirculoAviso.tsx";
import type { AvisoCampana, PanelCampana } from "../../interfaces/Aprobacion.ts";
import {
  contextoDeFila,
  etiquetaDeAtencion,
  resumenAnteriores,
  tiempoCorto,
  tiempoRelativo,
} from "../../utils/campana.util.ts";
import { tipoDeAviso } from "../../utils/iconoEvento.util.ts";

export type NotificationsPopoverProps = {
  panel: PanelCampana;
  /** El clic en una fila o tarjeta: la barra la marca leída y abre su jornada. */
  onIr: (aviso: AvisoCampana) => void;
  onMarcarLeidos: () => void;
  /** «Ver todas →» y «+N más»: abre «Todas las notificaciones». */
  onVerTodas: () => void;
  /** Reportes listos sin ver; `null` (o ausente) si la cuenta no tiene reportes. */
  reportesListos?: number | null;
  onIrReportes?: () => void;
  /** El momento con que se dicen los tiempos (las pruebas lo fijan). */
  ahora?: Date;
};

/** El motivo de «Marcar todas como leídas» apagado. */
const MOTIVO_SIN_PENDIENTES = "No tiene notificaciones sin leer";

/** Los botones fantasma del panel: texto de 12 px en primario, fondo tenue al pasar. */
const CLASE_FANTASMA =
  "inline-flex h-ctl-sm shrink-0 items-center rounded-field px-2.5 text-xs font-semibold";

/** Para los controles que actúan dentro del panel sin cerrarlo. */
const sinCerrar =
  (accion: () => void) =>
  (evento: MouseEvent<HTMLButtonElement>): void => {
    evento.stopPropagation();
    accion();
  };

/** La cuenta del título: «2 nuevas», «1 nueva» o «Sin nuevas». */
const textoNuevas = (cantidad: number): string =>
  cantidad === 0 ? "Sin nuevas" : `${cantidad} ${cantidad === 1 ? "nueva" : "nuevas"}`;

/** El punto de 8 px de lo no leído; el texto lo dice para el lector de pantalla. */
const PuntoSinLeer: FC = () => <span className="ds-notif-punto" aria-hidden="true" data-sin-leer="" />;

/** «REQUIERE SU ATENCIÓN (2)»: el título del grupo y su cantidad, fijo arriba. */
const TituloGrupo: FC<{ texto: string; cantidad: number; id: string }> = ({ texto, cantidad, id }) => (
  <span className="ds-notif-grupo" data-seccion-campana={id}>
    {texto}
    <span className="font-semibold tracking-normal">({cantidad})</span>
  </span>
);

/** La tarjeta completa de «Requiere su atención». */
const TarjetaAtencion: FC<{ aviso: AvisoCampana; ahora: Date; onIr: () => void }> = ({
  aviso,
  ahora,
  onIr,
}) => (
  <li className="ds-notif-item" data-aviso={aviso.id} data-tarjeta-atencion="">
    <button
      type="button"
      className={`flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-primary/10 ${
        aviso.leida ? "" : "bg-primary/5"
      }`}
      onClick={onIr}
    >
      <CirculoAviso tipo={tipoDeAviso(aviso)} />
      <span className="flex min-w-0 flex-1 flex-col items-start">
        <strong className="text-13 leading-tight font-bold text-app-strong" data-titulo-aviso="">
          {aviso.texto}
          {!aviso.leida && <span className="sr-only"> (sin leer)</span>}
        </strong>
        <span className="mt-0.5 text-xs text-ayuda">
          {[aviso.detalle, tiempoRelativo(aviso.creadaEn, ahora)].filter(Boolean).join(" · ")}
        </span>
        {!aviso.leida && (
          <span
            className="mt-1 inline-block rounded-badge border border-aviso-borde bg-aviso-fondo px-1.75 py-px text-xs font-bold text-aviso-texto"
            data-etiqueta-atencion=""
          >
            {etiquetaDeAtencion(aviso)}
          </span>
        )}
      </span>
      {!aviso.leida && (
        <span className="mt-1.5">
          <PuntoSinLeer />
        </span>
      )}
    </button>
  </li>
);

/** La fila compacta de una línea. */
const FilaCompacta: FC<{ aviso: AvisoCampana; ahora: Date; onIr: () => void }> = ({ aviso, ahora, onIr }) => {
  const contexto = contextoDeFila(aviso);
  const completo = [aviso.texto, aviso.detalle ?? contexto].filter(Boolean).join(" · ");
  return (
    <li className="ds-notif-item" data-aviso={aviso.id} data-fila-compacta="">
      <button
        type="button"
        title={completo}
        className={`flex min-h-9 w-full cursor-pointer items-center gap-2 px-3.5 py-1.5 text-left text-13 hover:bg-primary/10 ${
          aviso.leida ? "" : "bg-primary/5"
        }`}
        onClick={onIr}
      >
        <CirculoAviso tipo={tipoDeAviso(aviso)} tamano="sm" />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-semibold text-app-strong" data-titulo-aviso="">
            {aviso.texto}
          </span>
          {contexto && <span className="text-xs text-ayuda"> · {contexto}</span>}
          {!aviso.leida && <span className="sr-only"> (sin leer)</span>}
        </span>
        {aviso.eventos > 1 && (
          <span
            className="shrink-0 rounded-badge border border-neutro-borde bg-neutro-fondo px-1.5 text-xs font-bold text-ayuda"
            title={`${aviso.eventos} eventos de esta jornada`}
            data-eventos=""
          >
            ×{aviso.eventos}
          </span>
        )}
        <span className="shrink-0 whitespace-nowrap text-xs text-ayuda">{tiempoCorto(aviso.creadaEn, ahora)}</span>
        {!aviso.leida && <PuntoSinLeer />}
      </button>
    </li>
  );
};

const NotificationsPopover: FC<NotificationsPopoverProps> = ({
  panel,
  onIr,
  onMarcarLeidos,
  onVerTodas,
  reportesListos = null,
  onIrReportes,
  ahora: ahoraFijo,
}) => {
  const [pestana, setPestana] = useState<"todas" | "sinLeer">("todas");
  const [anterioresAbierto, setAnterioresAbierto] = useState(false);
  const [ahoraAlAbrir] = useState(() => new Date());
  const ahora = ahoraFijo ?? ahoraAlAbrir;
  const soloSinLeer = pestana === "sinLeer";
  const filtrar = (avisos: AvisoCampana[]) => (soloSinLeer ? avisos.filter((aviso) => !aviso.leida) : avisos);

  const atencion = filtrar(panel.atencion);
  const hoy = filtrar(panel.hoy);
  const anteriores = filtrar(panel.anteriores.items);
  const totalAnteriores = soloSinLeer ? panel.anteriores.sinLeer : panel.anteriores.total;
  const conReportes = reportesListos !== null && reportesListos > 0;
  const filasHoy = hoy.length + (conReportes ? 1 : 0);
  const vacio = atencion.length === 0 && filasHoy === 0 && totalAnteriores === 0;
  const sinPendientes = panel.sinLeer === 0;

  return (
    <>
      <li
        className="flex shrink-0 items-center gap-3 border-b border-[var(--app-line)] px-4 py-3"
        data-encabezado-campana=""
      >
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="ds-capa-kicker" role="heading" aria-level={2}>
            Notificaciones
          </span>
          <span className="mt-0.5 text-base font-bold text-secondary">{textoNuevas(panel.sinLeer)}</span>
        </div>
        <button
          type="button"
          aria-disabled={sinPendientes || undefined}
          title={sinPendientes ? MOTIVO_SIN_PENDIENTES : undefined}
          onClick={(evento) => {
            // Apagado, como `Boton`: el clic se descarta y el panel sigue abierto.
            if (sinPendientes) {
              evento.stopPropagation();
              return;
            }
            onMarcarLeidos();
          }}
          className={`${CLASE_FANTASMA} ${
            sinPendientes ? "cursor-not-allowed text-app-disabled" : "cursor-pointer text-primary hover:bg-primary/10"
          }`}
        >
          Marcar todas como leídas
        </button>
      </li>
      <li
        role="group"
        aria-label="Filtrar notificaciones"
        className="flex shrink-0 items-center gap-1.5 px-4 py-2.5"
        data-pestanas-campana=""
      >
        {(
          [
            ["todas", "Todas"],
            ["sinLeer", `Sin leer (${panel.sinLeer})`],
          ] as const
        ).map(([valor, rotulo]) => (
          <button
            key={valor}
            type="button"
            aria-pressed={pestana === valor}
            onClick={sinCerrar(() => setPestana(valor))}
            className={`h-6.5 cursor-pointer rounded-badge border px-3 text-xs font-semibold ${
              pestana === valor
                ? "border-secondary bg-secondary text-secondary-content"
                : "border-neutro-borde bg-base-100 text-app-strong"
            }`}
          >
            {rotulo}
          </button>
        ))}
      </li>

      {/* La lista es lo único que se desplaza: la cabecera, las pestañas y el pie quedan fijos. */}
      <li className="ds-notif-cuerpo flex-1" data-cuerpo-campana="">
        <ul className="flex flex-col">
          {vacio && (
            <li className="flex flex-col items-center gap-1 px-3.5 py-8.5 text-center" data-campana-vacia="">
              <span className="text-xl text-exito-texto" aria-hidden="true">
                ✓
              </span>
              <strong className="text-sm font-bold text-app-strong">Está al día</strong>
              <span className="text-xs text-ayuda">No tiene notificaciones sin leer</span>
            </li>
          )}

          {atencion.length > 0 && (
            <li className="flex flex-col">
              <TituloGrupo texto="Requiere su atención" cantidad={atencion.length} id="atencion" />
              <ul className="flex flex-col">
                {atencion.map((aviso) => (
                  <TarjetaAtencion key={aviso.id} aviso={aviso} ahora={ahora} onIr={() => onIr(aviso)} />
                ))}
              </ul>
            </li>
          )}

          {filasHoy > 0 && (
            <li className="flex flex-col">
              <TituloGrupo texto="Hoy" cantidad={filasHoy} id="hoy" />
              <ul className="flex flex-col">
                {conReportes && (
                  <li className="ds-notif-item" data-aviso-reportes="">
                    <button
                      type="button"
                      className="flex min-h-9 w-full cursor-pointer items-center gap-2 bg-primary/5 px-3.5 py-1.5 text-left text-13 hover:bg-primary/10"
                      onClick={onIrReportes}
                    >
                      <CirculoAviso tipo="reporte" tamano="sm" />
                      <span className="min-w-0 flex-1 truncate font-semibold text-app-strong">
                        Reportes listos: {reportesListos} sin ver
                      </span>
                      <PuntoSinLeer />
                    </button>
                  </li>
                )}
                {hoy.map((aviso) => (
                  <FilaCompacta key={aviso.id} aviso={aviso} ahora={ahora} onIr={() => onIr(aviso)} />
                ))}
              </ul>
            </li>
          )}

          {totalAnteriores > 0 && (
            <li className="flex flex-col" data-seccion-campana="anteriores">
              <button
                type="button"
                aria-expanded={anterioresAbierto}
                onClick={sinCerrar(() => setAnterioresAbierto((abierto) => !abierto))}
                className="ds-notif-item flex w-full cursor-pointer items-center gap-2 px-3.5 py-2.5 text-left text-13 text-app-strong hover:bg-primary/10"
                data-acordeon-anteriores=""
              >
                <span className="flex" aria-hidden="true">
                  {anteriores.slice(0, 3).map((aviso, indice) => (
                    <CirculoAviso
                      key={aviso.id}
                      tipo={tipoDeAviso(aviso)}
                      tamano="sm"
                      className={indice > 0 ? "-ml-1.5 border-2 border-base-100" : "border-2 border-base-100"}
                    />
                  ))}
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="font-bold">Anteriores</strong> · {totalAnteriores}{" "}
                  <span className="text-xs text-ayuda">· {resumenAnteriores(panel.anteriores.sinLeer)}</span>
                </span>
                <span className="text-xs text-ayuda" aria-hidden="true">
                  {anterioresAbierto ? "▲" : "▼"}
                </span>
              </button>
              {anterioresAbierto && (
                <ul className="flex flex-col" aria-label="Notificaciones anteriores">
                  {anteriores.map((aviso) => (
                    <FilaCompacta key={aviso.id} aviso={aviso} ahora={ahora} onIr={() => onIr(aviso)} />
                  ))}
                </ul>
              )}
            </li>
          )}

          {panel.masEnVerTodas > 0 && (
            <li className="ds-notif-item px-3.5 py-2 text-center" data-mas-en-ver-todas="">
              <button type="button" className="cursor-pointer text-xs text-ayuda hover:text-app-strong" onClick={onVerTodas}>
                +{panel.masEnVerTodas} más en «Ver todas»
              </button>
            </li>
          )}
        </ul>
      </li>

      <li
        className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--app-line)] px-4 py-2.5"
        data-pie-campana=""
      >
        <span className="text-xs text-ayuda">Últimos 7 días</span>
        <button
          type="button"
          className={`${CLASE_FANTASMA} cursor-pointer text-primary hover:bg-primary/10`}
          onClick={onVerTodas}
        >
          Ver todas →
        </button>
      </li>
    </>
  );
};

export default NotificationsPopover;

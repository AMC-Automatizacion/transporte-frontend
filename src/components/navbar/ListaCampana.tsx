/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: ListaCampana.tsx
 * Responsabilidad: El panel de la campana: encabezado, pestañas «Todas» / «Sin leer», las secciones
 *   «Requiere su atención», «Hoy» y «Anteriores», el aviso de los reportes listos y el pie con «Ver
 *   todas».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Reemplaza a `AlertList`, que pintaba una lista vacía con prioridades que nadie emitía. Desde el
 * 2026-11-13 es la única campana: también lleva los reportes listos de quien los tiene.
 *
 * PANEL COMPACTO (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md` §3,
 * `docs/Prototipo_Notificaciones_Compacto.html`, vista «Después · alto máximo»). El panel NO crece con
 * la cantidad: 400 px de ancho y alto máximo `min(520px, 100vh − 120px)` (lo pone la barra con
 * `altoMaximo` de `SubMenuDropdown`). El encabezado, las pestañas y el pie quedan fijos; solo el cuerpo
 * se desplaza, con scrollbar fino y los títulos de sección fijos arriba (`sticky`). El servidor entrega
 * las secciones ya armadas y como mucho 15 filas:
 *   · «REQUIERE SU ATENCIÓN (N)»: la ÚNICA con tarjeta completa —círculo de 30 px, título, «detalle ·
 *     tiempo», etiqueta naranja «Corregir y reenviar» / «Pendiente de revisión» y punto azul—;
 *   · «HOY (N)»: filas de una línea (36 px): círculo de 22 px · título · «dd/mm · depto» · «×N» si la
 *     jornada tuvo varios eventos · hora corta. El texto largo se corta con «…» y el `title` lo dice
 *     entero. Los reportes listos son la primera fila (⬇);
 *   · «Anteriores»: acordeón cerrado con tres íconos apilados, «Anteriores · N · todas resueltas o
 *     leídas» y chevron; abierto, las mismas filas compactas;
 *   · «+N más en «Ver todas»» si el servidor dejó filas fuera.
 * Vacío: «✓ Está al día · No tiene notificaciones sin leer». El clic en una fila o tarjeta marca leído
 * ESE aviso y abre la Jornada del Día de esa fecha con el Historial.
 *
 * Los enlaces del panel («Marcar todas», «Ver todas») son `<button>` con aspecto de texto: `Boton` en
 * variante `enlace` es un control de 32 px subrayado, y aquí van en línea a 12 px.
 *
 * El menú (`SubMenuDropdown`, variante `panel`) se cierra con cualquier clic dentro. Las pestañas, el
 * acordeón y el enlace apagado no deben cerrarlo: detienen la propagación del clic.
 */

import { useState, type FC, type MouseEvent } from "react";

import CirculoAviso from "./CirculoAviso.tsx";
import type { AvisoCampana, PanelCampana } from "../../interfaces/Aprobacion.ts";
import {
  contextoDeFila,
  etiquetaDeAtencion,
  resumenAnteriores,
  tiempoCorto,
  tiempoRelativo,
} from "../../utils/campana.util.ts";
import { tipoDeAviso } from "../../utils/iconoEvento.util.ts";

type ListaCampanaProps = {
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

/** Los enlaces de texto del panel: 12 px, semibold, sin subrayado. */
const CLASE_ENLACE = "shrink-0 text-xs font-semibold";

/** El título de cada sección: fijo arriba mientras su sección se ve. */
const CLASE_SECCION =
  "sticky top-0 z-10 flex items-center gap-1.5 border-b border-base-200 bg-base-100 px-3.5 py-2 text-11 font-bold uppercase tracking-[0.12em] text-ayuda";

/** Para los controles que actúan dentro del panel sin cerrarlo. */
const sinCerrar =
  (accion: () => void) =>
  (evento: MouseEvent<HTMLButtonElement>): void => {
    evento.stopPropagation();
    accion();
  };

/** El punto azul de lo no leído; el texto lo dice para el lector de pantalla. */
const PuntoSinLeer: FC = () => (
  <span className="size-2 shrink-0 rounded-badge bg-primary" aria-hidden="true" data-sin-leer="" />
);

/** «REQUIERE SU ATENCIÓN (2)»: el título y su cantidad. */
const TituloSeccion: FC<{ texto: string; cantidad: number; id: string }> = ({ texto, cantidad, id }) => (
  <span className={CLASE_SECCION} data-seccion-campana={id}>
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
  <li className="border-b border-base-200" data-aviso={aviso.id} data-tarjeta-atencion="">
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
            className="mt-1 inline-block rounded-badge border border-aviso-borde bg-aviso-fondo px-1.75 py-px text-11 font-bold text-aviso-texto"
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

/** La fila compacta de una línea (36 px). */
const FilaCompacta: FC<{ aviso: AvisoCampana; ahora: Date; onIr: () => void }> = ({ aviso, ahora, onIr }) => {
  const contexto = contextoDeFila(aviso);
  const completo = [aviso.texto, aviso.detalle ?? contexto].filter(Boolean).join(" · ");
  return (
    <li className="border-b border-base-200" data-aviso={aviso.id} data-fila-compacta="">
      <button
        type="button"
        title={completo}
        className={`flex min-h-9 w-full cursor-pointer items-center gap-2 px-3.5 py-1.5 text-left text-xs hover:bg-primary/10 ${
          aviso.leida ? "" : "bg-primary/5"
        }`}
        onClick={onIr}
      >
        <CirculoAviso tipo={tipoDeAviso(aviso)} tamano="sm" />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-semibold text-app-strong" data-titulo-aviso="">
            {aviso.texto}
          </span>
          {contexto && <span className="text-ayuda"> · {contexto}</span>}
          {!aviso.leida && <span className="sr-only"> (sin leer)</span>}
        </span>
        {aviso.eventos > 1 && (
          <span
            className="shrink-0 rounded-badge border border-neutro-borde bg-neutro-fondo px-1.5 text-11 font-bold text-ayuda"
            title={`${aviso.eventos} eventos de esta jornada`}
            data-eventos=""
          >
            ×{aviso.eventos}
          </span>
        )}
        <span className="shrink-0 whitespace-nowrap text-11 text-ayuda">{tiempoCorto(aviso.creadaEn, ahora)}</span>
        {!aviso.leida && <PuntoSinLeer />}
      </button>
    </li>
  );
};

const ListaCampana: FC<ListaCampanaProps> = ({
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
      <li className="flex shrink-0 items-center gap-2 px-3.5 pt-3 pb-2" data-encabezado-campana="">
        <span className="flex-1 text-base font-bold text-app-strong" role="heading" aria-level={2}>
          Notificaciones
        </span>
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
          className={`${CLASE_ENLACE} ${
            sinPendientes ? "cursor-not-allowed text-app-disabled" : "cursor-pointer text-primary"
          }`}
        >
          Marcar todas como leídas
        </button>
      </li>
      <li
        role="group"
        aria-label="Filtrar notificaciones"
        className="flex shrink-0 items-center gap-1.5 border-b border-base-200 px-3.5 pb-2.5"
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

      {/* El cuerpo es lo único que se desplaza: el encabezado, las pestañas y el pie quedan fijos. */}
      <li className="app-alert-panel-body min-h-0 flex-1 overflow-y-auto" data-cuerpo-campana="">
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
              <TituloSeccion texto="Requiere su atención" cantidad={atencion.length} id="atencion" />
              <ul className="flex flex-col">
                {atencion.map((aviso) => (
                  <TarjetaAtencion key={aviso.id} aviso={aviso} ahora={ahora} onIr={() => onIr(aviso)} />
                ))}
              </ul>
            </li>
          )}

          {filasHoy > 0 && (
            <li className="flex flex-col">
              <TituloSeccion texto="Hoy" cantidad={filasHoy} id="hoy" />
              <ul className="flex flex-col">
                {conReportes && (
                  <li className="border-b border-base-200" data-aviso-reportes="">
                    <button
                      type="button"
                      className="flex min-h-9 w-full cursor-pointer items-center gap-2 bg-primary/5 px-3.5 py-1.5 text-left text-xs hover:bg-primary/10"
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
                className="flex w-full cursor-pointer items-center gap-2 border-b border-base-200 px-3.5 py-2.5 text-left text-13 text-app-strong hover:bg-primary/10"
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
                <span className="text-11 text-ayuda" aria-hidden="true">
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
            <li className="border-b border-base-200 px-3.5 py-2 text-center" data-mas-en-ver-todas="">
              <button type="button" className="cursor-pointer text-xs text-ayuda hover:text-app-strong" onClick={onVerTodas}>
                +{panel.masEnVerTodas} más en «Ver todas»
              </button>
            </li>
          )}
        </ul>
      </li>

      <li
        className="flex shrink-0 items-center justify-between gap-2 border-t border-base-200 px-3.5 py-2.5"
        data-pie-campana=""
      >
        <span className="text-xs text-ayuda">Últimos 7 días</span>
        <button type="button" className={`${CLASE_ENLACE} cursor-pointer text-primary`} onClick={onVerTodas}>
          Ver todas →
        </button>
      </li>
    </>
  );
};

export default ListaCampana;

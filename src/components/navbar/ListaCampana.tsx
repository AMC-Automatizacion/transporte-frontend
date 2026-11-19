/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: ListaCampana.tsx
 * Responsabilidad: El panel de la campana: encabezado, pestañas «Todas» / «Sin leer», los avisos por
 *   día con su icono, su etiqueta y su tiempo relativo, sus anteriores plegados, el aviso de los
 *   reportes listos y el pie con «Ver todas».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Reemplaza a `AlertList`, que pintaba una lista vacía con prioridades que nadie emitía. Desde el
 * 2026-11-13 es la única campana: también lleva los reportes listos de quien los tiene.
 *
 * ENTREGA UNIFICADA (2026-11-19, plan §7, prototipo «flujo completo»): pestañas, grupos «HOY»,
 * «AYER» y «ANTERIORES», icono circular por tipo, tiempo relativo y «(sin leer)» para el lector de
 * pantalla (regla 6). El clic marca leído ESE aviso y abre el Historial de su jornada.
 *
 * CICLO DE VIDA (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md` §6):
 * «Sin leer (N)» sigue el `sinLeer` del servidor (D3); bajo un aviso con `anteriores`, «▸ N
 * anteriores de esta jornada» despliega los obsoletos. Es un botón HERMANO del aviso (no anidado):
 * desplegar no marca leído ni navega.
 *
 * PROTOTIPO «NOTIFICACIONES · OPERATIVOS» (2026-11-19, plan
 * `transporte-backend/docs/PLAN-notificaciones-prototipo-operativos.md` §3, A1–A11). Se pinta como la
 * vista «Después · propuesto» de `docs/Prototipo_Notificaciones_Operativos.html`:
 *   · encabezado en una fila: «Notificaciones» y, a la derecha, «Marcar todas como leídas» como
 *     enlace sin subrayado, APAGADO (no oculto) sin nada sin leer, con `aria-disabled` y el motivo;
 *   · pestañas como pastillas de 26 px en una fila;
 *   · cada aviso: círculo de 30 px, título (negrita sin leer, 600 leída), «detalle · tiempo» y la
 *     etiqueta de `etiquetaDelAviso`; sin leer, fondo azul suave y punto azul de 8 px;
 *   · vacío en las dos pestañas: «Está al día» / «No tiene jornadas pendientes de revisar.»;
 *   · pie «Últimos 7 días» y «Ver todas →» (ya no cuenta las más antiguas).
 * El encabezado, las pestañas y el pie quedan fijos; solo la lista se desplaza. Las medidas caen en la
 * escala del sistema de diseño (`styles/escalaDiseno.spec.ts`): 13 px el título del aviso, 12 el
 * detalle y 11 la etiqueta.
 *
 * Los enlaces del panel («Marcar todas», «N anteriores», «Ver todas») son `<button>` con aspecto de
 * texto: `Boton` en variante `enlace` es un control de 32 px subrayado, y aquí van en línea a 12 px.
 *
 * El menú (`SubMenuDropdown`, variante `panel`) se cierra con cualquier clic dentro. Las pestañas, «N
 * anteriores» y el enlace apagado no deben cerrarlo: detienen la propagación del clic.
 */

import { useState, type FC, type MouseEvent } from "react";

import CirculoAviso from "./CirculoAviso.tsx";
import type { AvisoCampana } from "../../interfaces/Aprobacion.ts";
import {
  avisosPorDia,
  etiquetaDelAviso,
  textoAnteriores,
  tiempoRelativo,
  type EtiquetaAviso,
} from "../../utils/campana.util.ts";
import { ICONO_EVENTO, tipoDeAviso } from "../../utils/iconoEvento.util.ts";

type ListaCampanaProps = {
  avisos: AvisoCampana[];
  /** Sin leer de los últimos 7 días, según el servidor. */
  sinLeer: number;
  /** El clic en un aviso: la barra lo marca leído y abre su jornada. */
  onIr: (aviso: AvisoCampana) => void;
  onMarcarLeidos: () => void;
  /** «Ver todas →»: abre «Todas las notificaciones». */
  onVerTodas: () => void;
  /** Reportes listos sin ver; `null` (o ausente) si la cuenta no tiene reportes. */
  reportesListos?: number | null;
  onIrReportes?: () => void;
  /** El momento con que se dicen los tiempos (las pruebas lo fijan). */
  ahora?: Date;
};

/** El motivo de «Marcar todas como leídas» apagado. */
const MOTIVO_SIN_PENDIENTES = "No tiene notificaciones sin leer";

/** La etiqueta en línea de cada familia: fondo, borde y texto tenues de la paleta de estados. */
const CLASES_ETIQUETA: Record<EtiquetaAviso["familia"], string> = {
  neutro: "border-neutro-borde bg-neutro-fondo text-ayuda",
  exito: "border-exito-borde bg-exito-fondo text-exito-texto",
  info: "border-info-borde bg-info-fondo text-info-texto",
};

/** Los enlaces de texto del panel: 12 px, semibold, sin subrayado. */
const CLASE_ENLACE = "shrink-0 text-xs font-semibold";

/** Para los controles que actúan dentro del panel sin cerrarlo. */
const sinCerrar =
  (accion: () => void) =>
  (evento: MouseEvent<HTMLButtonElement>): void => {
    evento.stopPropagation();
    accion();
  };

const ListaCampana: FC<ListaCampanaProps> = ({
  avisos,
  sinLeer,
  onIr,
  onMarcarLeidos,
  onVerTodas,
  reportesListos = null,
  onIrReportes,
  ahora: ahoraFijo,
}) => {
  const [pestana, setPestana] = useState<"todas" | "sinLeer">("todas");
  const [desplegados, setDesplegados] = useState<ReadonlySet<number>>(() => new Set());
  const [ahoraAlAbrir] = useState(() => new Date());
  const ahora = ahoraFijo ?? ahoraAlAbrir;
  const visibles = pestana === "todas" ? avisos : avisos.filter((aviso) => !aviso.leida);
  const grupos = avisosPorDia(visibles, ahora);
  const conReportes = reportesListos !== null && reportesListos > 0;
  const sinPendientes = sinLeer === 0;

  const alternar = (id: number) =>
    setDesplegados((actuales) => {
      const siguientes = new Set(actuales);
      if (siguientes.has(id)) siguientes.delete(id);
      else siguientes.add(id);
      return siguientes;
    });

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
            ["sinLeer", `Sin leer (${sinLeer})`],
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

      {/* La lista es lo único que se desplaza: el encabezado, las pestañas y el pie quedan fijos. */}
      <li className="min-h-0 flex-1 overflow-y-auto" data-cuerpo-campana="">
        <ul className="flex flex-col">
          {conReportes && (
            <li className="border-b border-base-200" data-aviso-reportes="">
              <button
                type="button"
                className="flex w-full cursor-pointer items-start gap-2.5 bg-primary/5 px-3.5 py-2.5 text-left hover:bg-primary/10"
                onClick={onIrReportes}
              >
                <CirculoAviso tipo="reporte" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <strong className="text-13 leading-tight font-bold text-app-strong">
                    Reportes listos: {reportesListos} sin ver
                  </strong>
                  <span className="mt-0.5 text-xs text-ayuda">Centro de descargas</span>
                </span>
              </button>
            </li>
          )}

          {grupos.length === 0 && !conReportes && (
            <li className="flex flex-col items-center gap-1 px-3.5 py-8.5 text-center" data-campana-vacia="">
              <span className="text-xl text-exito-texto" aria-hidden="true">
                ✓
              </span>
              <strong className="text-sm font-bold text-app-strong">Está al día</strong>
              <span className="text-xs text-ayuda">No tiene jornadas pendientes de revisar.</span>
            </li>
          )}

          {grupos.map((grupo) => (
            <li key={grupo.dia} className="flex flex-col">
              <span
                className="border-b border-base-200 bg-base-200/50 px-3.5 pt-2.25 pb-1 text-11 font-bold uppercase tracking-[0.12em] text-ayuda"
                data-dia-campana={grupo.dia}
              >
                {grupo.dia}
              </span>
              <ul className="flex flex-col">
                {grupo.avisos.map((aviso) => {
                  const anteriores = aviso.anteriores;
                  const conAnteriores = anteriores.length > 0;
                  const desplegado = desplegados.has(aviso.id);
                  const idLista = `anteriores-aviso-${aviso.id}`;
                  const etiqueta = etiquetaDelAviso(aviso);
                  return (
                    <li
                      key={aviso.id}
                      className={`flex flex-col border-b border-base-200 hover:bg-primary/5 ${
                        aviso.leida ? "" : "bg-primary/5"
                      } ${conAnteriores ? "pb-2.5" : ""}`}
                      data-aviso={aviso.id}
                    >
                      <button
                        type="button"
                        className={`flex w-full cursor-pointer items-start gap-2.5 px-3.5 pt-2.5 text-left ${
                          conAnteriores ? "" : "pb-2.5"
                        }`}
                        onClick={() => onIr(aviso)}
                      >
                        <CirculoAviso tipo={tipoDeAviso(aviso)} />
                        <span className="flex min-w-0 flex-1 flex-col items-start">
                          <strong
                            className={`text-13 leading-tight text-app-strong ${
                              aviso.leida ? "font-semibold" : "font-bold"
                            }`}
                            data-titulo-aviso=""
                          >
                            {aviso.texto}
                            {!aviso.leida && <span className="sr-only"> (sin leer)</span>}
                          </strong>
                          <span className="mt-0.5 text-xs text-ayuda">
                            {[aviso.detalle, tiempoRelativo(aviso.creadaEn, ahora)]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                          {etiqueta && (
                            <span
                              className={`mt-1 inline-block rounded-badge border px-1.75 py-px text-11 font-bold ${CLASES_ETIQUETA[etiqueta.familia]}`}
                              data-etiqueta-aviso={etiqueta.familia}
                            >
                              {etiqueta.texto}
                            </span>
                          )}
                        </span>
                        {/* El punto azul de lo no leído; el texto lo dice para el lector de pantalla. */}
                        {!aviso.leida && (
                          <span
                            className="mt-1.5 size-2 shrink-0 rounded-badge bg-primary"
                            aria-hidden="true"
                            data-sin-leer=""
                          />
                        )}
                      </button>
                      {conAnteriores && (
                        <button
                          type="button"
                          aria-expanded={desplegado}
                          aria-controls={desplegado ? idLista : undefined}
                          onClick={sinCerrar(() => alternar(aviso.id))}
                          className={`${CLASE_ENLACE} mt-1 ml-13.5 cursor-pointer self-start text-ayuda hover:text-app-strong`}
                          data-anteriores={aviso.id}
                        >
                          {textoAnteriores(anteriores.length, desplegado)}
                        </button>
                      )}
                      {conAnteriores && desplegado && (
                        <ul
                          id={idLista}
                          aria-label="Anteriores de esta jornada"
                          className="mt-1 mr-3.5 ml-13.5 flex flex-col border-l-2 border-base-300 pl-2"
                        >
                          {anteriores.map((anterior) => {
                            const tipo = tipoDeAviso(anterior);
                            return (
                              <li
                                key={anterior.id}
                                className="flex items-start gap-1 py-0.5 text-xs text-ayuda"
                                data-anterior={anterior.id}
                              >
                                <span aria-hidden="true" data-tipo-aviso={tipo}>
                                  {ICONO_EVENTO[tipo].simbolo}
                                </span>
                                <span>
                                  {anterior.texto} · {tiempoRelativo(anterior.creadaEn, ahora)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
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

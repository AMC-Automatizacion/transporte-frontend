/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: TodasLasNotificaciones.tsx
 * Responsabilidad: El cajón «Todas las notificaciones»: lo que conserva la retención, por semana, una
 *   fila por jornada + departamento con sus eventos (×N) y su estado, con filtros y de 50 en 50.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * CICLO DE VIDA (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md` §6).
 * Lo abre «Ver todas →» del panel de la campana. Es una consulta: `Drawer` `md` (640, el 100 %
 * en móvil) en modo lectura, con la cabecera blanca del cajón del DS y [Cerrar] en el pie. El
 * velo, Escape y el aspa cierran; el foco va al aspa y vuelve a la campana al cerrar.
 *
 * PANEL COMPACTO (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md`
 * §2.4 y F12):
 *   · el servidor entrega la página repartida en semanas ISO; la semana en curso abre desplegada y las
 *     anteriores plegadas («Semana 47 · 16–22 nov», `tituloDeSemana`);
 *   · una fila por jornada + departamento: círculo, título y detalle, «×N» si tuvo varios eventos,
 *     tiempo relativo y el estado (Sin leer, Leída, Resuelta, Obsoleta);
 *   · filtros: tipo, departamento, estado y fecha de la jornada. Cambiar uno vuelve a la página 1;
 *   · el subtítulo dice cuántos días se conservan (`retencionDias` del servidor, siembra 30).
 * Aquí no se marca nada como leído: el clic en el aviso sigue siendo del panel.
 *
 * ENTREGA 3a DEL DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Drawer`, filtros con `Field` +
 * `Select`/`Input`, cada semana plegable con su tabla en `TableShell`, `Skeleton` mientras carga,
 * `EmptyState` sin avisos y `Badge` para el estado. Los textos y la conducta no cambian.
 */

import { useEffect, useState, type FC } from "react";

import CirculoAviso from "./CirculoAviso.tsx";
import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Drawer from "../ui/Drawer.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Field from "../ui/Field.tsx";
import Input from "../ui/Input.tsx";
import Select from "../ui/Select.tsx";
import Skeleton from "../ui/Skeleton.tsx";
import { TableShell } from "../ui/Table.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type {
  EstadoCampana,
  FiltrosCampana,
  PaginaCampana,
  TipoAviso,
} from "../../interfaces/Aprobacion.ts";
import { CampanaService } from "../../services/campana.service.ts";
import {
  CHIP_ESTADO_AVISO,
  estadoDelAviso,
  lunesDeLaSemana,
  tiempoRelativo,
  tituloDeSemana,
} from "../../utils/campana.util.ts";
import { tipoDeAviso } from "../../utils/iconoEvento.util.ts";

/** El texto para el funcionario si la página no llega (el detalle técnico no le sirve aquí). */
const MENSAJE_ERROR_TODAS = "No se pudieron cargar las notificaciones. Intente de nuevo.";

/** Los tipos por los que se filtra, en palabras. */
const NOMBRE_TIPO: Record<TipoAviso, string> = {
  ENVIO: "Envío o reenvío",
  RETIRO: "Retiro del envío",
  APROBADO: "Aprobada",
  DEVUELTO: "Devuelta",
  REABIERTO: "Reabierta",
  PARCIAL: "Aprobación parcial",
  CAMBIO: "Cambio posterior",
  SIN_TRANSPORTE: "Sin transporte de la DAF",
};

/** Los departamentos con avisos de la Jornada. */
const DEPARTAMENTOS: { valor: RolDepartamental; nombre: string }[] = [
  { valor: "DMIP_OPERATIVOS", nombre: "DMIP · Unidad de Operativos" },
  { valor: "DMIP_INSPECCIONES", nombre: "DMIP · Inspecciones Técnicas y Generales" },
  { valor: "DMIT_INSTRUCTOR", nombre: "DMIT · Instrucción" },
];

type TodasLasNotificacionesProps = {
  abierto: boolean;
  onCerrar: () => void;
  /** El nombre de la sesión, para el subtítulo (la barra lo toma de `useUser`). */
  nombreUsuario?: string;
  /** El momento con que se dicen los tiempos (las pruebas lo fijan). */
  ahora?: Date;
};

/** Lo que se pidió: la página y sus filtros (la clave de la respuesta). */
type Pedido = { pagina: number; filtros: FiltrosCampana };

/** El resultado de pedir una página: la página o el fallo, con lo que se pidió. */
type Carga = { pedido: Pedido; datos: PaginaCampana | null; error: boolean };

const TodasLasNotificaciones: FC<TodasLasNotificacionesProps> = ({
  abierto,
  onCerrar,
  nombreUsuario,
  ahora: ahoraFijo,
}) => {
  const [pedido, setPedido] = useState<Pedido>({ pagina: 1, filtros: {} });
  const [carga, setCarga] = useState<Carga | null>(null);
  /** Las semanas desplegadas; `null` = la de por omisión (la semana en curso). */
  const [abiertas, setAbiertas] = useState<ReadonlySet<string> | null>(null);
  const [ahoraAlAbrir] = useState(() => new Date());
  const ahora = ahoraFijo ?? ahoraAlAbrir;
  const semanaActual = lunesDeLaSemana(ahora);

  useEffect(() => {
    if (!abierto) return;
    // La barra lo monta en cada apertura: el estado nace vacío y no hay que reponerlo aquí.
    let vigente = true;
    CampanaService.todas(pedido.pagina, pedido.filtros)
      .then((datos) => {
        if (vigente) setCarga({ pedido, datos, error: false });
      })
      .catch(() => {
        if (vigente) setCarga({ pedido, datos: null, error: true });
      });
    return () => {
      vigente = false;
    };
  }, [abierto, pedido]);

  // Mientras llega lo pedido se dice «Cargando…»: no se muestra lo anterior como si fuera esto.
  const actual = carga?.pedido === pedido ? carga : null;
  const datos = actual?.datos ?? null;
  const paginas = Math.max(1, datos?.paginas ?? 1);
  const conFiltros = Object.values(pedido.filtros).some(Boolean);
  const retencion = datos?.retencionDias ?? 30;

  const filtrar = (cambio: FiltrosCampana) =>
    setPedido((anterior) => ({ pagina: 1, filtros: { ...anterior.filtros, ...cambio } }));
  const irAPagina = (pagina: number) => setPedido((anterior) => ({ ...anterior, pagina }));
  const estaAbierta = (desde: string) => (abiertas ? abiertas.has(desde) : desde === semanaActual);
  const alternar = (desde: string) =>
    setAbiertas((anteriores) => {
      const siguientes = new Set(anteriores ?? [semanaActual]);
      if (siguientes.has(desde)) siguientes.delete(desde);
      else siguientes.add(desde);
      return siguientes;
    });

  const resumen = datos
    ? `${datos.total} ${datos.total === 1 ? "jornada" : "jornadas"} · página ${datos.pagina} de ${paginas}`
    : null;
  const conservan = `se conservan ${retencion} días`;

  return (
    <Drawer
      abierto={abierto}
      titulo="Todas las notificaciones"
      subtitulo={nombreUsuario ? `${nombreUsuario} · ${conservan}` : `Se conservan ${retencion} días`}
      ancho="md"
      modo="lectura"
      onCerrar={onCerrar}
      extraPie={resumen && <span className="text-13" data-resumen-todas="">{resumen}</span>}
      accionesPie={
        <>
          <Button
            variante="outline"
            onClick={() => irAPagina(pedido.pagina - 1)}
            motivoDeshabilitado={pedido.pagina <= 1 ? "Está en la primera página" : null}
          >
            Anterior
          </Button>
          <Button
            variante="outline"
            onClick={() => irAPagina(pedido.pagina + 1)}
            motivoDeshabilitado={!datos || pedido.pagina >= paginas ? "Está en la última página" : null}
          >
            Siguiente
          </Button>
        </>
      }
    >
      <div role="group" aria-label="Filtros" className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2" data-filtros-todas="">
        <Field etiqueta="Tipo">
          <Select
            compacto
            value={pedido.filtros.tipo ?? ""}
            onChange={(evento) => filtrar({ tipo: (evento.target.value || undefined) as TipoAviso | undefined })}
          >
            <option value="">Todos</option>
            {(Object.keys(NOMBRE_TIPO) as TipoAviso[]).map((tipo) => (
              <option key={tipo} value={tipo}>
                {NOMBRE_TIPO[tipo]}
              </option>
            ))}
          </Select>
        </Field>
        <Field etiqueta="Departamento">
          <Select
            compacto
            value={pedido.filtros.departamento ?? ""}
            onChange={(evento) =>
              filtrar({ departamento: (evento.target.value || undefined) as RolDepartamental | undefined })
            }
          >
            <option value="">Todos</option>
            {DEPARTAMENTOS.map((departamento) => (
              <option key={departamento.valor} value={departamento.valor}>
                {departamento.nombre}
              </option>
            ))}
          </Select>
        </Field>
        <Field etiqueta="Estado">
          <Select
            compacto
            value={pedido.filtros.estado ?? ""}
            onChange={(evento) =>
              filtrar({ estado: (evento.target.value || undefined) as EstadoCampana | undefined })
            }
          >
            <option value="">Todos</option>
            {(Object.keys(CHIP_ESTADO_AVISO) as EstadoCampana[]).map((estado) => (
              <option key={estado} value={estado}>
                {CHIP_ESTADO_AVISO[estado].texto}
              </option>
            ))}
          </Select>
        </Field>
        <Field etiqueta="Fecha de la jornada">
          <Input
            compacto
            type="date"
            value={pedido.filtros.fechaJornada ?? ""}
            onChange={(evento) => filtrar({ fechaJornada: evento.target.value || undefined })}
          />
        </Field>
      </div>

      {actual?.error && <Alert variante="error">{MENSAJE_ERROR_TODAS}</Alert>}
      {!actual && <Skeleton filas={4} etiqueta="Cargando las notificaciones…" />}
      {datos?.semanas.length === 0 && (
        <EmptyState
          icono="notificaciones"
          titulo={conFiltros ? "No hay notificaciones con estos filtros." : "No tiene notificaciones."}
        />
      )}
      {datos?.semanas.map((semana) => {
        const desplegada = estaAbierta(semana.desde);
        const idLista = `semana-campana-${semana.desde}`;
        return (
          <section key={semana.desde} className="mb-2 overflow-hidden rounded-card border border-base-300" data-semana={semana.numero}>
            <button
              type="button"
              aria-expanded={desplegada}
              aria-controls={desplegada ? idLista : undefined}
              onClick={() => alternar(semana.desde)}
              className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-13 font-bold text-app-strong hover:bg-primary/5"
            >
              <span className="flex-1">{tituloDeSemana(semana)}</span>
              <span className="text-xs font-semibold text-ayuda">
                {semana.items.length} {semana.items.length === 1 ? "jornada" : "jornadas"}
              </span>
              <span className="text-xs text-ayuda" aria-hidden="true">
                {desplegada ? "▲" : "▼"}
              </span>
            </button>
            {desplegada && (
              <div className="border-t border-base-300" id={idLista}>
                <TableShell
                  etiqueta={tituloDeSemana(semana)}
                >
                  <thead>
                    <tr>
                      <th className="w-px">
                        <span className="sr-only">Tipo</span>
                      </th>
                      <th>Notificación</th>
                      <th className="w-px">Fecha</th>
                      <th className="w-px">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {semana.items.map((aviso) => {
                      const chip = CHIP_ESTADO_AVISO[estadoDelAviso(aviso)];
                      return (
                        <tr key={aviso.id} className="align-top" data-fila-aviso={aviso.id}>
                          <td>
                            <CirculoAviso tipo={tipoDeAviso(aviso)} />
                          </td>
                          <td className="whitespace-normal">
                            <strong className="text-app-strong">{aviso.texto}</strong>
                            {aviso.eventos > 1 && (
                              <span
                                className="ml-1.5 rounded-badge border border-neutro-borde bg-neutro-fondo px-1.5 text-xs font-bold text-ayuda"
                                title={`${aviso.eventos} eventos de esta jornada`}
                                data-eventos=""
                              >
                                ×{aviso.eventos}
                              </span>
                            )}
                            {aviso.detalle && <div className="text-xs text-ayuda">{aviso.detalle}</div>}
                          </td>
                          <td className="whitespace-nowrap">{tiempoRelativo(aviso.creadaEn, ahora)}</td>
                          <td className="whitespace-nowrap">
                            <Badge variante={chip.variante}>{chip.texto}</Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </TableShell>
              </div>
            )}
          </section>
        );
      })}
    </Drawer>
  );
};

export default TodasLasNotificaciones;

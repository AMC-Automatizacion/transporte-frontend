/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: TodasLasNotificaciones.tsx
 * Responsabilidad: El cajón «Todas las notificaciones»: todo lo del usuario (90 días), paginado, con
 *   el icono, el título y el detalle, la fecha y el estado de cada aviso.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * CICLO DE VIDA (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md` §6,
 * prototipo «Notificaciones · ciclo»). Lo abre «Ver todas →» del panel de la campana. Es una
 * consulta: `DrawerLateral` `md` (640, el 100 % en móvil) en modo lectura, con la cabecera en
 * degradado del cajón estándar, como el Historial. El velo, Escape y el aspa cierran; el foco va al
 * aspa y vuelve a la campana al cerrar (`usePanelAccesible`).
 *
 * Tabla: (icono) · Notificación (título y detalle) · Fecha (tiempo relativo y «fuera del panel» si
 * pasa de 7 días) · Estado (Sin leer, Leída, Resuelta u Obsoleta, de `estadoDelAviso`). Pide cada
 * página a `GET /campana/todas`; un fallo se dice dentro del cajón y no cierra nada. Aquí no se
 * marca nada como leído: el clic en el aviso sigue siendo del panel.
 *
 * PROTOTIPO «NOTIFICACIONES · OPERATIVOS» (2026-11-19, plan §3 A9): el subtítulo dice de quién son
 * («<nombre de la sesión> · se conservan 90 días»; sin nombre, «Se conservan 90 días») y el icono
 * es el círculo de 30 px del panel.
 */

import { useEffect, useState, type FC } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Boton from "../common/Boton.tsx";
import DrawerLateral from "../common/DrawerLateral.tsx";
import Insignia from "../common/Insignia.tsx";
import CirculoAviso from "./CirculoAviso.tsx";
import type { PaginaCampana } from "../../interfaces/Aprobacion.ts";
import { CampanaService } from "../../services/campana.service.ts";
import {
  CHIP_ESTADO_AVISO,
  estadoDelAviso,
  fueraDelPanel,
  tiempoRelativo,
} from "../../utils/campana.util.ts";
import { tipoDeAviso } from "../../utils/iconoEvento.util.ts";

/** El texto para el funcionario si la página no llega (el detalle técnico no le sirve aquí). */
const MENSAJE_ERROR_TODAS = "No se pudieron cargar las notificaciones. Intente de nuevo.";

type TodasLasNotificacionesProps = {
  abierto: boolean;
  onCerrar: () => void;
  /** El nombre de la sesión, para el subtítulo (la barra lo toma de `useUser`). */
  nombreUsuario?: string;
  /** El momento con que se dicen los tiempos (las pruebas lo fijan). */
  ahora?: Date;
};

/** El resultado de pedir una página: la página o el fallo, con el número que se pidió. */
type Carga = { pagina: number; datos: PaginaCampana | null; error: boolean };

const TodasLasNotificaciones: FC<TodasLasNotificacionesProps> = ({
  abierto,
  onCerrar,
  nombreUsuario,
  ahora: ahoraFijo,
}) => {
  const [pagina, setPagina] = useState(1);
  const [carga, setCarga] = useState<Carga | null>(null);
  const [ahoraAlAbrir] = useState(() => new Date());
  const ahora = ahoraFijo ?? ahoraAlAbrir;

  useEffect(() => {
    if (!abierto) return;
    // La barra lo monta en cada apertura: el estado nace vacío y no hay que reponerlo aquí.
    let vigente = true;
    CampanaService.todas(pagina)
      .then((datos) => {
        if (vigente) setCarga({ pagina, datos, error: false });
      })
      .catch(() => {
        if (vigente) setCarga({ pagina, datos: null, error: true });
      });
    return () => {
      vigente = false;
    };
  }, [abierto, pagina]);

  // Mientras llega la página pedida se dice «Cargando…»: no se muestra la anterior como si fuera esta.
  const actual = carga?.pagina === pagina ? carga : null;
  const datos = actual?.datos ?? null;
  const paginas = Math.max(1, datos?.paginas ?? 1);

  const resumen = datos
    ? `${datos.total} ${datos.total === 1 ? "notificación" : "notificaciones"} · página ${datos.pagina} de ${paginas}`
    : null;

  return (
    <DrawerLateral
      abierto={abierto}
      titulo="Todas las notificaciones"
      subtitulo={nombreUsuario ? `${nombreUsuario} · se conservan 90 días` : "Se conservan 90 días"}
      ancho="md"
      modo="lectura"
      onCerrar={onCerrar}
      extraPie={resumen && <span className="text-13" data-resumen-todas="">{resumen}</span>}
      accionesPie={
        <>
          <Boton
            tamano="lg"
            onClick={() => setPagina((anterior) => anterior - 1)}
            motivoDeshabilitado={pagina <= 1 ? "Está en la primera página" : null}
          >
            Anterior
          </Boton>
          <Boton
            tamano="lg"
            onClick={() => setPagina((anterior) => anterior + 1)}
            motivoDeshabilitado={!datos || pagina >= paginas ? "Está en la última página" : null}
          >
            Siguiente
          </Boton>
        </>
      }
    >
      {actual?.error && <AvisoEnLinea variante="error">{MENSAJE_ERROR_TODAS}</AvisoEnLinea>}
      {!actual && <p className="text-sm text-app-muted">Cargando las notificaciones…</p>}
      {datos?.items.length === 0 && (
        <p className="text-sm text-app-muted">No tiene notificaciones.</p>
      )}
      {datos && datos.items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="table table-sm text-13" aria-label="Todas las notificaciones">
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
              {datos.items.map((aviso) => {
                const chip = CHIP_ESTADO_AVISO[estadoDelAviso(aviso)];
                return (
                  <tr key={aviso.id} className="align-top" data-fila-aviso={aviso.id}>
                    <td>
                      <CirculoAviso tipo={tipoDeAviso(aviso)} />
                    </td>
                    <td>
                      <strong className="text-app-strong">{aviso.texto}</strong>
                      {aviso.detalle && <div className="text-xs text-app-muted">{aviso.detalle}</div>}
                    </td>
                    <td className="whitespace-nowrap">
                      {tiempoRelativo(aviso.creadaEn, ahora)}
                      {fueraDelPanel(aviso.creadaEn, ahora) && (
                        <div className="text-xs text-app-muted">fuera del panel</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <Insignia variante={chip.variante}>{chip.texto}</Insignia>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </DrawerLateral>
  );
};

export default TodasLasNotificaciones;

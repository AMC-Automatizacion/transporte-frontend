/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: PanelAreasFormulario.tsx
 * Responsabilidad: Elegir de qué áreas de personal se nutre un formulario, en una barra plegable.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-27
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * NO ES UN CATÁLOGO DE FILAS, ES UN CONJUNTO. Las opciones son cuatro y fijas: lo que se
 * administra es cuáles admite este formulario, y se guarda el conjunto ENTERO (con altas y bajas
 * sueltas existiría el instante en que el formulario se queda sin ninguna, y el selector de
 * personal de P-01 quedaría vacío sin explicarlo). El servidor exige al menos una y rechaza
 * retirar un área con personal ya asignado, nombrando los operativos (regla 7).
 *
 * BARRA PLEGABLE (rediseño de P-08, 2026-10-12). Se configura una vez y se consulta muchas: por
 * eso arranca PLEGADA y dice en una línea lo que hay («1 de 4 · Unidad de Operativos»). Al
 * desplegar, las áreas son CHIPS que se marcan (✓) o se agregan (+): el signo y el `aria-pressed`
 * dicen el estado, no el color (regla 6). «Cambios sin guardar» aparece en cuanto difiere de lo
 * guardado, y la página lo usa para preguntar antes de cambiar de formulario.
 *
 * LO QUE SE VE ES LA DESCRIPCIÓN, LO QUE VIAJA ES EL CÓDIGO: `NOMBRE_AREA` es la única traducción.
 * EL CUPO COMPARTIDO no se toca desde aquí (`esCompartida`, PER-06): se muestra para que quien
 * retire esa área sepa lo que se lleva por delante.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * EN LÍNEA CON EL SELECTOR DEL FORMULARIO (2026-10-24): ya no es un panel azul aparte. Bajo el
 * título de la página, a la derecha del selector, va el rótulo «ÁREAS DE PERSONAL ADMITIDAS», las
 * áreas y el enlace «Cambiar», que despliega el MISMO cuerpo de siempre (chips y «Guardar áreas»)
 * bajo la fila. La lógica no cambia: mismo guardado del conjunto y mismo aviso de cambios pendientes.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): el cuerpo desplegado ya no es un panel absoluto hecho a
 * mano: es un `ui/Popover` anclado a «Cambiar» (portal fijo; Escape y el clic afuera lo cierran),
 * con los chips como `ui/Button` con `aria-pressed` y «Guardar áreas» como botón de capa en su pie.
 * El rótulo es la etiqueta de campo del DS y los distintivos son `ui/Badge`.
 *
 * DOS NIVELES (2026-12-01, plan `PLAN-catalogos-dos-niveles.md` §3, D2 = A): los chips primarios de
 * las áreas y «Cambiar» van en la tarjeta «Configurando el formulario». El popover (360 px) tiene el
 * kicker «Formulario N», la ayuda, una fila por área con casilla, nombre y «N personas activas»
 * (`personasPorArea`, del servidor) y el pie en dos filas: el resumen (`resumenAreas`) y [Cancelar]
 * [Guardar] a medio ancho. Guardar solo con cambios y al menos un área; el guardado no cambió.
 */

import { useEffect, useRef, useState, type FC } from "react";

import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import { BotonCapa } from "../ui/Modal.tsx";
import Popover from "../ui/Popover.tsx";
import type { AreaFormulario, AreaPersonal } from "../../interfaces/Formulario.ts";
import { resumenAreas, textoPersonasActivas } from "../../utils/catalogos.util.ts";
import { NOMBRE_AREA } from "../../utils/personal.util.ts";

/** Las cuatro áreas, en el orden en que las nombra el enumerado del servidor. */
const TODAS = Object.keys(NOMBRE_AREA) as AreaPersonal[];

const firmaDe = (areas: AreaPersonal[]) => [...areas].sort().join(",");

type PanelAreasFormularioProps = {
  /** Las que el formulario admite hoy, con su marca de compartida. */
  areas: AreaFormulario[];
  /** El número del formulario, para el kicker «Formulario N». */
  numero?: number;
  /** Fichas activas por área (2026-12-01); sin el dato, las filas no lo dicen. */
  personasPorArea?: Partial<Record<AreaPersonal, number>>;
  cargando: boolean;
  procesando: boolean;
  onGuardar: (areas: AreaPersonal[]) => void;
  /** Avisa a la página si hay cambios sin guardar (para preguntar antes de cambiar de formulario). */
  onCambiosPendientes?: (hay: boolean) => void;
  /**
   * Arranca desplegada (2026-10-13): al llegar desde «Formularios del cuadro» con
   * `?areas=abierto`, que es justo para cambiar las áreas. Solo cuenta al montar.
   */
  desplegadoInicial?: boolean;
};

const PanelAreasFormulario: FC<PanelAreasFormularioProps> = ({
  areas,
  numero,
  personasPorArea,
  cargando,
  procesando,
  onGuardar,
  onCambiosPendientes,
  desplegadoInicial = false,
}) => {
  const disparador = useRef<HTMLButtonElement>(null);
  const [desplegado, setDesplegado] = useState(desplegadoInicial);

  /*
    SE AJUSTA DURANTE EL RENDER, NO EN UN EFECTO: lo elegido se iguala a lo guardado cada vez que
    eso cambia (otro formulario, o la vuelta del servidor tras guardar). Es el patrón que React
    documenta para ajustar estado a las props sin un render de más.
  */
  const guardadas = areas.map((fila) => fila.area);
  const firma = firmaDe(guardadas);
  const [vista, setVista] = useState(firma);
  const [elegidas, setElegidas] = useState<AreaPersonal[]>(() => guardadas);
  if (vista !== firma) {
    setVista(firma);
    setElegidas(guardadas);
  }

  const compartidas = areas.filter((fila) => fila.esCompartida).map((fila) => fila.area);
  const hayCambios = firmaDe(elegidas) !== firma;

  useEffect(() => {
    onCambiosPendientes?.(hayCambios);
  }, [hayCambios, onCambiosPendientes]);

  const alternar = (area: AreaPersonal) =>
    setElegidas((previas) =>
      previas.includes(area) ? previas.filter((una) => una !== area) : [...previas, area],
    );

  /** Cancelar descarta lo marcado y cierra. */
  const cancelar = () => {
    setElegidas(guardadas);
    setDesplegado(false);
  };

  const resumen = resumenAreas(elegidas, guardadas, personasPorArea);
  const ocupado = procesando || cargando;
  const admitidas = TODAS.filter((area) => guardadas.includes(area));

  return (
    <div role="group" aria-label="Áreas de personal admitidas" className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="text-13 text-app-muted">Áreas de personal admitidas:</span>
      {admitidas.length === 0 ? (
        <span className="text-13 text-app-strong">Ninguna: el formulario no ofrecerá personal</span>
      ) : (
        admitidas.map((area) => (
          <Badge key={area} variante="primary" data-area-admitida={area}>
            {NOMBRE_AREA[area]}
          </Badge>
        ))
      )}
      {hayCambios && (
        <span role="status">
          <Badge variante="warning">Cambios sin guardar</Badge>
        </span>
      )}
      <Button
        ref={disparador}
        variante="outline"
        tamano="sm"
        aria-haspopup="dialog"
        aria-expanded={desplegado}
        onClick={() => setDesplegado((antes) => !antes)}
      >
        Cambiar
      </Button>

      <Popover
        ancla={disparador}
        abierto={desplegado}
        onCerrar={() => setDesplegado(false)}
        kicker={numero !== undefined ? `Formulario ${numero}` : undefined}
        titulo="Áreas de personal admitidas"
        amplio
        alinear="fin"
        seguir
        pie={
          <div className="flex w-full flex-col gap-2">
            <span
              className={`text-xs ${resumen.puedeGuardar ? "font-semibold text-app-strong" : "text-app-muted"}`}
              role="status"
              data-resumen-areas
            >
              {resumen.texto}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <BotonCapa accion="cancelar" deshabilitado={procesando} onClick={cancelar}>
                Cancelar
              </BotonCapa>
              <BotonCapa
                accion="guardar"
                cargando={procesando}
                deshabilitado={ocupado}
                motivoDeshabilitado={resumen.puedeGuardar ? null : resumen.texto}
                onClick={() => {
                  onGuardar(elegidas);
                  setDesplegado(false);
                }}
              >
                {procesando ? "Guardando…" : "Guardar"}
              </BotonCapa>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-ayuda text-sm">
            En el registro de este formulario solo se ofrece personal de las áreas marcadas.
          </p>
          <ul className="flex flex-col gap-1.5" aria-label="Áreas">
            {TODAS.map((area) => {
              const marcada = elegidas.includes(area);
              const personas = textoPersonasActivas(personasPorArea?.[area]);
              return (
                <li key={area}>
                  <label className="ds-catalogo-area" data-marcada={marcada || undefined}>
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm checkbox-primary"
                      checked={marcada}
                      disabled={ocupado}
                      onChange={() => alternar(area)}
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-13 font-semibold text-app-strong">{NOMBRE_AREA[area]}</span>
                      {personas && <span className="text-xs text-app-muted">{personas}</span>}
                      {compartidas.includes(area) && (
                        <span className="text-xs text-app-muted">Aporta el departamento invitado</span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      </Popover>
    </div>
  );
};

export default PanelAreasFormulario;

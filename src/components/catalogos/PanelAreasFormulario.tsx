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
 *
 * SELECTOR COMPARTIDO (2026-12-01, plan `PLAN-formularios-areas.md`): la lista, el resumen y el pie
 * salieron a `cuadro/AreasAdmitidasSelector`, que también usa «Formularios del cuadro». Aquí quedan
 * los chips, «Cambiar» y el enlace «Ver en Formularios ›» del pie.
 */

import { useEffect, useRef, useState, type FC } from "react";

import AreasAdmitidasSelector, { TODAS_LAS_AREAS } from "../cuadro/AreasAdmitidasSelector.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import type { AreaFormulario, AreaPersonal } from "../../interfaces/Formulario.ts";
import { NOMBRE_AREA, ordenarAreas } from "../../utils/personal.util.ts";

const firmaDe = (areas: readonly AreaPersonal[]) => [...areas].sort().join(",");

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
  /** «Ver en Formularios ›» (2026-12-01): lleva a «Formularios del cuadro». Sin él, no hay enlace. */
  onVerEnFormularios?: () => void;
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
  onVerEnFormularios,
}) => {
  const disparador = useRef<HTMLButtonElement>(null);
  const [desplegado, setDesplegado] = useState(desplegadoInicial);

  const guardadas = areas.map((fila) => fila.area);
  const firma = firmaDe(guardadas);
  /** Lo marcado en el selector mientras está abierto: solo para saber si hay cambios sin guardar. */
  const [borrador, setBorrador] = useState<string | null>(null);
  const hayCambios = borrador !== null && borrador !== firma;

  useEffect(() => {
    onCambiosPendientes?.(hayCambios);
  }, [hayCambios, onCambiosPendientes]);

  const compartidas = areas.filter((fila) => fila.esCompartida).map((fila) => fila.area);
  const admitidas = ordenarAreas(TODAS_LAS_AREAS.filter((area) => guardadas.includes(area)));

  /** Cerrar no descarta lo marcado: queda «Cambios sin guardar» hasta guardar o cancelar. */
  const cerrar = () => setDesplegado(false);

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
        onClick={() => (desplegado ? cerrar() : setDesplegado(true))}
      >
        Cambiar
      </Button>

      <AreasAdmitidasSelector
        modo="popover"
        ancla={disparador}
        abierto={desplegado}
        onCerrar={cerrar}
        kicker={numero !== undefined ? `Formulario ${numero}` : undefined}
        guardadas={guardadas}
        compartidas={compartidas}
        personasPorArea={personasPorArea}
        deshabilitado={cargando}
        procesando={procesando}
        alinear="fin"
        onBorrador={(elegidas) => setBorrador(firmaDe(elegidas))}
        onGuardar={(elegidas) => {
          onGuardar(elegidas);
          setBorrador(null);
          cerrar();
        }}
        enlace={
          onVerEnFormularios ? (
            <Button variante="ghost" tamano="sm" onClick={onVerEnFormularios} data-ver-en-formularios>
              Ver en Formularios ›
            </Button>
          ) : undefined
        }
      />
    </div>
  );
};

export default PanelAreasFormulario;

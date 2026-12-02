/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Formularios y catálogos
 * Archivo: AreasAdmitidasSelector.tsx
 * Responsabilidad: Elegir las áreas de personal que admite un formulario: una casilla por área con
 *   su nombre y «N personas activas», el resumen de lo marcado y el mínimo de un área.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-formularios-areas.md`. Sale de `catalogos/PanelAreasFormulario`
 * para que «Catálogos del cuadro» y «Formularios del cuadro» elijan las áreas con LA MISMA pieza y
 * sobre el mismo dato (`GET` / `PUT /administracion/formularios/:codigo/areas`): lo que se cambia en
 * una pantalla se ve en la otra.
 *
 * DOS MODOS:
 *   · `popover`: anclado a un botón, con [Cancelar] [Guardar] en el pie. Guardar solo con cambios y
 *     al menos un área. Lleva su propio borrador: «Cancelar» lo descarta; cerrar con Escape o con un
 *     clic afuera lo conserva (Catálogos avisa «Cambios sin guardar»).
 *   · `campo`: la misma lista dentro de un formulario; el valor lo lleva quien la usa.
 *
 * NO ES UN CATÁLOGO DE FILAS, ES UN CONJUNTO: se guarda entero. Las opciones son las cuatro áreas
 * del enumerado; lo que se ve es su nombre (`NOMBRE_AREA`) y lo que viaja es el código. La fila
 * marcada lleva borde y fondo primario tenue, y además la casilla marcada (regla 6).
 */

import { useState, type FC, type ReactNode, type RefObject } from "react";

import { BotonCapa } from "../ui/Modal.tsx";
import Popover from "../ui/Popover.tsx";
import type { AreaPersonal } from "../../interfaces/Formulario.ts";
import { resumenAreas, textoPersonasActivas } from "../../utils/catalogos.util.ts";
import { NOMBRE_AREA, ordenarAreas } from "../../utils/personal.util.ts";

/** Las cuatro áreas, en su orden fijo (`ordenarAreas`: alfabético por nombre). */
export const TODAS_LAS_AREAS = ordenarAreas(Object.keys(NOMBRE_AREA) as AreaPersonal[]);

/** La ayuda que acompaña al selector en las dos pantallas. */
export const AYUDA_AREAS = "En el registro de este formulario solo se ofrece personal de las áreas marcadas.";

type Comunes = {
  /** Las que el formulario tiene guardadas: contra ellas se cuentan los cambios. */
  guardadas: readonly AreaPersonal[];
  /** Fichas activas por área; sin el dato, las filas no lo dicen. */
  personasPorArea?: Partial<Record<AreaPersonal, number>>;
  /** Las que aporta el departamento invitado (PER-06): se dice bajo el nombre. */
  compartidas?: readonly AreaPersonal[];
  deshabilitado?: boolean;
};

type ListaProps = Comunes & {
  elegidas: readonly AreaPersonal[];
  onAlternar: (area: AreaPersonal) => void;
};

/** La lista de casillas, igual en los dos modos. */
const ListaDeAreas: FC<ListaProps> = ({ elegidas, personasPorArea, compartidas = [], deshabilitado, onAlternar }) => (
  <ul className="flex flex-col gap-1.5" aria-label="Áreas">
    {TODAS_LAS_AREAS.map((area) => {
      const marcada = elegidas.includes(area);
      const personas = textoPersonasActivas(personasPorArea?.[area]);
      return (
        <li key={area}>
          <label className="ds-catalogo-area" data-marcada={marcada || undefined}>
            <input
              type="checkbox"
              className="checkbox checkbox-sm checkbox-primary"
              checked={marcada}
              disabled={deshabilitado}
              onChange={() => onAlternar(area)}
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
);

const alternarEn = (areas: readonly AreaPersonal[], area: AreaPersonal): AreaPersonal[] =>
  areas.includes(area) ? areas.filter((una) => una !== area) : [...areas, area];

// ─────────────────────────── Modo campo ───────────────────────────

type CampoProps = Comunes & {
  modo: "campo";
  valor: readonly AreaPersonal[];
  onCambiar: (areas: AreaPersonal[]) => void;
  /** Se intentó guardar sin ninguna: el resumen va en error. */
  conError?: boolean;
};

const Campo: FC<CampoProps> = ({ valor, onCambiar, conError = false, ...comunes }) => {
  const resumen = resumenAreas(valor, comunes.guardadas, comunes.personasPorArea);
  const sinAreas = valor.length === 0;
  return (
    <div className="flex flex-col gap-2" role="group" aria-label="Áreas de personal admitidas">
      <p className="text-ayuda text-sm">{AYUDA_AREAS}</p>
      <ListaDeAreas {...comunes} elegidas={valor} onAlternar={(area) => onCambiar(alternarEn(valor, area))} />
      <span
        className={`text-xs ${sinAreas && conError ? "font-semibold text-error" : "text-app-muted"}`}
        role={sinAreas && conError ? "alert" : "status"}
        data-resumen-areas
      >
        {resumen.texto}
      </span>
    </div>
  );
};

// ─────────────────────────── Modo popover ───────────────────────────

type PopoverDeAreasProps = Comunes & {
  modo: "popover";
  /** El botón junto al que se abre. */
  ancla: RefObject<HTMLElement | null>;
  abierto: boolean;
  onCerrar: () => void;
  /** «Formulario N» o «Formulario N · Nombre». */
  kicker?: string;
  /** De quién son las áreas (el código del formulario): al cambiar, el borrador empieza de nuevo. */
  clave?: string;
  procesando?: boolean;
  onGuardar: (areas: AreaPersonal[]) => void;
  /** Avisa cada cambio del borrador (Catálogos pregunta antes de cambiar de formulario). */
  onBorrador?: (areas: AreaPersonal[]) => void;
  /** El enlace del pie hacia la otra pantalla («Ver en Formularios ›»). */
  enlace?: ReactNode;
  alinear?: "inicio" | "fin";
};

const PopoverDeAreas: FC<PopoverDeAreasProps> = ({
  ancla,
  abierto,
  onCerrar,
  kicker,
  clave = "",
  procesando = false,
  onGuardar,
  onBorrador,
  enlace,
  alinear = "inicio",
  ...comunes
}) => {
  /*
    EL BORRADOR SE AJUSTA DURANTE EL RENDER: se iguala a lo guardado cada vez que eso cambia (otro
    formulario, o la vuelta del servidor). Es el patrón de React para ajustar estado a las props sin
    un render de más.
  */
  const firma = `${clave}:${[...comunes.guardadas].sort().join(",")}`;
  const [vista, setVista] = useState(firma);
  const [elegidas, setElegidas] = useState<AreaPersonal[]>(() => [...comunes.guardadas]);
  if (vista !== firma) {
    setVista(firma);
    setElegidas([...comunes.guardadas]);
  }

  const resumen = resumenAreas(elegidas, comunes.guardadas, comunes.personasPorArea);
  const ocupado = procesando || Boolean(comunes.deshabilitado);

  const alternar = (area: AreaPersonal) => {
    const siguientes = alternarEn(elegidas, area);
    setElegidas(siguientes);
    onBorrador?.(siguientes);
  };

  /** «Cancelar» descarta lo marcado; Escape y el clic afuera solo cierran. */
  const cancelar = () => {
    setElegidas([...comunes.guardadas]);
    onBorrador?.([...comunes.guardadas]);
    onCerrar();
  };

  return (
    <Popover
      ancla={ancla}
      abierto={abierto}
      onCerrar={onCerrar}
      kicker={kicker}
      titulo="Áreas de personal admitidas"
      amplio
      alinear={alinear}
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
          {enlace}
          <div className="grid grid-cols-2 gap-2">
            <BotonCapa accion="cancelar" deshabilitado={procesando} onClick={cancelar}>
              Cancelar
            </BotonCapa>
            <BotonCapa
              accion="guardar"
              cargando={procesando}
              deshabilitado={ocupado}
              motivoDeshabilitado={resumen.puedeGuardar ? null : resumen.texto}
              onClick={() => onGuardar(elegidas)}
            >
              {procesando ? "Guardando…" : "Guardar"}
            </BotonCapa>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-ayuda text-sm">{AYUDA_AREAS}</p>
        <ListaDeAreas {...comunes} deshabilitado={ocupado} elegidas={elegidas} onAlternar={alternar} />
      </div>
    </Popover>
  );
};

export type AreasAdmitidasSelectorProps = CampoProps | PopoverDeAreasProps;

const AreasAdmitidasSelector: FC<AreasAdmitidasSelectorProps> = (props) =>
  props.modo === "campo" ? <Campo {...props} /> : <PopoverDeAreas {...props} />;

export default AreasAdmitidasSelector;

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: BotonRepartoCarga.tsx
 * Responsabilidad: El botón que abre el reparto de carga del personal, con su resumen de semáforo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-05
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ANTES PARECÍA TEXTO. Era un `btn-ghost` junto al rótulo «Personal asignado», y nada lo
 * distinguía de una etiqueta: quien no sabía que existía el reparto no lo descubría. Ahora es un
 * botón outline del DS (`<Button variante="outline" tamano="sm">`; antes el secundario del 2026-10-15), con la
 * icono a la izquierda: unas barras (SVG propio de `Iconos.tsx`, 2026-10-07; antes una balanza).
 *
 * UN SOLO COMPONENTE PARA LOS DOS SITIOS: el alta de P-01 y el cajón de edición de Mis operativos
 * renderizan el mismo `SelectorPersonal`, que lo usa. Así no pueden divergir.
 *
 * EL RESUMEN DEL SEMÁFORO sale de los MISMOS datos que el reparto (el `nivelFatiga` de cada
 * candidato) y usa los tonos del TEMA —`TONO_CARGA`, los mismos del borde de la etiqueta y de la barra del reparto—, no
 * hexadecimales a mano (regla 2). Cada punto lleva su conteo, y el resumen completo en palabras va
 * como DESCRIPCIÓN (`aria-describedby`, texto `sr-only`): el color nunca es la única señal
 * (regla 6). El NOMBRE accesible se queda en «Ver reparto de carga», estable para quien lo busca.
 *
 * SEMÁFORO DEL PERSONAL (2026-11-27, plan `PLAN-carga-circular.md`): con `semaforo="personal"` cada
 * número va con su punto y su texto en el color del nivel —«3 baja», «2 media», «1 alta»— del
 * diccionario único (`utils/cargaPersonal.util.ts`). Lo usan el Registro y Editar operativo; la DAF
 * (fatiga de conductores) sigue con sus tonos (`TONO_CARGA`).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useId, type FC, type Ref } from "react";

import Button from "../ui/Button.tsx";
import {
  CLASE_FONDO_CARGA,
  CLASE_TEXTO_CARGA,
  TEXTO_NIVEL_CARGA,
  type NivelCarga,
} from "../../utils/cargaPersonal.util.ts";
import { NIVEL_FATIGA, TONO_CARGA } from "../../utils/personal.util.ts";

/** Cuántos candidatos hay en cada nivel de carga (fatiga). */
export type ConteoSemaforo = { baja: number; media: number; alta: number };

type BotonRepartoCargaProps = {
  onClick: () => void;
  /** Si el reparto (drawer o vista del cajón) está abierto: alimenta `aria-expanded`. */
  expandido: boolean;
  /** Resumen opcional del semáforo; sin él, el botón va solo con su rótulo. */
  conteo?: ConteoSemaforo;
  /** `personal`: el semáforo de carga del personal, con el texto de cada número en su color. */
  semaforo?: "personal" | "fatiga";
  /** Acomodo del botón (`ml-auto`). */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/** Un número del semáforo del personal: su punto y «3 baja» en el color del nivel. */
const NumeroDeCarga: FC<{ nivel: NivelCarga; valor: number }> = ({ nivel, valor }) => (
  <span className={`inline-flex items-center gap-1 font-semibold ${CLASE_TEXTO_CARGA[nivel]}`} data-conteo-carga={nivel}>
    <span className={`inline-block h-2 w-2 rounded-full ${CLASE_FONDO_CARGA[nivel]}`} aria-hidden="true" />
    {valor} {nivel}
  </span>
);

/** Un punto del semáforo con su conteo. El tono es del tema; el número dice lo mismo sin color. */
const Punto: FC<{ clase: string; valor: number }> = ({ clase, valor }) => (
  <span className="inline-flex items-center gap-1" aria-hidden="true">
    <span className={`inline-block h-2 w-2 rounded-full ${clase}`} />
    {valor}
  </span>
);

const BotonRepartoCarga: FC<BotonRepartoCargaProps> = ({
  onClick,
  expandido,
  conteo,
  semaforo = "fatiga",
  className,
  ref,
}) => {
  const idResumen = useId();
  const hayConteo =
    conteo !== undefined && conteo.baja + conteo.media + conteo.alta > 0;

  return (
    <>
      <Button
        ref={ref}
        variante="outline"
        tamano="sm"
        icono="barras"
        className={className}
        onClick={onClick}
        aria-haspopup="dialog"
        aria-expanded={expandido}
        aria-describedby={hayConteo ? idResumen : undefined}
        title="Ver cómo se distribuye la carga entre el personal"
      >
        Ver reparto de carga
        {hayConteo && semaforo === "personal" && (
          <span className="ml-1 inline-flex items-center gap-2 text-xs" aria-hidden="true">
            <NumeroDeCarga nivel="baja" valor={conteo.baja} />
            <NumeroDeCarga nivel="media" valor={conteo.media} />
            <NumeroDeCarga nivel="alta" valor={conteo.alta} />
          </span>
        )}
        {hayConteo && semaforo === "fatiga" && (
          <span className="ml-1 inline-flex items-center gap-2 text-xs">
            <Punto clase={TONO_CARGA.VERDE} valor={conteo.baja} />
            <Punto clase={TONO_CARGA.AMBAR} valor={conteo.media} />
            <Punto clase={TONO_CARGA.ROJO} valor={conteo.alta} />
          </span>
        )}
      </Button>
      {/* Fuera del botón: es su DESCRIPCIÓN, no parte de su nombre accesible. */}
      {hayConteo && (
        <span id={idResumen} className="sr-only">
          {semaforo === "personal"
            ? `${TEXTO_NIVEL_CARGA.baja}: ${conteo.baja}; ${TEXTO_NIVEL_CARGA.media}: ${conteo.media}; ${TEXTO_NIVEL_CARGA.alta}: ${conteo.alta}.`
            : `${NIVEL_FATIGA.VERDE}: ${conteo.baja}; ${NIVEL_FATIGA.AMBAR}: ${conteo.media}; ${NIVEL_FATIGA.ROJO}: ${conteo.alta}.`}
        </span>
      )}
    </>
  );
};

export default BotonRepartoCarga;

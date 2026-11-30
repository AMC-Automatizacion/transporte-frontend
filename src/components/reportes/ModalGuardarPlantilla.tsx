/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: ModalGuardarPlantilla.tsx
 * Responsabilidad: El modal «Guardar como plantilla»: nombre obligatorio, el periodo relativo y el
 *                  resumen de lo que se guarda.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * UNA PLANTILLA NO GUARDA FECHAS EXACTAS: guarda el tipo, los filtros, el periodo RELATIVO (hoy,
 * semana, mes o últimos 90 días), las columnas en orden y el formato. Si el periodo actual es uno
 * de los atajos, viene elegido; si es personalizado, propone «Este mes» y se puede cambiar.
 *
 * Es un `ConfirmDialog` con sus campos: guardar es asíncrono y, si el servidor lo rechaza (un nombre
 * repetido es 409), el mismo modal lo dice.
 */

import { useId, useState, type FC } from "react";

import ConfirmDialog from "../ui/ConfirmDialog.tsx";
import Field from "../ui/Field.tsx";
import Input from "../ui/Input.tsx";
import Select from "../ui/Select.tsx";
import type {
  FormatoExportacion,
  PeriodoPlantilla,
  PlantillaReporte,
  TipoReporte,
} from "../../interfaces/Reportes.ts";
import {
  ATAJOS_PERIODO,
  NOMBRE_ATAJO,
  SIGLA_FORMATO,
  TITULO_REPORTE,
} from "../../utils/reportes.util.ts";

type Props = {
  abierto: boolean;
  tipo: TipoReporte;
  /** El atajo del periodo actual, o `null` si es personalizado. */
  periodoActual: PeriodoPlantilla | null;
  /** Los títulos de las columnas elegidas, en orden. */
  columnas: readonly string[];
  formato: FormatoExportacion;
  onGuardar: (nombre: string, periodo: PeriodoPlantilla) => Promise<PlantillaReporte>;
  onGuardada: (plantilla: PlantillaReporte) => void;
  onCerrar: () => void;
};

const MAX_NOMBRE = 80;

const ModalGuardarPlantilla: FC<Props> = ({
  abierto,
  tipo,
  periodoActual,
  columnas,
  formato,
  onGuardar,
  onGuardada,
  onCerrar,
}) => {
  const id = useId();
  const [nombre, setNombre] = useState("");
  const [periodo, setPeriodo] = useState<PeriodoPlantilla>(periodoActual ?? "mes");
  const [intentado, setIntentado] = useState(false);
  const errorNombre = nombre.trim() === "" ? "Escriba un nombre para la plantilla." : null;

  const resumen = `${TITULO_REPORTE[tipo]} · período «${NOMBRE_ATAJO[periodo]}» · ${columnas.length} ${
    columnas.length === 1 ? "columna" : "columnas"
  } (${columnas.slice(0, 3).join(", ")}${columnas.length > 3 ? "…" : ""}) · ${SIGLA_FORMATO[formato]}`;

  return (
    <ConfirmDialog
      abierto={abierto}
      variante="info"
      titulo="Guardar como plantilla"
      mensaje="Guarda el tipo de reporte, los filtros (sin las fechas exactas, solo el período relativo), las columnas y su orden, y el formato."
      textoPrincipal="Guardar plantilla"
      textoSecundario="Cancelar"
      tituloError="No se pudo guardar la plantilla"
      validar={() => {
        setIntentado(true);
        return errorNombre === null;
      }}
      onPrincipal={async () => {
        const guardada = await onGuardar(nombre.trim(), periodo);
        onGuardada(guardada);
      }}
      onExito={onCerrar}
      onSecundario={onCerrar}
    >
      <div className="flex w-full flex-col gap-3 text-left">
        <Field
          etiqueta="Nombre de la plantilla"
          obligatorio
          htmlFor={`${id}-nombre`}
          error={intentado ? errorNombre : null}
        >
          <Input
            value={nombre}
            maxLength={MAX_NOMBRE}
            placeholder="Ej. Operativos del mes por zonal"
            error={Boolean(intentado && errorNombre)}
            onChange={(evento) => setNombre(evento.target.value)}
          />
        </Field>
        <Field etiqueta="Período relativo" htmlFor={`${id}-periodo`}>
          <Select
            value={periodo}
            onChange={(evento) => setPeriodo(evento.target.value as PeriodoPlantilla)}
          >
            {ATAJOS_PERIODO.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </Select>
        </Field>
        <p
          className="rounded-card border border-neutro-borde bg-neutro-fondo p-2.5 text-xs text-neutro-texto"
          data-resumen-plantilla
        >
          {resumen}
        </p>
      </div>
    </ConfirmDialog>
  );
};

export default ModalGuardarPlantilla;

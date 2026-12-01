/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: PasoTransporte.tsx
 * Responsabilidad: El paso 4 · Transporte del registro horizontal, según la matriz del formulario:
 *   chips (vehículo, conductor nocturno, sugerido), el selector con los no permitidos apagados y su
 *   motivo, la regla nocturna y la casilla del vehículo exclusivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan F13 y D1-D3. REGLA NOCTURNA: con conductor nocturno y el horario en la franja, «Propios
 * medios» y «Vehículo de otra institución» se apagan (ninguno lleva conductor de la DAF), el tipo
 * pasa a «Completo» y se explica. El servidor rechaza un tipo fuera de los permitidos (B6).
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): las reglas de la matriz son `Badge` (informativo, de aviso
 * cuando la regla nocturna aplica, o neutro) y el vehículo exclusivo, un `Checkbox`.
 */

import { useFormikContext } from "formik";
import { useEffect, useRef, type FC, type ReactNode } from "react";

import type { ConfiguracionDelRegistro } from "../../../interfaces/Formulario.ts";
import type { TipoTransporte } from "../../../interfaces/Operativo.ts";
import {
  AYUDA_TRANSPORTE,
  conductorObligatorio,
  MOTIVO_FRANJA_NOCTURNA,
  reemplazoDeTransporte,
  transportesNoPermitidos,
} from "../../../utils/registroConfigurable.util.ts";
import type { HorarioDelOperativo } from "../../../utils/personal.util.ts";
import {
  admiteMacrooperativo,
  DESCRIPCION_MACROOPERATIVO,
  esExclusivoPorTipo,
  nombreTipoTransporte,
  NOTA_EXCLUSIVO_POR_TIPO,
  OPCIONES_TRANSPORTE,
  pideVehiculo,
  ROTULO_MACROOPERATIVO,
} from "../../../utils/tipoTransporte.util.ts";
import type { ValoresOperativo } from "../../../utils/valoresOperativo.util.ts";
import Badge from "../../ui/Badge.tsx";
import Checkbox from "../../ui/Checkbox.tsx";
import SelectorTipoTransporte from "../SelectorTipoTransporte.tsx";
import EncabezadoPaso from "./EncabezadoPaso.tsx";

const TODOS: TipoTransporte[] = OPCIONES_TRANSPORTE.map((opcion) => opcion.valor);

type PasoTransporteProps = {
  numero: number;
  configuracion: ConfiguracionDelRegistro | undefined;
  horario: HorarioDelOperativo;
  deshabilitado: boolean;
  /** Registro por zonas: la DAF lo ve como un solo operativo. */
  porZonas: boolean;
  /** Lo que va debajo (la sugerencia de compartir unidad). */
  children?: ReactNode;
  id: string;
  resaltado?: boolean;
};

const PasoTransporte: FC<PasoTransporteProps> = ({
  numero,
  configuracion,
  horario,
  deshabilitado,
  porZonas,
  children,
  id,
  resaltado = false,
}) => {
  const { values, setFieldValue } = useFormikContext<ValoresOperativo>();
  const tipo = values.tipoTransporte ?? "COMPLETO";
  const noPermitidos = transportesNoPermitidos(configuracion, horario, TODOS);
  const nocturno = conductorObligatorio(configuracion, horario);
  const claveNoPermitidos = [...noPermitidos.keys()].join(",");

  const limpiarCompartir = () => {
    void setFieldValue("eleccionCompartir", undefined);
    void setFieldValue("compartirConOperativoId", null);
    void setFieldValue("compartirConIdentificador", null);
  };
  const aplicarTipo = (nuevo: TipoTransporte) => {
    void setFieldValue("tipoTransporte", nuevo);
    if (esExclusivoPorTipo(nuevo)) void setFieldValue("esMacrooperativo", true);
    else if (!admiteMacrooperativo(nuevo)) void setFieldValue("esMacrooperativo", false);
    if (!pideVehiculo(nuevo) || esExclusivoPorTipo(nuevo)) limpiarCompartir();
  };

  /*
    EL SUGERIDO SALE DE LA MATRIZ (2026-11-24, ajustes F1). Al cambiar de formulario, la matriz del
    anterior puede seguir un instante y la regla de «tipo apagado» llevaba a Completo; cuando llega
    la matriz del formulario que se ve, y el tipo no se eligió a mano, vuelve al sugerido.
  */
  const matrizAplicada = useRef<ConfiguracionDelRegistro | undefined>(undefined);
  useEffect(() => {
    if (!configuracion || matrizAplicada.current === configuracion) return;
    matrizAplicada.current = configuracion;
    if (values.tipoTransporteManual) return;
    const sugerido = configuracion.transporteSugerido;
    if (sugerido !== tipo && !noPermitidos.has(sugerido)) aplicarTipo(sugerido);
    // Solo cuando llega otra matriz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configuracion]);

  /* Si el tipo elegido quedó apagado (de noche, o el formulario no lo permite), se reemplaza. */
  useEffect(() => {
    const reemplazo = reemplazoDeTransporte(tipo, noPermitidos, configuracion);
    if (reemplazo) aplicarTipo(reemplazo);
    // Solo cuando cambian el tipo o lo que está apagado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipo, claveNoPermitidos]);

  const nocturnoQuitoAlgo =
    nocturno && [...noPermitidos.values()].includes(MOTIVO_FRANJA_NOCTURNA);

  return (
    <section
      id={id}
      tabIndex={-1}
      aria-label={`${numero} · Transporte`}
      className={`scroll-mt-4 rounded-card border focus:outline-none ${
        resaltado ? "border-aviso-borde ring-4 ring-warning/30" : "border-base-200"
      }`}
    >
      <EncabezadoPaso numero={numero} completo={Boolean(values.tipoTransporte)} titulo="Transporte" />
      <div className="flex flex-col gap-2 p-3" data-celda="transporte">
        {configuracion && (
          <div className="flex flex-wrap gap-1.5" data-reglas-transporte>
            {configuracion.vehiculoObligatorio ? (
              <Badge variante="info">🚐 Siempre requiere vehículo</Badge>
            ) : (
              <Badge variante="ghost">Vehículo opcional</Badge>
            )}
            {configuracion.conductorNocturno && (
              <Badge variante={nocturno ? "warning" : "ghost"}>
                🌙 Conductor en franja nocturna{nocturno ? " · aplica" : ""}
              </Badge>
            )}
            <Badge variante="ghost">Sugerido: {nombreTipoTransporte(configuracion.transporteSugerido)}</Badge>
          </div>
        )}
        {nocturnoQuitoAlgo && (
          <p className="text-xs text-aviso-texto" data-nota-nocturna>
            Horario nocturno: se requiere conductor, por eso «Propios medios» se deshabilitó.
          </p>
        )}
        <SelectorTipoTransporte
          valor={tipo}
          sugerido={configuracion?.transporteSugerido}
          deshabilitado={deshabilitado}
          noPermitidos={noPermitidos}
          etiquetaSimple
          explicacion={`${AYUDA_TRANSPORTE[tipo]}${porZonas ? " La DAF lo ve como un solo operativo y asigna según la zona principal (Z1)." : ""}`}
          onCambiar={(nuevo) => {
            aplicarTipo(nuevo);
            void setFieldValue("tipoTransporteManual", true);
          }}
        />
        {esExclusivoPorTipo(tipo) ? (
          <p className="text-xs text-ayuda" data-nota-exclusivo>
            {NOTA_EXCLUSIVO_POR_TIPO}
          </p>
        ) : (
          admiteMacrooperativo(tipo) && (
            <Checkbox
              name="esMacrooperativo"
              title={DESCRIPCION_MACROOPERATIVO}
              etiqueta={ROTULO_MACROOPERATIVO}
              checked={values.esMacrooperativo ?? false}
              deshabilitado={deshabilitado}
              onChange={(evento) => {
                const marcado = evento.target.checked;
                void setFieldValue("esMacrooperativo", marcado);
                if (marcado && values.eleccionCompartir === "COMPARTIR") limpiarCompartir();
              }}
            />
          )
        )}
        {children}
      </div>
    </section>
  );
};

export default PasoTransporte;

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: TarjetasZonas.tsx
 * Responsabilidad: Las zonas del registro por zonas (formularios con `multiZona`) en la PÁGINA: una
 *   tarjeta por zona (Z1, Z2…) con su Id, «Quitar zona», Zonal · Punto · Instituciones · Tipo de
 *   control en 2 × 2 y Cantidad con contador, y «+ Agregar zona».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Plan `transporte-backend/docs/PLAN-registro-dos-columnas.md` §3 y D3: reemplaza a la tabla
 * horizontal (`TablaZonas`, retirada) para caber en la columna de 440 px. Las reglas son las MISMAS,
 * de `utils/registroPorZonas.util.ts`: una zonal por zona, la que ya usa otra zona apagada, el punto
 * apagado hasta elegir la zonal y la numeración que avanza zona por zona desde la vista previa del
 * servidor. El cajón de edición sigue con `BloqueZonas`.
 *
 * DS v4 (2026-12-11): cada zona es la tarjeta común `cuadro/TarjetaZona` (la misma del cajón), con
 * buscador en Zonal y Punto; aquí solo va su cabecera (Z1, «principal», el Id y «Quitar zona»).
 *
 * TRÁMITE POR IDENTIFICADOR (2026-12-10): con `tramitePorId.activo`, bajo la cantidad va UNA línea
 * de resumen (`ResumenTramiteZona`, que abre la ventana de la zona) y bajar la cantidad con filas
 * escritas pide confirmar.
 */

import type { FC } from "react";

import {
  useTramitePorIdentificador,
  type ContextoTramitePorId,
} from "../../../hooks/useTramitePorIdentificador.ts";
import type { CatalogosFormulario } from "../../../interfaces/Formulario.ts";
import {
  agregarZona,
  zonalesUsadasPorOtras,
  type ZonaCaptura,
} from "../../../utils/registroPorZonas.util.ts";
import Alert from "../../ui/Alert.tsx";
import Button from "../../ui/Button.tsx";
import TarjetaZona from "../TarjetaZona.tsx";

type TarjetasZonasProps = {
  zonas: ZonaCaptura[];
  onCambiar: (zonas: ZonaCaptura[]) => void;
  catalogos: CatalogosFormulario | null;
  /** «IG-001» o «IG-002 a IG-004» por zona; `null` sin tipo de personal o sin vista previa. */
  rangos: string[] | null;
  indicePrincipal: number;
  deshabilitado: boolean;
  intentado: boolean;
  /** Trámite por identificador (2026-12-10): la marca, la persona, la fecha y la vista previa. */
  tramitePorId?: ContextoTramitePorId;
};

const TarjetasZonas: FC<TarjetasZonasProps> = ({
  zonas,
  onCambiar,
  catalogos,
  rangos,
  indicePrincipal,
  deshabilitado,
  intentado,
  tramitePorId,
}) => {
  const filasTramite = useTramitePorIdentificador(tramitePorId, zonas);
  const reemplazar = (indice: number, nueva: ZonaCaptura): void =>
    onCambiar(zonas.map((zona, i) => (i === indice ? nueva : zona)));

  return (
    <div className="min-w-0" data-tarjetas-zonas>
      {filasTramite.activo && !filasTramite.disponible && (
        <div className="mb-2" data-inspeccion-caida>
          <Alert variante="warning">
            {filasTramite.motivo ?? "Inspección no responde."} Los operativos van sin trámite: escriba el memorando u oficio y el motivo de cada uno.
          </Alert>
        </div>
      )}
      {zonas.map((zona, indice) => {
        const numero = indice + 1;
        return (
          <div key={indice} className="mb-2">
            <TarjetaZona
              zona={zona}
              indice={indice}
              usadas={zonalesUsadasPorOtras(zonas, indice)}
              catalogos={catalogos}
              onCambiar={(cambio) => reemplazar(indice, { ...zona, ...cambio })}
              onReemplazar={(nueva) => reemplazar(indice, nueva)}
              tramite={filasTramite}
              tramitePorId={tramitePorId}
              deshabilitado={deshabilitado}
              intentado={intentado}
              cabecera={
                <div className="flex items-center gap-2">
                  <b className="text-13 text-secondary">Z{numero}</b>
                  {indice === indicePrincipal && zonas.length > 1 && (
                    <span className="text-xs text-ayuda">principal</span>
                  )}
                  <span className="app-id text-xs" data-id-zona={numero}>
                    {rangos?.[indice] ?? "—"}
                  </span>
                  {zonas.length > 1 && (
                    <span className="ml-auto">
                      <Button
                        tamano="sm"
                        variante="softError"
                        icono="cerrar"
                        cuadrado
                        etiqueta={`Quitar la zona ${numero}`}
                        tooltip="Quitar zona"
                        deshabilitado={deshabilitado}
                        onClick={() => onCambiar(zonas.filter((_, i) => i !== indice))}
                      />
                    </span>
                  )}
                </div>
              }
            />
          </div>
        );
      })}
      <Button tamano="sm" variante="outline" deshabilitado={deshabilitado} onClick={() => onCambiar(agregarZona(zonas))}>
        + Agregar zona
      </Button>
    </div>
  );
};

export default TarjetasZonas;

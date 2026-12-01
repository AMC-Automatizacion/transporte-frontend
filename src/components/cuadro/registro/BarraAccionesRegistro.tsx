/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: BarraAccionesRegistro.tsx
 * Responsabilidad: La barra de acciones FIJA al pie del registro: resumen (Id · Zonal · Horario ·
 *   Personal · Transporte), los pasos (hecho con ✓ o «Paso · falta X», que lleva al paso) y
 *   [Limpiar] [Registrar operativo].
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan F15. Reemplaza al pie «Falta: …» del alta. REGISTRAR VA CON `aria-disabled` EN TODOS LOS
 * FORMULARIOS mientras falte un paso: pulsado apagado, lleva al primer paso pendiente, Horario
 * primero.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): es el `StepBar` del DS (sección 20, fija abajo y blanca)
 * con el resumen a la izquierda y los botones a la derecha: Limpiar en `outline` (2026-11-27: el
 * rojo queda solo para Cancelar y Eliminar) y Registrar en azul, como `submit` del formulario. Un paso pendiente es un botón que lleva a su sección; uno hecho
 * solo se lee (el ✓ va en el punto y «(completo)» para el lector de pantalla).
 */

import { useState, type FC } from "react";

import {
  nombreDePaso,
  primerPasoPendiente,
  textoDePaso,
  type EstadoPaso,
  type PasoRegistro,
} from "../../../utils/registroConfigurable.util.ts";
import { MENSAJE_PERDER_CAPTURA } from "../../../utils/politicasOperativo.util.ts";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import ConfirmDialog from "../../ui/ConfirmDialog.tsx";
import { BotonCapa } from "../../ui/Modal.tsx";
import StepBar from "../../ui/StepBar.tsx";

type BarraAccionesRegistroProps = {
  /** `distintivo`: un aviso naranja junto al valor («2 distinto» en el horario, 2026-11-25). */
  resumen: { etiqueta: string; valor: string; mono?: boolean; distintivo?: string }[];
  pasos: EstadoPaso[];
  seleccionUnica: boolean;
  onIrAPaso: (paso: PasoRegistro) => void;
  onLimpiar?: () => void;
  hayDatos: boolean;
  guardando: boolean;
  /** Ventana o cuadro cerrados: Registrar apagado con su motivo, sin llevar a ningún paso. */
  bloqueado: boolean;
  /** «Revise los horarios · N personas se cruzan…»: apaga y se dice. */
  motivoCruce: string | null;
  textoAccion: string;
  /** «02/12/2026»: el chip navy «Jornada …» al inicio del resumen (2026-12-01). */
  jornada?: string | null;
};

const BarraAccionesRegistro: FC<BarraAccionesRegistroProps> = ({
  resumen,
  pasos,
  seleccionUnica,
  onIrAPaso,
  onLimpiar,
  hayDatos,
  guardando,
  bloqueado,
  motivoCruce,
  textoAccion,
  jornada = null,
}) => {
  const [confirmando, setConfirmando] = useState(false);
  const pendiente = primerPasoPendiente(pasos);
  const apagado = bloqueado || pendiente !== null || motivoCruce !== null;
  const motivo = bloqueado
    ? "La carga está cerrada"
    : pendiente !== null
      ? "Complete los pasos pendientes"
      : motivoCruce;

  return (
    <div className="contents" data-barra-acciones>
      <StepBar
        etiqueta="Registro del operativo"
        resumen={
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {jornada && (
            <span className="ds-chip-jornada" data-chip-jornada>
              Jornada {jornada}
            </span>
          )}
          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Resumen del operativo">
            {resumen.map((dato) => (
              <div key={dato.etiqueta} className="flex gap-1">
                <dt className="text-ayuda">{dato.etiqueta}</dt>
                <dd className={dato.mono ? "app-id" : "font-semibold"}>
                  {dato.valor}
                  {dato.distintivo && (
                    <Badge variante="warning" className="ml-1.5">
                      {dato.distintivo}
                    </Badge>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          </div>
        }
        pasos={pasos.map((paso) => ({
          id: paso.paso,
          etiqueta: paso.completo ? nombreDePaso(paso.paso, seleccionUnica) : textoDePaso(paso, seleccionUnica),
          completo: paso.completo,
          onIr: paso.completo ? undefined : () => onIrAPaso(paso.paso),
        }))}
        acciones={
          <>
            {onLimpiar && (
              <Button
                variante="outline"
                deshabilitado={guardando}
                onClick={() => (hayDatos ? setConfirmando(true) : onLimpiar())}
              >
                Limpiar
              </Button>
            )}
            <BotonCapa
              type="submit"
              accion="guardar"
              cargando={guardando}
              deshabilitado={apagado}
              motivoDeshabilitado={motivo}
              onClickApagado={() => {
                if (!bloqueado && pendiente !== null) onIrAPaso(pendiente);
              }}
            >
              {guardando ? "Guardando…" : textoAccion}
            </BotonCapa>
          </>
        }
      />
      {onLimpiar && (
        <ConfirmDialog
          abierto={confirmando}
          variante="peligro"
          titulo="¿Limpiar el formulario?"
          mensaje={MENSAJE_PERDER_CAPTURA}
          textoSecundario="Seguir editando"
          textoPrincipal="Descartar"
          onPrincipal={() => {
            setConfirmando(false);
            onLimpiar();
          }}
          onSecundario={() => setConfirmando(false)}
        />
      )}
    </div>
  );
};

export default BarraAccionesRegistro;

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: BarraAccionesRegistro.tsx
 * Responsabilidad: La barra de acciones FIJA al pie del registro: resumen (Id · Zonal · Horario ·
 *   Personal · Transporte), un chip por paso (verde «✓ Paso» o naranja «Paso · falta X», que lleva al
 *   paso) y [Limpiar] [Registrar operativo].
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan F15. Reemplaza al pie «Falta: …» del alta. REGISTRAR VA CON `aria-disabled` EN TODOS LOS
 * FORMULARIOS mientras falte un paso (antes solo el registro por zonas): pulsado apagado, lleva al
 * primer paso pendiente, Horario primero. `sticky bottom-0` es una excepción decidida por el usuario
 * para esta barra (plan registro configurable, 2026-11-24), como la de «Parámetros».
 */

import { useState, type FC } from "react";

import {
  primerPasoPendiente,
  textoDePaso,
  type EstadoPaso,
  type PasoRegistro,
} from "../../../utils/registroConfigurable.util.ts";
import { MENSAJE_PERDER_CAPTURA } from "../../../utils/politicasOperativo.util.ts";
import Boton from "../../common/Boton.tsx";
import Insignia from "../../common/Insignia.tsx";
import MensajeModal from "../../common/MensajeModal.tsx";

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
    <div
      className="sticky bottom-0 z-20 mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 rounded-card border border-base-300 bg-base-100 px-4 py-2.5 shadow-lg min-[1200px]:grid-cols-[minmax(0,1fr)_auto_auto]"
      data-barra-acciones
    >
      <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Resumen del operativo">
        {resumen.map((dato) => (
          <div key={dato.etiqueta} className="flex gap-1">
            <dt className="text-ayuda">{dato.etiqueta}</dt>
            <dd className={`font-semibold ${dato.mono ? "font-mono" : ""}`}>
              {dato.valor}
              {dato.distintivo && (
                <Insignia variante="aviso" className="ml-1.5">
                  {dato.distintivo}
                </Insignia>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <ul
        className="col-span-full flex flex-wrap gap-1.5 min-[1200px]:col-span-1"
        aria-label="Pasos"
        role="status"
      >
        {pasos.map((paso) => (
          <li key={paso.paso}>
            {paso.completo ? (
              <span
                className="inline-flex h-[26px] items-center rounded-badge border border-exito-borde bg-exito-fondo px-2.5 text-xs font-semibold text-exito-texto"
                data-paso={paso.paso}
              >
                {textoDePaso(paso, seleccionUnica)}
              </span>
            ) : (
              <button
                type="button"
                className="h-[26px] rounded-badge border border-aviso-borde bg-aviso-fondo px-2.5 text-xs font-semibold text-aviso-texto"
                data-paso={paso.paso}
                onClick={() => onIrAPaso(paso.paso)}
              >
                {textoDePaso(paso, seleccionUnica)}
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        {onLimpiar && (
          <Boton
            deshabilitado={guardando}
            onClick={() => (hayDatos ? setConfirmando(true) : onLimpiar())}
          >
            Limpiar
          </Boton>
        )}
        <Boton
          type="submit"
          variante="primario"
          cargando={guardando}
          deshabilitado={apagado}
          motivoDeshabilitado={motivo}
          onClickApagado={() => {
            if (!bloqueado && pendiente !== null) onIrAPaso(pendiente);
          }}
        >
          {guardando ? "Guardando…" : textoAccion}
        </Boton>
      </div>
      {onLimpiar && (
        <MensajeModal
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

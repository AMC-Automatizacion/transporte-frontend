/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día · entrega unificada
 * Archivo: ModalFlujoAprobacion.tsx
 * Responsabilidad: El modal ÚNICO del flujo de aprobación —Enviar, Reenviar, Aprobar, Devolver y
 *   Reabrir—, en todos los departamentos: encabezado, cajas con rótulo, comentario o motivo y la
 *   acción con el color de cada una.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A TRES (plan `PLAN-aprobacion-jornada-unificada.md` §5, prototipo «Aprobación de
 * jornada — flujo completo»): `ModalEnviarJornada`, `ModalParte` y `ModalClasico`. Va sobre
 * `MensajeModal` con `antetitulo` (560 px, encabezado azul en degradado), así que conserva el foco,
 * Escape, «Procesando…» y el error del servidor en el MISMO modal, tal cual (regla 7). El radio es
 * el del panel (24): el sistema de diseño no admite el 18 del prototipo (`escalaDiseno.spec.ts`).
 *
 * El MOTIVO es obligatorio al devolver y al reabrir: la acción va con `aria-disabled` hasta que haya
 * texto y, si se pulsa vacía, el campo se pone en rojo con «Escriba el motivo.». El servidor
 * responde 400 igual.
 *
 * Todo lo que el servidor nuevo trae es opcional: sin `parte`, sin los estados simulados o sin el
 * motivo, la caja correspondiente simplemente no se pinta.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useState, type FC, type ReactNode } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Insignia from "../common/Insignia.tsx";
import MensajeModal from "../common/MensajeModal.tsx";
import type { VarianteBoton } from "../common/Boton.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type {
  AprobacionOperativo,
  EstadoAprobacion,
  EstadoAprobacionVista,
  Situacion,
} from "../../interfaces/Aprobacion.ts";
import {
  DISTINTIVO_OPERATIVO,
  distintivoDe,
  esReabierta,
  identificadorCorto,
  listaDeNombres,
  notaDeResultado,
  resumenDeParte,
  rotuloPersonalDeParte,
  textoCompartidoEnModal,
  textoEditados,
} from "../../utils/aprobacion.util.ts";

export type AccionFlujo = "enviar" | "reenviar" | "aprobar" | "devolver" | "reabrir";

/** Otra jornada del día, para «NO SE ENVÍA». */
export interface OtraJornada {
  departamento: RolDepartamental;
  nombre: string;
  conAprobador: boolean;
  estado: EstadoAprobacion | null;
  situacion?: Situacion | null;
}

type ModalFlujoAprobacionProps = {
  accion: AccionFlujo;
  /** «20/11/2026». */
  fecha: string;
  aprobacion: EstadoAprobacionVista;
  /** Los formularios PROPIOS sin operativos: se advierten al enviar, no impiden. */
  propiosVacios?: { numero: number; nombre: string }[];
  /** Las otras jornadas del día: no se envían con esta. */
  otras?: OtraJornada[];
  /** El texto con que abre (al devolver, la observación del aporte que falta). */
  textoInicial?: string;
  onConfirmar: (texto: string) => Promise<void>;
  onCancelar: () => void;
};

/** Lo que cambia por acción: rótulos, color y si el texto es obligatorio. */
const CONFIG: Record<
  AccionFlujo,
  {
    antetitulo: string;
    verbo: string;
    sujeto: "jornada" | "parte";
    variante: VarianteBoton;
    obligatorio: boolean;
    etiqueta: string;
    ejemplo: string;
  }
> = {
  enviar: {
    antetitulo: "Enviar a aprobación",
    verbo: "Enviar",
    sujeto: "jornada",
    variante: "primario",
    obligatorio: false,
    etiqueta: "Comentario (opcional)",
    ejemplo: "Ej.: Se agregó el IC del Calderón por pedido del área",
  },
  reenviar: {
    antetitulo: "Reenviar a aprobación",
    verbo: "Reenviar",
    sujeto: "jornada",
    variante: "primario",
    obligatorio: false,
    etiqueta: "Comentario (opcional)",
    ejemplo: "Ej.: Se corrigió el punto del OCF-001",
  },
  aprobar: {
    antetitulo: "Aprobar",
    verbo: "Aprobar",
    sujeto: "parte",
    variante: "exito",
    obligatorio: false,
    etiqueta: "Comentario (opcional)",
    ejemplo: "Ej.: Conforme",
  },
  devolver: {
    antetitulo: "Devolver",
    verbo: "Devolver",
    sujeto: "parte",
    variante: "advertenciaRelleno",
    obligatorio: true,
    etiqueta: "Motivo de la devolución",
    ejemplo: "Explique qué debe corregirse",
  },
  reabrir: {
    antetitulo: "Reabrir",
    verbo: "Reabrir",
    sujeto: "parte",
    variante: "advertenciaRelleno",
    obligatorio: true,
    etiqueta: "Motivo de reapertura",
    ejemplo: "Ej.: Agregar operativos de urgencia por el evento en el Centro Histórico",
  },
};

/** Una caja del cuerpo con su rótulo en versalitas. */
const Caja: FC<{ rotulo: string; tono?: "neutro" | "aviso"; children: ReactNode }> = ({
  rotulo,
  tono,
  children,
}) => (
  <section
    aria-label={rotulo}
    className={`rounded-card border p-3 text-sm ${
      tono === "aviso"
        ? "border-aviso-borde bg-aviso-fondo"
        : tono === "neutro"
          ? "border-base-300 bg-base-200"
          : "border-base-300"
    }`}
  >
    <p className="mb-1.5 text-11 font-semibold uppercase tracking-[0.12em] text-app-label">
      {rotulo}
    </p>
    {children}
  </section>
);

/** El estado simulado de un operativo compartido: distintivo y la nota de lo que falta. */
const Resultado: FC<{ operativo: AprobacionOperativo }> = ({ operativo }) => {
  const distintivo = DISTINTIVO_OPERATIVO[operativo.estado];
  const nota = notaDeResultado(operativo);
  return (
    <span className="flex flex-col items-start gap-0.5">
      <Insignia variante={distintivo.variante}>
        {distintivo.simbolo} {operativo.texto}
      </Insignia>
      {nota && <span className="text-xs text-app-muted">{nota}</span>}
    </span>
  );
};

const ModalFlujoAprobacion: FC<ModalFlujoAprobacionProps> = ({
  accion,
  fecha,
  aprobacion,
  propiosVacios = [],
  otras = [],
  textoInicial,
  onConfirmar,
  onCancelar,
}) => {
  const [texto, setTexto] = useState(textoInicial ?? "");
  const [intento, setIntento] = useState(false);
  const config = CONFIG[accion];
  const departamento = aprobacion.departamentoNombre;
  const falta = config.obligatorio && texto.trim() === "";
  const error = intento && falta ? "Escriba el motivo." : "";
  const envio = accion === "enviar" || accion === "reenviar";
  const devolucion = accion === "devolver" || accion === "reabrir";
  const parte = aprobacion.parte;
  const resumen = parte ? resumenDeParte(parte) : null;
  const reabierta = esReabierta(aprobacion);

  const textoPrincipal = {
    enviar: `➤ Enviar a ${listaDeNombres(aprobacion.aprobadores)}`,
    reenviar: `➤ Reenviar a ${listaDeNombres(aprobacion.aprobadores)}`,
    aprobar: "✓ Aprobar mi parte",
    devolver: "↩ Devolver",
    reabrir: "↺ Reabrir",
  }[accion];

  // DESDE LA REAPERTURA / DEVOLUCIÓN: solo al reenviar, con lo que trae el servidor.
  const desde =
    accion === "reenviar" && (aprobacion.motivo || aprobacion.editados) ? (
      <Caja rotulo={reabierta ? "Desde la reapertura" : "Desde la devolución"} tono="aviso">
        {aprobacion.motivo && (
          <p>
            {reabierta ? "Motivo de reapertura" : "Observación"}: «{aprobacion.motivo.texto}»
          </p>
        )}
        {aprobacion.editados && (
          <p className="mt-1" data-editados="">
            {textoEditados(aprobacion.editados, reabierta)}
          </p>
        )}
      </Caja>
    ) : null;

  const cajaPersonal =
    parte && resumen ? (
      <Caja rotulo={rotuloPersonalDeParte(departamento, resumen.personas, resumen.operativos)}>
        {resumen.lineas.length === 0 ? (
          <p className="text-app-muted">Sin personal de su departamento en esta jornada.</p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {resumen.lineas.map((linea) => (
              <li key={linea.clave}>{linea.texto}</li>
            ))}
          </ul>
        )}
      </Caja>
    ) : null;

  // RESULTADO AL APROBAR / EFECTO EN OPERATIVOS COMPARTIDOS, con el estado simulado del servidor.
  const compartidos = parte?.compartidos ?? [];
  const cajaCompartidos =
    (accion === "aprobar" || devolucion) && compartidos.length > 0 ? (
      <Caja rotulo={accion === "aprobar" ? "Resultado al aprobar" : "Efecto en operativos compartidos"}>
        <ul className="flex flex-col gap-2">
          {compartidos.map((compartido) => {
            const simulado = accion === "aprobar" ? compartido.alAprobar : compartido.alDevolver;
            const id = compartido.identificadorCorto ?? identificadorCorto(compartido.identificador);
            return (
              <li key={compartido.operativoId} className="flex items-start gap-3">
                {simulado ? (
                  <>
                    <span className="w-28 shrink-0 font-mono text-xs font-semibold">{id}</span>
                    <Resultado operativo={simulado} />
                  </>
                ) : (
                  <span>
                    {textoCompartidoEnModal(id, compartido.otros, accion !== "aprobar")}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {devolucion && (
          <p className="mt-2 text-xs text-app-muted">La parte de los demás departamentos no cambia.</p>
        )}
      </Caja>
    ) : null;

  return (
    <MensajeModal
      variante={devolucion ? "advertencia" : "info"}
      antetitulo={`${config.antetitulo} · ${fecha}`}
      titulo={`${config.verbo} la ${config.sujeto} de ${departamento}`}
      textoPrincipal={textoPrincipal}
      textoSecundario="Cancelar"
      variantePrincipal={config.variante}
      notaPie={envio ? "Mientras se revisa, la edición queda bloqueada." : undefined}
      motivoPrincipal={falta ? "Escriba el motivo" : null}
      onPrincipalApagado={() => setIntento(true)}
      tituloError="No se pudo completar la acción"
      onPrincipal={() => onConfirmar(texto.trim())}
      onSecundario={onCancelar}
    >
      <div className="flex w-full flex-col gap-2.5 text-left text-sm" data-accion-flujo={accion}>
        {accion === "reabrir" && (
          <p className="text-app-muted">
            La parte de {departamento} vuelve a quedar editable para quien llena, aunque la ventana
            de carga haya cerrado, y deberá reenviarse.
          </p>
        )}

        {envio && propiosVacios.length > 0 && (
          <AvisoEnLinea variante="advertencia">
            No tiene operativos: {propiosVacios.map((f) => `${f.numero}. ${f.nombre}`).join(" · ")}.
            Puede enviar igual.
          </AvisoEnLinea>
        )}

        {envio && (
          <Caja rotulo="Se envía a">
            <ul className="flex flex-col gap-1.5">
              {aprobacion.aprobadores.map((aprobador) => (
                <li key={aprobador}>
                  <strong className="text-app-strong">{aprobador}</strong>
                  <span className="block text-xs text-app-muted">Aprobador · {departamento}</span>
                </li>
              ))}
            </ul>
            {aprobacion.aprobadores.length > 1 && (
              <p className="mt-1.5 text-xs text-app-muted">
                Basta con que apruebe uno. Todos reciben la notificación y verán quién aprobó.
              </p>
            )}
          </Caja>
        )}

        {desde}
        {cajaPersonal}
        {cajaCompartidos}

        {envio && otras.length > 0 && (
          <Caja rotulo="No se envía" tono="neutro">
            <ul className="flex flex-col gap-1">
              {otras.map((otra) => {
                const distintivo =
                  otra.conAprobador && otra.estado ? distintivoDe(otra.estado, otra.situacion) : null;
                return (
                  <li key={otra.departamento} className="flex flex-wrap items-center gap-2">
                    <span>
                      Jornada de <strong className="text-app-strong">{otra.nombre}</strong>
                    </span>
                    {distintivo ? (
                      <Insignia variante={distintivo.variante}>
                        {distintivo.simbolo} {distintivo.texto}
                      </Insignia>
                    ) : (
                      <span className="text-xs text-app-muted">
                        · sin Aprobador, no pasa por aprobación
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Caja>
        )}

        <label className="flex flex-col gap-1">
          <span className="text-11 font-semibold uppercase tracking-[0.12em] text-app-label">
            {config.etiqueta}
            {config.obligatorio && <span className="ml-1 text-error">*</span>}
          </span>
          <textarea
            className={`textarea textarea-bordered w-full ${error ? "textarea-error" : ""}`}
            aria-label={config.etiqueta}
            aria-invalid={Boolean(error) || undefined}
            aria-required={config.obligatorio || undefined}
            placeholder={config.ejemplo}
            value={texto}
            maxLength={1000}
            onChange={(evento) => {
              setTexto(evento.target.value);
              setIntento(false);
            }}
          />
          {error && (
            <span className="text-xs text-error" role="alert">
              ⚠ {error}
            </span>
          )}
        </label>
      </div>
    </MensajeModal>
  );
};

export default ModalFlujoAprobacion;

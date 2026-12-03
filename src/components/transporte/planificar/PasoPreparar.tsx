/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: PasoPreparar.tsx
 * Responsabilidad: Paso 1. Los requisitos con su estado y su acción, y los vehículos que salen (fila
 *                  «Vehículos de hoy» y su modal).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA «ANTES DE ASIGNAR» Y LA «CAPACIDAD CONFIRMADA». Los requisitos, sus títulos y detalles
 * los redacta el servidor (resumen de la jornada): aquí se pintan tal cual (regla 7), con su estado
 * en símbolo Y en texto (regla 6).
 *
 * «Ver Matriz Consolidada» solo se ofrece a quien tiene `matriz:ver` (la DAF no lo tiene): para ella
 * el requisito dice que la aprobación es de la Dirección, sin un enlace que daría 403.
 *
 * LA VENTANA NO BLOQUEA ESTE PASO. Con la asignación aún cerrada, «Continuar» lleva al paso 2 en
 * solo lectura. La ventana se ve en el chip bajo la fecha (`ChipVentanaJornada`).
 *
 * SEGÚN EL PROTOTIPO (2026-11-25, plan `transporte-backend/docs/PLAN-planificar-dia-pasos-1-2.md`;
 * sin cambiar qué bloquea: sigue siendo `preparacion.listos`): avisos de días seguidos sin libre
 * (`conductoresConRachaLarga` sobre la matriz del mes de Turnos) y de licencias sin fecha o vencidas
 * (`preparacion.licencias`, la vencida en rojo sin bloquear, D2). Con licencias que revisar, «Datos de
 * conductores completos» no se muestra como completo.
 *
 * «VEHÍCULOS DE HOY» (2026-11-26, plan `PLAN-planificar-vehiculos-de-hoy.md`, D1 = A): «Confirmar»
 * guarda primero las paradas —«En taller» crea una de UN día con el endpoint de Flota
 * (`flota:mantenimiento`), avisando antes si la placa ya tiene traslados; sacar del taller solo borra
 * una parada de un día de esa fecha— y después el mismo `PUT` de los que salen.
 *
 * MODAL DE VEHÍCULOS (2026-11-26, plan `PLAN-planificar-paso1-modal-y-turnos-descansos.md`; reemplaza
 * lo anterior donde choca):
 *   · Sin las tarjetas de capacidad ni el bloque de vehículos dentro de la lista.
 *   · Cada requisito con su distintivo: «bloquea» (rojo) o «no bloquea» (gris). El cuadro en
 *     preparación, que el servidor ya no hace bloquear, dice «Pendiente de aprobación de Dirección».
 *     Días seguidos sin libre: «Corregir descansos» lleva a Turnos con el panel ya armado.
 *   · La fila «Vehículos de hoy» reemplaza a «¿Salen hoy estos N vehículos?»: resumen en una línea,
 *     «Gestionar vehículos» (abre `ModalVehiculosDelDia`) y «Confirmar · N salen» sin abrir nada.
 *     Confirmados, «Vehículos confirmados» con «Ver o corregir», que vuelve la fila a pendiente.
 *   · El pie dice qué falta («Falta: confirmar los vehículos de hoy») o «✓ Listo para asignar · quedan
 *     N avisos que no bloquean».
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useState, type FC, type ReactNode } from "react";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import ButtonLink from "../../ui/ButtonLink.tsx";
import CompletarConductor from "./CompletarConductor.tsx";
import ModalVehiculosDelDia from "./ModalVehiculosDelDia.tsx";
import TarjetaPaso from "./TarjetaPaso.tsx";
import { CONFIG_CONDUCTORES } from "../../flota/configTurnosConductores.ts";
import type { Requisito, ResumenJornadaDaf, VehiculoDelDia } from "../../../interfaces/JornadaDaf.ts";
import type { TramoAfectadoPorParada } from "../../../interfaces/Flota.ts";
import { usePermiso } from "../../../hooks/usePermiso.ts";
import { JornadaDafService } from "../../../services/jornadaDaf.service.ts";
import { TransporteService } from "../../../services/transporte.service.ts";
import { TurnosConductoresService } from "../../../services/turnosConductores.service.ts";
import { rangoHora12 } from "../../../utils/horario.util.ts";
import { mensaje } from "../../../utils/mensaje.ts";
import {
  borradorRestablecido,
  borradorVacio,
  conductoresConRachaLarga,
  conductoresConTurno,
  conductoresIniciales,
  listaDeNombres,
  paradaDeUnDia,
  paresDelBorrador,
  resumenVehiculos,
  sinConductorQueSalen,
  textoTallerEnFlota,
  type BorradorVehiculos,
} from "../../../utils/planificarDia.util.ts";
import { indiceDesdeHoy } from "../../../utils/turnosConductores.util.ts";

type PasoPrepararProps = {
  fecha: string;
  resumen: ResumenJornadaDaf;
  onRecargar: () => Promise<void>;
  onContinuar: () => void;
  onAviso: (mensaje: string) => void;
};

/** Los tres estados de un renglón (regla 6: símbolo y palabra; el color acompaña). */
type NivelRenglon = "ok" | "bloquea" | "aviso";

const NIVEL: Record<NivelRenglon, { simbolo: string; texto: string; clase: string }> = {
  ok: { simbolo: "✓", texto: "Listo", clase: "border-exito-borde bg-exito-fondo text-exito-texto" },
  bloquea: { simbolo: "!", texto: "Bloquea", clase: "border-error-borde bg-error-fondo text-error-texto" },
  aviso: { simbolo: "⚠", texto: "Aviso, no bloquea", clase: "border-aviso-borde bg-aviso-fondo text-aviso-texto" },
};

/** El distintivo junto al título: «bloquea» en rojo; «no bloquea» y lo informativo en gris. */
type Distintivo = { texto: string; tono: "bloquea" | "neutro" };

const VARIANTE_DISTINTIVO: Record<Distintivo["tono"], "error" | "ghost"> = {
  bloquea: "error",
  neutro: "ghost",
};

type Renglon = {
  clave: string;
  nivel: NivelRenglon;
  titulo: string;
  detalle: ReactNode;
  accion: ReactNode;
  distintivo?: Distintivo | null;
};

const MOTIVO_SIN_MANTENIMIENTO = "Requiere el permiso de mantenimiento de Flota.";

/** Lo que falta, en palabras, por cada requisito que bloquea (el pie del paso). */
const TEXTO_FALTA: Record<string, string> = {
  CUADRO: "operativos que pidan transporte en el cuadro",
  TURNOS: "cargar y publicar los turnos del mes",
  CONDUCTORES: "completar los datos de conductores",
  VEHICULOS: "confirmar los vehículos de hoy",
};

const PasoPreparar: FC<PasoPrepararProps> = ({ fecha, resumen, onRecargar, onContinuar, onAviso }) => {
  const verMatriz = usePermiso("matriz:ver");
  const puedeDeclarar = usePermiso("flota:capacidad:declarar");
  const verFlota = usePermiso("flota:administrar");
  const puedeMantenimiento = usePermiso("flota:mantenimiento");
  const { preparacion, ventana, vehiculos } = resumen;

  const [completando, setCompletando] = useState<number | null>(null);
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);

  /** Lo que se propone: lo ya confirmado o, sin confirmar, todo lo que no está en taller. */
  const salenPorDefecto = () =>
    new Set(vehiculos.lista.filter((v) => !v.enTaller && (v.sale ?? true)).map((v) => v.id));
  /*
    CONDUCTOR DEL DÍA (2026-12-02, plan `PLAN-vehiculos-hoy-conductor.md`): los conductores con turno
    ese día y, al abrir, lo ya confirmado o el habitual con turno de cada vehículo que sale.
  */
  const conTurno = conductoresConTurno(resumen.conductores);
  const borradorInicial = (): BorradorVehiculos => {
    const salen = salenPorDefecto();
    return borradorVacio(salen, conductoresIniciales(vehiculos.lista, salen, conTurno));
  };
  const [borrador, setBorrador] = useState<BorradorVehiculos>(borradorInicial);

  /* DÍAS SEGUIDOS SIN LIBRE: la matriz del mes de Turnos, en lectura. Si falla, no hay aviso. Cuenta
     desde la fecha de la jornada (D5): un tramo que ya terminó no se avisa. */
  const [conRacha, setConRacha] = useState<string[]>([]);
  const [maximoRacha, setMaximoRacha] = useState<number | null>(null);
  useEffect(() => {
    let vigente = true;
    const conTurno = new Set(CONFIG_CONDUCTORES.modoConductores?.conTurno ?? []);
    TurnosConductoresService.obtenerMatriz(fecha.slice(0, 7))
      .then((matriz) => {
        if (!vigente) return;
        setMaximoRacha(matriz.maxDiasSinLibre ?? null);
        const desde = matriz.dias ? indiceDesdeHoy(matriz.dias, fecha) : 0;
        setConRacha(conductoresConRachaLarga(matriz.personas, matriz.maxDiasSinLibre, conTurno, desde));
      })
      .catch(() => {
        // Sin la matriz no hay aviso: la jornada se prepara igual.
      });
    return () => {
      vigente = false;
    };
  }, [fecha]);

  /** Antes de crear paradas: ¿alguna placa ya tiene traslados ese día? La parada no los retira. */
  const aceptaImpacto = async (nuevas: VehiculoDelDia[]): Promise<boolean> => {
    const afectados: { placa: string; tramos: TramoAfectadoPorParada[] }[] = [];
    for (const vehiculo of nuevas) {
      const tramos = await TransporteService.impactoMantenimiento(vehiculo.id, fecha, fecha);
      if (tramos.length > 0) afectados.push({ placa: vehiculo.placa, tramos });
    }
    if (afectados.length === 0) return true;
    return mensaje.confirmar({
      titulo: "Vehículos con traslados asignados",
      mensaje: (
        <div className="flex flex-col gap-2">
          <p>La parada no retira estos traslados: reasígnelos en el paso 2.</p>
          <ul className="list-disc pl-5">
            {afectados.flatMap(({ placa, tramos }) =>
              tramos.map((tramo) => (
                <li key={`${placa}-${tramo.operativoId}-${tramo.horaInicio}`}>
                  <span className="app-id">{placa}</span> · <span className="app-id">{tramo.identificador}</span> (
                  {rangoHora12(tramo.horaInicio, tramo.horaFin)})
                </li>
              )),
            )}
          </ul>
        </div>
      ),
      textoPrincipal: "Enviar a taller igual",
    });
  };

  /**
   * «Confirmar»: primero las paradas y después el mismo `PUT` de los que salen. Si una parada falla,
   * no se envía el `PUT` y el error del servidor se muestra tal cual (regla 7).
   */
  const confirmar = async () => {
    const nuevas = vehiculos.lista.filter((v) => borrador.taller.has(v.id));
    const aQuitar = vehiculos.lista.flatMap((v) =>
      borrador.quitar.has(v.id) && v.parada ? [{ vehiculoId: v.id, paradaId: v.parada.id }] : [],
    );
    const ids = [...borrador.salen];
    let huboParadas = false;
    setGuardando(true);
    try {
      if (nuevas.length > 0 && !(await aceptaImpacto(nuevas))) return;
      for (const vehiculo of nuevas) {
        await TransporteService.registrarMantenimiento(vehiculo.id, {
          desde: fecha,
          hasta: fecha,
          motivo: borrador.taller.get(vehiculo.id),
        });
        huboParadas = true;
      }
      for (const { vehiculoId, paradaId } of aQuitar) {
        await TransporteService.retirarMantenimiento(vehiculoId, paradaId);
        huboParadas = true;
      }
      await JornadaDafService.confirmarVehiculos(fecha, ids, paresDelBorrador(borrador));
      setCorrigiendo(false);
      setModalAbierto(false);
      const taller = nuevas.length > 0 ? ` · ${nuevas.length} en taller` : "";
      onAviso(`Vehículos confirmados: ${ids.length} ${ids.length === 1 ? "sale" : "salen"} hoy${taller}.`);
      await onRecargar();
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudieron confirmar los vehículos" });
      // Lo que ya se guardó en Flota se ve al releer.
      if (huboParadas) await onRecargar();
    } finally {
      setGuardando(false);
    }
  };

  /** Por qué un vehículo en taller no sale del taller desde aquí; `null` = sí puede. */
  const motivoFijo = (vehiculo: VehiculoDelDia): string | null => {
    if (!vehiculo.enTaller) return null;
    if (!paradaDeUnDia(vehiculo, fecha)) return textoTallerEnFlota(vehiculo);
    return puedeMantenimiento ? null : MOTIVO_SIN_MANTENIMIENTO;
  };

  const accionDe = (requisito: Requisito): ReactNode => {
    const accion = requisito.accion;
    if (!accion) return null;
    switch (accion.tipo) {
      case "VER_MATRIZ":
        return verMatriz ? (
          <ButtonLink to={`/home/cuadro/matriz?fecha=${fecha}`} variante="outline" tamano="sm">
            Ver Matriz Consolidada
          </ButtonLink>
        ) : requisito.estado === "OK" ? null : (
          <span className="text-xs text-ayuda">Pendiente de aprobación por la Dirección</span>
        );
      case "IR_TURNOS":
        return (
          <ButtonLink to={`/home/administracion/turnos-conductores?fecha=${fecha}`} variante="outline" tamano="sm">
            Ir a Turnos
          </ButtonLink>
        );
      case "COMPLETAR_CONDUCTOR":
        return (
          <Button variante="outline" tamano="sm" onClick={() => setCompletando(accion.conductorId)}>
            Completar
          </Button>
        );
      default:
        return null;
    }
  };

  const enlaceFlota = verFlota ? (
    <ButtonLink to="/home/administracion/flota?tab=conductores&filtro=incompletos" variante="outline" tamano="sm">
      Completar en Flota
    </ButtonLink>
  ) : null;

  const sinFecha = preparacion.licencias?.sinFecha ?? [];
  const vencidas = preparacion.licencias?.vencidas ?? [];
  const licenciasPorRevisar = sinFecha.length + vencidas.length > 0;

  /* VEHÍCULOS: pendiente sin confirmar o corrigiendo. Si no se edita, se lee lo del servidor. */
  const vehiculosOk = preparacion.requisitos.some((r) => r.clave === "VEHICULOS" && r.estado === "OK");
  const pendienteVehiculos = !vehiculosOk || corrigiendo;
  const editable = puedeDeclarar && pendienteVehiculos;
  const vista: BorradorVehiculos = editable ? borrador : borradorInicial();
  const cuenta = resumenVehiculos(vehiculos.lista, vista);
  const salen = vista.salen.size;
  const faltanConductor = sinConductorQueSalen(vehiculos.lista, vista).length;
  const motivoSinConductor =
    faltanConductor > 0
      ? `${faltanConductor} ${faltanConductor === 1 ? "vehículo sale" : "vehículos salen"} sin conductor: elíjalo en «Gestionar vehículos».`
      : null;
  const textoConfirmar = guardando ? "Guardando…" : `Confirmar · ${salen} ${salen === 1 ? "sale" : "salen"}`;

  const lineaVehiculos = (
    <span data-resumen-vehiculos>
      <b className="text-exito-texto">
        {cuenta.sale} {cuenta.sale === 1 ? "sale" : "salen"}
      </b>{" "}
      · {cuenta.conConductor} con conductor · {cuenta["no-sale"]} no {cuenta["no-sale"] === 1 ? "sale" : "salen"} ·{" "}
      {cuenta.taller} en taller
    </span>
  );

  const accionVehiculos = !puedeDeclarar ? null : pendienteVehiculos ? (
    <div className="flex flex-wrap items-center gap-2">
      {corrigiendo && (
        <Button variante="ghost" tamano="sm" onClick={() => setCorrigiendo(false)}>
          Cancelar
        </Button>
      )}
      <Button variante="outline" tamano="sm" onClick={() => setModalAbierto(true)}>
        Gestionar vehículos
      </Button>
      <Button
        variante="primary"
        tamano="sm"
        cargando={guardando && !modalAbierto}
        motivoDeshabilitado={motivoSinConductor}
        onClick={() => void confirmar()}
      >
        {textoConfirmar}
      </Button>
    </div>
  ) : (
    <Button
      variante="outline"
      tamano="sm"
      onClick={() => {
        setBorrador(borradorInicial());
        setCorrigiendo(true);
        setModalAbierto(true);
      }}
    >
      Ver o corregir
    </Button>
  );

  /* Los renglones: los del servidor (sin la ventana) y los avisos nuevos, que no bloquean. */
  const renglones: Renglon[] = [];
  for (const requisito of preparacion.requisitos) {
    if (requisito.clave === "VENTANA") continue;
    if (requisito.clave === "VEHICULOS") {
      renglones.push({
        clave: "VEHICULOS",
        nivel: pendienteVehiculos ? "bloquea" : "ok",
        titulo: pendienteVehiculos ? "Vehículos de hoy" : "Vehículos confirmados",
        distintivo: pendienteVehiculos ? { texto: "pendiente · bloquea", tono: "bloquea" } : null,
        detalle: lineaVehiculos,
        accion: accionVehiculos,
      });
      continue;
    }
    // El cuadro aún sin aprobar no bloquea (el servidor ya lo da por listo): se dice quién aprueba.
    const cuadroPorAprobar =
      requisito.clave === "CUADRO" && requisito.estado === "OK" && requisito.accion?.tipo === "VER_MATRIZ";
    // Con licencias que revisar, «Datos de conductores completos» no se muestra como completo (sus
    // avisos de licencias, debajo, sí).
    const ocultar = requisito.clave === "CONDUCTORES" && requisito.estado === "OK" && licenciasPorRevisar;
    if (!ocultar)
      renglones.push({
        clave: requisito.clave,
        nivel: requisito.estado === "OK" ? "ok" : "bloquea",
        titulo: requisito.titulo,
        detalle: cuadroPorAprobar ? (
          <>
            {requisito.detalle}{" "}
            <span className="block text-xs text-ayuda" data-ayuda-cuadro>
              Puede planificar ahora; las hojas de ruta se emiten cuando la Dirección apruebe.
            </span>
          </>
        ) : (
          requisito.detalle
        ),
        accion: accionDe(requisito),
        distintivo: cuadroPorAprobar
          ? { texto: "Pendiente de aprobación de Dirección", tono: "neutro" }
          : requisito.estado === "OK"
            ? null
            : { texto: "bloquea", tono: "bloquea" },
      });
    if (requisito.clave === "TURNOS" && conRacha.length > 0) {
      renglones.push({
        clave: "RACHA",
        nivel: "aviso",
        distintivo: { texto: "no bloquea", tono: "neutro" },
        titulo: `${conRacha.length} ${conRacha.length === 1 ? "conductor supera" : "conductores superan"} ${maximoRacha ? `${maximoRacha} días seguidos` : "el máximo de días seguidos"} sin libre`,
        detalle: listaDeNombres(conRacha),
        accion: (
          <ButtonLink
            to={`/home/administracion/turnos-conductores?fecha=${fecha}&corregir=descansos`}
            variante="outline"
            tamano="sm"
          >
            Corregir descansos
          </ButtonLink>
        ),
      });
    }
    if (requisito.clave === "CONDUCTORES") {
      if (vencidas.length > 0) {
        renglones.push({
          clave: "LICENCIAS_VENCIDAS",
          nivel: "bloquea",
          distintivo: { texto: "no bloquea", tono: "neutro" },
          titulo: `Licencias vencidas (${vencidas.length})`,
          detalle: listaDeNombres(vencidas.map((c) => c.nombre)),
          accion: enlaceFlota,
        });
      }
      if (sinFecha.length > 0) {
        renglones.push({
          clave: "LICENCIAS_SIN_FECHA",
          nivel: "aviso",
          distintivo: { texto: "no bloquea", tono: "neutro" },
          titulo: `Licencias sin fecha de vencimiento (${sinFecha.length})`,
          detalle: listaDeNombres(sinFecha.map((c) => c.nombre)),
          accion: enlaceFlota,
        });
      }
    }
  }

  /* EL PIE: qué falta, o listo con los avisos que quedan. Corregir los vehículos cuenta como pendiente. */
  const faltan = [
    ...preparacion.requisitos
      .filter((r) => r.clave !== "VENTANA" && r.estado !== "OK")
      .map((r) => TEXTO_FALTA[r.clave] ?? r.titulo.toLowerCase()),
    ...(corrigiendo && vehiculosOk ? [TEXTO_FALTA.VEHICULOS] : []),
  ];
  const listos = preparacion.listos && !corrigiendo;
  const avisos = renglones.filter((r) => r.distintivo?.tono === "neutro").length;
  const enLectura = !ventana.abierta;

  return (
    <TarjetaPaso
      numero={1}
      titulo="Preparar la jornada"
      descripcion="Revise que todo esté listo. Cada punto pendiente tiene su acción al lado."
      pie={
        <>
          <p className="text-13 text-ayuda" role="status" data-pie-paso>
            {!listos ? (
              <>
                <b className="text-error-texto">Falta:</b> {faltan.join(" · ")}
              </>
            ) : (
              <>
                <b className="text-exito-texto">✓ Listo para asignar</b>
                {avisos > 0 &&
                  ` · quedan ${avisos} ${avisos === 1 ? "aviso que no bloquea" : "avisos que no bloquean"}`}
                {enLectura && ". La asignación todavía no abre: puede revisar en modo lectura."}
              </>
            )}
          </p>
          <Button
            variante="primary"
            motivoDeshabilitado={!listos ? "Resuelva los puntos que bloquean para continuar." : null}
            onClick={onContinuar}
          >
            Continuar a asignar →
          </Button>
        </>
      }
    >
      <ul className="flex flex-col divide-y divide-base-300">
        {renglones.map((renglon) => {
          const nivel = NIVEL[renglon.nivel];
          const distintivo = renglon.distintivo;
          return (
            <li
              key={renglon.clave}
              className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              data-requisito={renglon.clave}
              data-nivel={renglon.nivel}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-semibold ${nivel.clase}`}
                  aria-hidden="true"
                >
                  {nivel.simbolo}
                </span>
                <div className="flex flex-col">
                  <span className="font-semibold text-app-strong">
                    <span className="sr-only">{distintivo?.tono === "neutro" ? "Aviso, no bloquea" : nivel.texto}: </span>
                    {renglon.titulo}
                    {distintivo && (
                      <Badge
                        variante={VARIANTE_DISTINTIVO[distintivo.tono]}
                        className="ml-2"
                        data-distintivo={distintivo.tono}
                      >
                        {distintivo.texto}
                      </Badge>
                    )}
                  </span>
                  <span className="text-13 text-ayuda">{renglon.detalle}</span>
                </div>
              </div>
              {renglon.accion}
            </li>
          );
        })}
      </ul>

      {modalAbierto && editable && (
        <ModalVehiculosDelDia
          fecha={fecha}
          lista={vehiculos.lista}
          conductores={conTurno}
          borrador={borrador}
          onBorrador={setBorrador}
          motivoSinTaller={puedeMantenimiento ? null : MOTIVO_SIN_MANTENIMIENTO}
          motivoFijo={motivoFijo}
          restablecido={borradorRestablecido(vehiculos.lista, conTurno)}
          guardando={guardando}
          onConfirmar={() => void confirmar()}
          onCerrar={() => setModalAbierto(false)}
        />
      )}

      {completando !== null && (
        <CompletarConductor
          conductorId={completando}
          onCerrar={() => setCompletando(null)}
          onGuardado={(texto) => {
            setCompletando(null);
            onAviso(texto);
            void onRecargar();
          }}
        />
      )}
    </TarjetaPaso>
  );
};

export default PasoPreparar;

/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: PasoEmitir.tsx
 * Responsabilidad: Paso 4. Resumen de la jornada y emisión de una hoja de ruta por conductor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EMITIR DEJA CONSTANCIA, NO GENERA EL PDF. El servidor guarda la huella de los tramos de cada
 * conductor al emitir; si después se asigna, quita o cambia uno, la hoja vuelve sola a «Pendiente
 * (cambio posterior)». El PDF se sigue generando al momento con «Ver hoja» (uno por vehículo).
 *
 * La hoja de ruta es el INSUMO: la orden de movilización oficial y su número se emiten en el sistema
 * de órdenes de movilización. La emisión no depende de la ventana de la DAF.
 *
 * DESIGN SYSTEM (2026-11-26): estado de cada hoja en `StatusBadge`, tramos en `Badge` recortados con
 * su `title`, horarios en 12 horas y el vacío en `EmptyState`. El resumen son cuatro `KpiCard`
 * informativas (sin `onClick`), cada una con su icono y su tono.
 *
 * «FINALIZAR TRANSPORTE» (2026-12-11, flujo secuencial, D5). Arriba del resumen: la DAF da por
 * cargado el transporte y el cuadro pasa a «Listo para aprobar»; sin esto la Dirección no firma.
 * Se apaga con lo que falta («Faltan N operativos sin conductor o vehículo», `estadoFinalizar`,
 * espejo del 409) y se habilita con «✓ Listo · N sin cubrir». Finalizado, lo dice en verde; si
 * después una corrección deja algo pendiente, el servidor lo devuelve y el botón vuelve.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useState, type FC } from "react";

import ReporteDistribucion from "./ReporteDistribucion.tsx";
import TarjetaPaso from "./TarjetaPaso.tsx";
import type { NombreIcono } from "../../common/Iconos.tsx";
import Alert from "../../ui/Alert.tsx";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import EmptyState from "../../ui/EmptyState.tsx";
import KpiCard, { type TonoKpi } from "../../ui/KpiCard.tsx";
import SegmentedControl from "../../ui/SegmentedControl.tsx";
import StatusBadge from "../../ui/StatusBadge.tsx";
import type {
  ConductorJornada,
  EstadoHojaRuta,
  ResumenJornadaDaf,
} from "../../../interfaces/JornadaDaf.ts";
import { JornadaDafService } from "../../../services/jornadaDaf.service.ts";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { descargarArchivo } from "../../../utils/banner.util.ts";
import { mensaje } from "../../../utils/mensaje.ts";
import { estadoFinalizar, nombreDeGaraje } from "../../../utils/planificarDia.util.ts";
import { nombreTipoTransporte } from "../../../utils/tipoTransporte.util.ts";
import { formatHorarioOperativo } from "../../../utils/horarioOperativo.util.ts";

type PasoEmitirProps = {
  fecha: string;
  resumen: ResumenJornadaDaf;
  onRecargar: () => Promise<ResumenJornadaDaf | null>;
  onVolver: () => void;
  onAviso: (mensaje: string) => void;
};

/** El estado de la hoja en palabras: `StatusBadge` decide su variante por el diccionario único. */
const ESTADO_HOJA: Record<EstadoHojaRuta, string> = {
  PENDIENTE: "Pendiente",
  EMITIDA: "Emitida",
  PENDIENTE_CAMBIO: "Pendiente (cambio posterior)",
};

const NOTA_MOVILIZACION =
  "La orden de movilización oficial y su número se emiten en el sistema de órdenes de movilización.";

const PasoEmitir: FC<PasoEmitirProps> = ({ fecha, resumen, onRecargar, onVolver, onAviso }) => {
  const { totales } = resumen;
  const [emitiendo, setEmitiendo] = useState<number | "todas" | null>(null);
  /** «Hojas de ruta» o «Reporte de distribución» (2026-12-02, plan `PLAN-reporte-distribucion.md`). */
  const [vista, setVista] = useState<"hojas" | "reporte">("hojas");
  const [finalizando, setFinalizando] = useState(false);
  const finalizar = estadoFinalizar(resumen);
  const textoSinCubrir =
    finalizar.sinCubrir === 0
      ? ""
      : ` · ${finalizar.sinCubrir} sin cubrir con motivo`;

  const finalizarTransporte = async () => {
    setFinalizando(true);
    try {
      await JornadaDafService.finalizar(fecha);
      onAviso("Transporte finalizado · enviado a Dirección.");
      await onRecargar();
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo finalizar el transporte" });
    } finally {
      setFinalizando(false);
    }
  };

  const conHoja = resumen.conductores.filter(
    (c): c is ConductorJornada & { hojaRuta: NonNullable<ConductorJornada["hojaRuta"]> } =>
      c.hojaRuta !== null,
  );
  const todasEmitidas =
    conHoja.length > 0 && conHoja.every((c) => c.hojaRuta.estado === "EMITIDA");

  const emitir = async (conductorId?: number) => {
    setEmitiendo(conductorId ?? "todas");
    try {
      const respuesta = await JornadaDafService.emitir(fecha, conductorId);
      onAviso(
        `${respuesta.emitidas} ${respuesta.emitidas === 1 ? "hoja de ruta emitida" : "hojas de ruta emitidas"}.`,
      );
      await onRecargar();
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudieron emitir las hojas de ruta" });
    } finally {
      setEmitiendo(null);
    }
  };

  const verHoja = async (vehiculoId: number, placa: string) => {
    try {
      const pdf = await PlanificacionService.hojaDeRuta(fecha, vehiculoId);
      descargarArchivo(pdf, `hoja-ruta-${placa}-${fecha}.pdf`);
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo descargar la hoja de ruta" });
    }
  };

  /** Los tramos del conductor, como chips: «8:00 AM – 4:30 PM · OCPMO-001 · Calderón · Completo». */
  const tramosDe = (conductorId: number) =>
    resumen.operativos.flatMap((operativo) =>
      operativo.tramos
        .filter((t) => t.conductorId === conductorId)
        .map((t) => ({
          id: t.id,
          texto: [
            formatHorarioOperativo(t.horaInicio, t.horaFin),
            operativo.identificador,
            operativo.zonal,
            nombreTipoTransporte(operativo.tipoTransporte),
          ]
            .filter(Boolean)
            .join(" · "),
        })),
    );

  /**
   * «PMA7056 · guarda en Garaje Centro», con lo declarado en el paso 3: el NOMBRE del garaje del
   * catálogo (`resumen.garajes`), o la sugerencia si aún no se declaró.
   */
  const guardaDe = (conductor: ConductorJornada): string => {
    const guarda = resumen.finDelDia.find((f) => conductor.vehiculoIds.includes(f.vehiculoId));
    const ubicacionId = guarda?.declarada?.ubicacionId ?? guarda?.ubicacionId ?? null;
    const garaje =
      resumen.garajes.find((g) => g.id === ubicacionId)?.nombre ??
      guarda?.declarada?.ubicacion ??
      guarda?.ubicacion ??
      null;
    const donde =
      guarda?.declarada?.tipo === "DOMICILIO"
        ? "parqueadero autorizado"
        : garaje
          ? nombreDeGaraje(garaje)
          : null;
    return [conductor.placa, donde ? `guarda en ${donde}` : null].filter(Boolean).join(" · ");
  };

  // Resumen informativo: `KpiCard` sin `onClick` (no filtra nada). El tono acompaña al texto.
  const tarjetas: {
    titulo: string;
    valor: string;
    detalle: string;
    icono: NombreIcono;
    tono: TonoKpi;
  }[] = [
    {
      titulo: "Operativos cubiertos",
      icono: "checklist",
      tono: totales.sinConductor > 0 ? "warning" : "success",
      valor: `${totales.cubiertos} de ${totales.operativos}`,
      detalle:
        totales.sinConductor > 0 ? `${totales.sinConductor} sin conductor` : "Todos cubiertos",
    },
    {
      titulo: "Conductores en uso",
      icono: "jornadaConductores",
      tono: "primary",
      valor: String(totales.conductoresEnUso),
      detalle:
        totales.libresEnUso > 0
          ? `Incluye ${totales.libresEnUso} de libre`
          : "Sin conductores de libre",
    },
    {
      titulo: "Vehículos en uso",
      icono: "flota",
      tono: "info",
      valor: `${totales.vehiculosEnUso} de ${totales.vehiculosDisponibles}`,
      detalle: totales.enTaller > 0 ? `${totales.enTaller} en taller` : "Ninguno en taller",
    },
    {
      titulo: "Avisos",
      icono: "alerta",
      tono: totales.avisos > 0 ? "warning" : "success",
      valor: String(totales.avisos),
      detalle: totales.avisos === 0 ? "Sin avisos" : "En los carriles de los conductores",
    },
  ];

  return (
    <TarjetaPaso
      numero={4}
      titulo="Emitir hojas de ruta"
      descripcion="Revise el resumen y emita una hoja por conductor. Es el insumo de la orden de movilización."
      extremo={
        <Button
          variante="primary"
          cargando={emitiendo === "todas"}
          deshabilitado={emitiendo !== null}
          motivoDeshabilitado={
            todasEmitidas
              ? "Todas las hojas de ruta ya están emitidas."
              : conHoja.length === 0
                ? "Ningún conductor tiene tramos asignados."
                : null
          }
          onClick={() => void emitir()}
        >
          {todasEmitidas
            ? "✓ Hojas emitidas"
            : emitiendo === "todas"
              ? "Emitiendo…"
              : "Emitir todas las hojas de ruta"}
        </Button>
      }
      pie={
        <>
          <Button variante="outline" onClick={onVolver}>
            ← Volver
          </Button>
          <p className="text-13 text-ayuda">{NOTA_MOVILIZACION}</p>
        </>
      }
    >
      {resumen.finalizado ? (
        <Alert variante="success" titulo="Transporte finalizado">
          <span data-transporte-finalizado="">
            El cuadro está listo para que Dirección lo apruebe y firme{textoSinCubrir}.
          </span>
        </Alert>
      ) : (
        <Alert
          variante={finalizar.motivo ? "warning" : "info"}
          titulo="Finalizar transporte"
          accion={
            <Button
              variante="primary"
              cargando={finalizando}
              deshabilitado={finalizando}
              motivoDeshabilitado={finalizar.motivo}
              onClick={() => void finalizarTransporte()}
            >
              Finalizar transporte
            </Button>
          }
        >
          <span data-finalizar-transporte="">
            {finalizar.motivo
              ? finalizar.faltan.length > 0 && resumen.habilitacion?.habilitado !== false
                ? `${finalizar.motivo}: ${finalizar.faltan.map((o) => o.identificador).join(", ")}.`
                : `${finalizar.motivo}.`
              : `✓ Listo${textoSinCubrir}. Al finalizar, el cuadro pasa a Dirección para su aprobación.`}
          </span>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tarjetas.map((tarjeta) => (
          <KpiCard
            key={tarjeta.titulo}
            etiqueta={tarjeta.titulo}
            valor={tarjeta.valor}
            detalle={tarjeta.detalle}
            icono={tarjeta.icono}
            tono={tarjeta.tono}
          />
        ))}
      </div>

      <SegmentedControl
        id="vista-paso-emitir"
        etiqueta="Vista del paso 4"
        etiquetaOculta
        opciones={[
          { valor: "hojas", nombre: "Hojas de ruta" },
          { valor: "reporte", nombre: "Reporte de distribución" },
        ]}
        valor={vista}
        onCambiar={(valor) => setVista(valor === "reporte" ? "reporte" : "hojas")}
      />

      {vista === "reporte" ? (
        <ReporteDistribucion fecha={fecha} resumen={resumen} onAviso={onAviso} />
      ) : conHoja.length === 0 ? (
        <EmptyState
          icono="transporte"
          titulo="Ningún conductor tiene tramos asignados: no hay hojas de ruta que emitir."
        />
      ) : (
        <ul className="flex flex-col gap-2" aria-label="Hojas de ruta por conductor">
          {conHoja.map((conductor) => {
            const estado = ESTADO_HOJA[conductor.hojaRuta.estado];
            const emitida = conductor.hojaRuta.estado === "EMITIDA";
            return (
              <li
                key={conductor.id}
                className="flex flex-col gap-3 rounded-card border border-base-300 p-3 lg:flex-row lg:items-center"
                data-testid={`hoja-${conductor.id}`}
              >
                <div className="flex min-w-0 flex-col lg:w-60">
                  <span className="font-semibold text-app-strong">{conductor.nombre}</span>
                  <span className="text-xs text-ayuda">{guardaDe(conductor)}</span>
                </div>
                <ul className="flex flex-1 flex-wrap gap-1">
                  {tramosDe(conductor.id).map((tramo) => (
                    <li key={tramo.id} className="min-w-0 max-w-full">
                      <Badge variante="ghost" className="max-w-full" title={tramo.texto}>
                        <span className="min-w-0 break-words">{tramo.texto}</span>
                      </Badge>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge estado={estado} />
                  {emitida ? (
                    conductor.vehiculoIds.map((vehiculoId) => {
                      const placa =
                        resumen.vehiculos.lista.find((v) => v.id === vehiculoId)?.placa ??
                        String(vehiculoId);
                      return (
                        <Button
                          key={vehiculoId}
                          variante="outline"
                          tamano="sm"
                          onClick={() => void verHoja(vehiculoId, placa)}
                          aria-label={`Ver hoja de ${conductor.nombre} · ${placa}`}
                        >
                          Ver hoja
                        </Button>
                      );
                    })
                  ) : (
                    <Button
                      variante="soft"
                      tamano="sm"
                      cargando={emitiendo === conductor.id}
                      deshabilitado={emitiendo !== null}
                      onClick={() => void emitir(conductor.id)}
                      aria-label={`Emitir la hoja de ${conductor.nombre}`}
                    >
                      {emitiendo === conductor.id ? "Emitiendo…" : "Emitir"}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </TarjetaPaso>
  );
};

export default PasoEmitir;

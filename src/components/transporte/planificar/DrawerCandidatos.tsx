/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: DrawerCandidatos.tsx
 * Responsabilidad: Asignar, cambiar o quitar el conductor de UN operativo, eligiendo entre los
 *                  conductores sugeridos con su motivo en palabras.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA LISTA Y SU ORDEN SON DEL SERVIDOR (`GET /transporte/candidatos/:operativoId`): disponibles,
 * fuera de turno, no disponibles y, al final, el asignado actual. Cada fila dice POR QUÉ con la
 * frase del servidor tal cual (regla 7) y su botón lo dice otra vez (regla 6):
 *
 *   · Disponible        → «Asignar» (primario).
 *   · Fuera de turno    → «Asignar igual» (ámbar): se puede, y el aviso queda en su carril.
 *   · Ocupado / de libre sin activar → «No disponible», deshabilitado. Con «Usar conductores de
 *     libre» activa, el de libre ofrece «Activar y asignar» (exige el motivo de las horas extra).
 *
 * Asignar va por `POST /transporte/tramos/asignar` (el mismo que reasigna un operativo ya cubierto);
 * quitar, por un `DELETE` por cada tramo con conductor. Propios medios y pedir priorización se
 * conservan como acciones secundarias, en el pie.
 *
 * CAJÓN ESTÁNDAR (2026-10-16, mensajes estándar). Era un `MarcoModal`; es un `DrawerLateral` `lg` en
 * modo lectura —cada fila actúa por sí sola, no hay un «Guardar»—: «Asignación actual» y
 * «Conductores sugeridos» en secciones, el error del servidor con sus motivos sobre el pie y
 * «Quitar asignación» confirmado con `MensajeModal` peligro (si el servidor rechaza, el error queda
 * en ese mismo modal). Mientras una acción corre, el cajón no se cierra.
 *
 * LA PLACA SE PUEDE CAMBIAR (sustitución de flota, 2026-10-15). Cada candidato asignable trae la
 * placa que propone el servidor; «Cambiar vehículo» pide, SOLO para ese candidato,
 * `POST /transporte/evaluar/vehiculos` y abre un desplegable con la flota del día evaluada para
 * él: las placas que darían 409 van deshabilitadas con su motivo en la opción («— en taller»,
 * «— ocupada por …»), las de aviso se eligen y el aviso se lee debajo. Se envía la elegida; «Sin
 * vehículo» manda `null` y el mensaje lo dice («falta la placa»). La DAF sigue escribiendo solo
 * conductor y placa (RN-40).
 *
 * REPARTO DE CARGA (2026-10-30), el mismo del personal del registro. Cada candidato lleva su
 * etiqueta «Carga baja/media/alta» y «Ver reparto de carga» (con su semáforo) abre, como VISTA del
 * mismo cajón (regla 18: un cajón a la vez), `RepartoCarga` en modo «consulta»: solo se mira, se
 * asigna desde la lista. Al asignar a alguien con «Carga Alta» sale un aviso breve INFORMATIVO
 * (`avisoCargaAlta`): no frena ni pregunta. Nada de esto añade un campo a lo que se envía (RN-40).
 *
 * DESIGN SYSTEM (2026-11-26): `ui/Drawer` en lectura con sus `Card`, categorías y carga en `Badge`,
 * el vehículo en `Field` + `Select`, placas e identificadores con `app-id` y horarios en 12 horas.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useMemo, useRef, useState, type FC } from "react";

import BadgeCarga from "../../cuadro/BadgeCarga.tsx";
import BotonRepartoCarga from "../../cuadro/BotonRepartoCarga.tsx";
import RepartoCarga from "../../cuadro/RepartoCarga.tsx";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import Card from "../../ui/Card.tsx";
import ConfirmDialog from "../../ui/ConfirmDialog.tsx";
import Drawer from "../../ui/Drawer.tsx";
import EmptyState from "../../ui/EmptyState.tsx";
import Field from "../../ui/Field.tsx";
import Input from "../../ui/Input.tsx";
import Select from "../../ui/Select.tsx";
import Skeleton from "../../ui/Skeleton.tsx";
import type { VarianteBadge } from "../../ui/estados.ts";
import type {
  AnfitrionCompartible,
  Candidato,
  EvaluacionDeVehiculos,
  OperativoJornada,
  RespuestaCandidatos,
  RespuestaCompartibles,
} from "../../../interfaces/JornadaDaf.ts";
import { JornadaDafService } from "../../../services/jornadaDaf.service.ts";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { TransporteService } from "../../../services/transporte.service.ts";
import {
  motivosDelServidor,
  presentarError,
} from "../../../utils/errorApi.util.ts";
import {
  filaDeCandidato,
  motivoPlacaNoElegible,
  textoConductor,
  textoOpcionVehiculo,
} from "../../../utils/planificarDia.util.ts";
import {
  avisoCargaAlta,
  conteoSemaforo,
  hayCargaCalculada,
} from "../../../utils/personal.util.ts";
import { nombreTipoTransporte } from "../../../utils/tipoTransporte.util.ts";
import {
  avisoAsignacionDelRegistro,
  identificadorParaDaf,
  tambienAtiende,
} from "../../../utils/registroDaf.util.ts";
import {
  accionCompartir,
  detalleMismaUnidad,
  intencionParaLaDaf,
  textoAsientos,
} from "../../../utils/compartirUnidad.util.ts";
import { toast } from "../../../utils/mensaje.ts";
import { formatHorarioOperativo } from "../../../utils/horarioOperativo.util.ts";

type DrawerCandidatosProps = {
  fecha: string;
  operativo: OperativoJornada;
  soloLectura: boolean;
  motivoBloqueo: string | null;
  /** Con «Usar conductores de libre» activa, un libre se puede activar (con motivo) y asignar. */
  usarLibres: boolean;
  /**
   * Compartir unidad (2026-10-19): los operativos que viajan en la unidad de ÉSTE. Quitar su
   * asignación los deja sin conductor, y la confirmación lo dice.
   */
  invitados?: string[];
  onCerrar: () => void;
  /** Tras asignar, quitar o declarar: la pantalla vuelve a leer la jornada. */
  onHecho: (mensaje: string) => void;
};

/**
 * La categoría en un distintivo con su nombre (regla 6). El color va en el distintivo, que tiene
 * contraste verificado (docs/estilos.md); el motivo, en texto pleno o secundario.
 */
const CATEGORIA: Record<Candidato["categoria"], { texto: string; distintivo: VarianteBadge; motivo: string }> = {
  DISPONIBLE: { texto: "Disponible", distintivo: "success", motivo: "text-app-strong" },
  COMPARTE: { texto: "Misma unidad", distintivo: "outline", motivo: "text-app-strong" },
  FUERA_TURNO: { texto: "Fuera de turno", distintivo: "warning", motivo: "text-app-strong" },
  OCUPADO: { texto: "No disponible", distintivo: "ghost", motivo: "text-ayuda" },
  LIBRE_INACTIVO: { texto: "De libre", distintivo: "ghost", motivo: "text-ayuda" },
};

const DrawerCandidatos: FC<DrawerCandidatosProps> = ({
  fecha,
  operativo,
  soloLectura,
  motivoBloqueo,
  usarLibres,
  invitados = [],
  onCerrar,
  onHecho,
}) => {
  const [datos, setDatos] = useState<RespuestaCandidatos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<{ texto: string; motivos: string[] } | null>(null);
  /** El libre que se está por activar, y el motivo que exige la activación (horas extra). */
  const [activando, setActivando] = useState<number | null>(null);
  const [motivoActivacion, setMotivoActivacion] = useState("");
  /** Las placas evaluadas por candidato: se piden solo al pulsar «Cambiar vehículo». */
  const [placas, setPlacas] = useState<
    Record<number, EvaluacionDeVehiculos | "cargando" | { error: string }>
  >({});
  /** La placa elegida por candidato, si cambió la propuesta (`null` = sin vehículo). */
  const [elegidas, setElegidas] = useState<Record<number, number | null>>({});
  /** «Quitar asignación» pidió confirmar. */
  const [confirmandoQuitar, setConfirmandoQuitar] = useState(false);
  /**
   * COMPARTIR UNIDAD (2026-10-19): con qué operativos ya asignados puede viajar éste. Si la
   * consulta falla, la sección no aparece y el resto del cajón funciona igual.
   */
  const [compartibles, setCompartibles] = useState<RespuestaCompartibles | null>(null);
  /** Lo que avisó el servidor al quitar (invitados que quedaron sin conductor). */
  const avisosAlQuitar = useRef<string[]>([]);
  /** «Ver reparto de carga» abierto: el cuerpo del cajón pasa a la vista del reparto. */
  const [verReparto, setVerReparto] = useState(false);
  const botonRepartoRef = useRef<HTMLButtonElement>(null);

  const candidatos = useMemo(() => datos?.candidatos ?? [], [datos]);
  const hayCarga = hayCargaCalculada(candidatos);
  const filasReparto = useMemo(() => candidatos.map(filaDeCandidato), [candidatos]);
  const cuotaReparto = candidatos.find((c) => c.cuotaJusta !== undefined)?.cuotaJusta;
  const volverDelReparto = () => {
    setVerReparto(false);
    // Devuelve el foco al botón que abrió la vista (§8 accesibilidad).
    requestAnimationFrame(() => botonRepartoRef.current?.focus());
  };

  /** Aviso breve informativo si el conductor elegido tiene «Carga Alta» (2026-10-30). */
  const avisarCarga = (candidato: Candidato) => {
    const aviso = avisoCargaAlta([candidato]);
    if (aviso) toast.info(aviso.titulo, { texto: aviso.texto });
  };

  useEffect(() => {
    let vigente = true;
    PlanificacionService.compartibles(operativo.id)
      .then((respuesta) => {
        if (vigente) setCompartibles(respuesta);
      })
      .catch(() => {
        // Silencioso: sin la lista no se ofrece compartir; asignar sigue disponible.
      });
    return () => {
      vigente = false;
    };
  }, [operativo.id]);

  useEffect(() => {
    let vigente = true;
    JornadaDafService.candidatos(fecha, operativo.id)
      .then((respuesta) => {
        if (vigente) setDatos(respuesta);
      })
      .catch((fallo: unknown) => {
        if (vigente) setError({ texto: presentarError(fallo).mensaje, motivos: [] });
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, operativo.id]);

  const ejecutar = async (accion: () => Promise<string>) => {
    setTrabajando(true);
    setError(null);
    try {
      onHecho(await accion());
    } catch (fallo: unknown) {
      setError({ texto: presentarError(fallo).mensaje, motivos: motivosDelServidor(fallo) });
    } finally {
      setTrabajando(false);
    }
  };

  /** La placa con la que se asigna: la elegida o, si no se cambió, la propuesta. */
  const vehiculoDe = (candidato: Candidato): number | null =>
    candidato.conductorId in elegidas ? elegidas[candidato.conductorId] : candidato.vehiculoId;

  const cambiarVehiculo = (candidato: Candidato) => {
    const id = candidato.conductorId;
    setPlacas((antes) => ({ ...antes, [id]: "cargando" }));
    PlanificacionService.evaluarVehiculos({
      fecha,
      operativoIds: [operativo.id],
      conductorId: id,
    })
      .then((evaluacion) => setPlacas((antes) => ({ ...antes, [id]: evaluacion })))
      .catch((fallo: unknown) =>
        setPlacas((antes) => ({ ...antes, [id]: { error: presentarError(fallo).mensaje } })),
      );
  };

  /** Sin placa, el mensaje dice que falta: el operativo sigue pendiente hasta tenerla. */
  const sinPlaca = (candidato: Candidato): string =>
    vehiculoDe(candidato) === null ? " sin vehículo: falta la placa" : "";

  const asignar = (candidato: Candidato) =>
    void ejecutar(async () => {
      await PlanificacionService.asignar({
        fecha,
        operativoIds: [operativo.id],
        conductorId: candidato.conductorId,
        vehiculoId: vehiculoDe(candidato),
      });
      avisarCarga(candidato);
      return `${identificadorParaDaf(operativo)} asignado a ${candidato.nombre}${sinPlaca(candidato)}.`;
    });

  /** Activar a un libre (horas extra, con su motivo) y asignarle el operativo. */
  const activarYAsignar = (candidato: Candidato) =>
    void ejecutar(async () => {
      await PlanificacionService.activar(fecha, candidato.conductorId, motivoActivacion.trim());
      await PlanificacionService.asignar({
        fecha,
        operativoIds: [operativo.id],
        conductorId: candidato.conductorId,
        vehiculoId: vehiculoDe(candidato),
      });
      avisarCarga(candidato);
      return `${candidato.nombre} queda activado (horas extra) y asignado a ${identificadorParaDaf(operativo)}${sinPlaca(candidato)}.`;
    });

  /**
   * Lo corre la confirmación: si el servidor rechaza, lanza y el error queda en el mismo modal. Al
   * terminar, `onHecho` cierra el cajón con su aviso.
   */
  const quitar = async () => {
    avisosAlQuitar.current = [];
    for (const tramo of operativo.tramos.filter((t) => t.conductorId !== null)) {
      const { aviso } = await PlanificacionService.quitar(tramo.id);
      if (aviso) avisosAlQuitar.current.push(aviso);
    }
  };

  /** Viajar en la unidad de un operativo ya asignado: mismo conductor y misma placa (RN-40). */
  const compartirCon = (anfitrion: AnfitrionCompartible, alCompartir?: () => void) =>
    void ejecutar(async () => {
      const { compartidoCon, aviso } = await PlanificacionService.compartir(
        operativo.id,
        anfitrion.operativoId,
      );
      // «La misma unidad» (2026-10-19): si un traslado propio quedó pendiente, se dice aparte.
      if (aviso) toast.advertencia("Falta un traslado por asignar", { texto: aviso });
      alCompartir?.();
      return `${identificadorParaDaf(operativo)} comparte la unidad de ${compartidoCon.identificador} (${anfitrion.conductor.nombre} · ${anfitrion.vehiculo.placa}).`;
    });

  /**
   * «Comparte unidad con X» (2026-10-21): el conductor ya lleva un traslado con el que este operativo
   * viaja en su misma unidad. Es la misma acción de la sección «Compartir unidad».
   */
  const compartirDesdeCandidato = (candidato: Candidato) => {
    const con = candidato.compartirCon;
    if (!con) return;
    const anfitrion = compartibles?.anfitriones.find((a) => a.operativoId === con.operativoId);
    if (anfitrion) {
      compartirCon(anfitrion, () => avisarCarga(candidato));
      return;
    }
    void ejecutar(async () => {
      const { compartidoCon, aviso } = await PlanificacionService.compartir(
        operativo.id,
        con.operativoId,
      );
      if (aviso) toast.advertencia("Falta un traslado por asignar", { texto: aviso });
      avisarCarga(candidato);
      return `${identificadorParaDaf(operativo)} comparte la unidad de ${compartidoCon.identificador} (${candidato.nombre}${candidato.placa ? ` · ${candidato.placa}` : ""}).`;
    });
  };

  const propiosMedios = () =>
    void ejecutar(async () => {
      const resultado = await TransporteService.declararPropiosMedios(operativo.id);
      return `${resultado.identificador} se cubrirá por propios medios.`;
    });

  const priorizar = () =>
    void ejecutar(async () => {
      const solicitud = await PlanificacionService.pedirPriorizacion(operativo.id);
      return `Solicitud de priorización enviada a ${solicitud.rolRequerido}${
        solicitud.creada ? "" : " (ya estaba abierta)"
      }.`;
    });

  const bloqueo = soloLectura
    ? (motivoBloqueo ?? "La ventana de asignación no está abierta")
    : undefined;
  const actual = datos?.actual ?? null;
  const subtitulo = [
    operativo.formulario,
    formatHorarioOperativo(operativo.horaInicio, operativo.horaFin),
    operativo.zonal,
    nombreTipoTransporte(operativo.tipoTransporte),
    operativo.esMacrooperativo ? "Macrooperativo (vehículo exclusivo)" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  /** «Cambiar vehículo» y, una vez pedidas, las placas del día evaluadas para ese candidato. */
  const selectorVehiculo = (candidato: Candidato) => {
    const puedeCambiar =
      !candidato.actual &&
      !soloLectura &&
      (candidato.asignable || (candidato.categoria === "LIBRE_INACTIVO" && usarLibres));
    if (!puedeCambiar) return null;
    const estado = placas[candidato.conductorId];
    if (estado === undefined) {
      return (
        <Button
          variante="ghost"
          tamano="sm"
          className="self-start"
          deshabilitado={trabajando}
          onClick={() => cambiarVehiculo(candidato)}
          aria-label={`Cambiar vehículo de ${candidato.nombre}`}
        >
          Cambiar vehículo
        </Button>
      );
    }
    if (estado === "cargando") {
      return (
        <span className="text-xs text-ayuda" role="status">
          Buscando vehículos…
        </span>
      );
    }
    if ("error" in estado) {
      return (
        <span className="text-xs text-error-texto" role="alert">
          {estado.error}
        </span>
      );
    }
    const elegidoId = vehiculoDe(candidato);
    const elegido = estado.vehiculos.find((v) => v.vehiculoId === elegidoId) ?? null;
    const avisos = (elegido?.motivos ?? []).filter((m) => m.tipo === "AVISO");
    const idSelect = `vehiculo-candidato-${candidato.conductorId}`;
    return (
      <Field
        etiqueta={`Vehículo de ${candidato.nombre}`}
        htmlFor={idSelect}
        className="sm:max-w-xs"
        senal={
          <>
            {elegidoId === null && (
              <span className="text-xs text-ayuda">
                ⚠ Sin vehículo: el operativo sigue pendiente hasta tener placa.
              </span>
            )}
            {avisos.map((aviso) => (
              <span key={aviso.codigo} className="text-xs text-ayuda">
                ⚠ {aviso.mensaje}
              </span>
            ))}
          </>
        }
      >
        <Select
          compacto
          value={elegidoId === null ? "" : String(elegidoId)}
          disabled={trabajando}
          onChange={(evento) =>
            setElegidas((antes) => ({
              ...antes,
              [candidato.conductorId]:
                evento.target.value === "" ? null : Number(evento.target.value),
            }))
          }
        >
          <option value="">Sin vehículo (falta la placa)</option>
          {estado.vehiculos.map((vehiculo) => (
            <option
              key={vehiculo.vehiculoId}
              value={vehiculo.vehiculoId}
              disabled={motivoPlacaNoElegible(vehiculo) !== null}
            >
              {textoOpcionVehiculo(vehiculo)}
              {vehiculo.propuesto ? " · propuesta" : ""}
            </option>
          ))}
        </Select>
      </Field>
    );
  };

  const boton = (candidato: Candidato) => {
    if (candidato.actual) {
      return <Badge variante="info">Asignado hoy</Badge>;
    }
    if (candidato.categoria === "LIBRE_INACTIVO" && usarLibres && !soloLectura) {
      return (
        <Button
          variante="soft"
          tamano="sm"
          deshabilitado={trabajando}
          onClick={() => {
            setActivando(candidato.conductorId);
            setMotivoActivacion("");
          }}
        >
          Activar y asignar
        </Button>
      );
    }
    if (candidato.categoria === "COMPARTE" && candidato.compartirCon) {
      return (
        <Button
          variante="soft"
          tamano="sm"
          deshabilitado={trabajando}
          motivoDeshabilitado={bloqueo}
          onClick={() => compartirDesdeCandidato(candidato)}
          aria-label={`Compartir unidad con ${candidato.compartirCon.identificador} (${candidato.nombre})`}
        >
          Compartir unidad
        </Button>
      );
    }
    // Quien no puede tomarlo se MUESTRA apagado y con su motivo (regla 14), no con un rótulo
    // «No disponible» que repetía en gris lo que ya dice la línea del motivo.
    if (!candidato.asignable) {
      return (
        <Button
          variante="soft"
          tamano="sm"
          motivoDeshabilitado={candidato.motivo || "No disponible para este operativo."}
          aria-label={`Asignar a ${candidato.nombre}`}
        >
          Asignar
        </Button>
      );
    }
    const fuera = candidato.categoria === "FUERA_TURNO";
    return (
      <Button
        variante="soft"
        tamano="sm"
        deshabilitado={trabajando}
        motivoDeshabilitado={bloqueo}
        onClick={() => asignar(candidato)}
        aria-label={`${fuera ? "Asignar igual" : "Asignar"} a ${candidato.nombre}`}
      >
        {fuera ? "Asignar igual" : "Asignar"}
      </Button>
    );
  };

  return (
    <Drawer
      abierto
      titulo={`${actual ? "Cambiar" : "Asignar"} conductor · ${identificadorParaDaf(operativo)}`}
      subtitulo={subtitulo}
      // Compartir unidad (2026-10-19): lo que pidió quien registró, para que la DAF lo vea.
      // Registro por zonas (2026-10-28): las zonas que también atiende y que la asignación es de todos.
      ayuda={
        [
          intencionParaLaDaf(operativo),
          tambienAtiende(operativo.registro),
          avisoAsignacionDelRegistro(operativo.registro),
        ]
          .filter(Boolean)
          .join(" ") || undefined
      }
      ancho="lg"
      modo="lectura"
      guardando={trabajando}
      onCerrar={onCerrar}
      errorServidor={
        error && (
          <div className="flex flex-col gap-1">
            <span>{error.texto}</span>
            {error.motivos.map((motivo) => (
              <span key={motivo} className="text-xs">
                ✕ {motivo}
              </span>
            ))}
          </div>
        )
      }
      accionesPie={
        !actual && (
          <>
            <Button
              variante="outline"
              deshabilitado={trabajando}
              motivoDeshabilitado={bloqueo}
              onClick={propiosMedios}
            >
              Propios medios
            </Button>
            <Button
              variante="outline"
              deshabilitado={trabajando}
              motivoDeshabilitado={bloqueo}
              onClick={priorizar}
            >
              Pedir priorización
            </Button>
          </>
        )
      }
    >
      {verReparto ? (
        // REPARTO DE CARGA: una VISTA del mismo cajón, con «← Volver» (no un segundo cajón).
        <div className="flex flex-col gap-3">
          <Button
            variante="ghost"
            tamano="sm"
            icono="atras"
            className="self-start"
            onClick={volverDelReparto}
          >
            Volver a los conductores
          </Button>
          <RepartoCarga
            personas={filasReparto}
            cuota={cuotaReparto}
            idsAgregados={actual ? [actual.conductorId] : []}
            modo="consulta"
          />
        </div>
      ) : (
      <>
      {actual && (
        <Card
          titulo="Asignación actual"
          rejilla={false}
          accion={
            <Button
              variante="softError"
              tamano="sm"
              deshabilitado={trabajando}
              motivoDeshabilitado={bloqueo}
              onClick={() => setConfirmandoQuitar(true)}
            >
              Quitar asignación
            </Button>
          }
        >
          <p className="text-sm text-app-strong">Asignado hoy a {actual.nombre}</p>
        </Card>
      )}

      {!actual && compartibles && compartibles.anfitriones.length > 0 && (
        <Card
          titulo="Compartir unidad"
          descripcion="Operativos ya asignados con los que puede viajar en la misma unidad."
          rejilla={false}
        >
          <ul className="flex flex-col divide-y divide-base-300" aria-label="Compartir unidad">
            {compartibles.anfitriones.map((anfitrion) => (
              <li
                key={anfitrion.operativoId}
                className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between"
                data-testid={`compartible-${anfitrion.operativoId}`}
              >
                <div className="flex min-w-0 flex-col">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="app-id">{anfitrion.identificador}</span>
                    {anfitrion.solicitado && <Badge variante="outline">Solicitado por el registrante</Badge>}
                  </span>
                  <span className="text-xs text-ayuda">
                    {[
                      anfitrion.conductor.nombre,
                      anfitrion.vehiculo.placa,
                      // Los asientos de cada momento de la unidad (2026-10-21).
                      textoAsientos(anfitrion),
                      formatHorarioOperativo(anfitrion.horaInicio, anfitrion.horaFin),
                    ].join(" · ")}
                  </span>
                  {/* «La misma unidad» (2026-10-19): qué harían juntos y si la unidad hace lo propio. */}
                  {detalleMismaUnidad(anfitrion) && (
                    <span
                      className="text-xs text-app-strong"
                      data-testid={`misma-unidad-${anfitrion.operativoId}`}
                    >
                      {detalleMismaUnidad(anfitrion)}
                    </span>
                  )}
                  {!anfitrion.compatible && anfitrion.motivo && (
                    <span className="text-13 text-ayuda">{anfitrion.motivo}</span>
                  )}
                </div>
                <Button
                  variante="soft"
                  tamano="sm"
                  deshabilitado={trabajando}
                  motivoDeshabilitado={
                    bloqueo ??
                    (anfitrion.compatible ? null : (anfitrion.motivo ?? "No pueden compartir la unidad."))
                  }
                  onClick={() => compartirCon(anfitrion)}
                  aria-label={`${accionCompartir(anfitrion)} con ${anfitrion.identificador}`}
                >
                  {accionCompartir(anfitrion)}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card
        titulo="Conductores sugeridos"
        descripcion="Los más convenientes primero."
        rejilla={false}
        accion={
          hayCarga && (
            <BotonRepartoCarga
              ref={botonRepartoRef}
              onClick={() => setVerReparto(true)}
              expandido={verReparto}
              conteo={conteoSemaforo(candidatos)}
            />
          )
        }
      >
        {cargando && <Skeleton filas={4} etiqueta="Buscando conductores…" />}
        {datos && datos.candidatos.length === 0 && (
          <EmptyState icono="jornadaConductores" titulo="No hay conductores activos para esta jornada." />
        )}
        {datos && datos.candidatos.length > 0 && (
          <ul className="flex flex-col divide-y divide-base-300" aria-label="Conductores sugeridos">
            {datos.candidatos.map((candidato) => (
              <li
                key={candidato.conductorId}
                className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between"
                data-testid={`candidato-${candidato.conductorId}`}
              >
                <div className="flex min-w-0 flex-col">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-app-strong">{candidato.nombre}</span>
                    <Badge variante={CATEGORIA[candidato.categoria].distintivo}>
                      {CATEGORIA[candidato.categoria].texto}
                    </Badge>
                    {/* La MISMA etiqueta de carga del personal (regla 6: con texto). */}
                    {candidato.nivelFatiga && <BadgeCarga nivel={candidato.nivelFatiga} />}
                  </span>
                  <span className="text-xs text-ayuda">{textoConductor(candidato)}</span>
                  <span className={`text-13 ${CATEGORIA[candidato.categoria].motivo}`}>
                    {candidato.motivo}
                  </span>
                  {candidato.avisos.map((aviso) => (
                    <span key={aviso} className="text-xs text-ayuda">
                      ⚠ {aviso}
                    </span>
                  ))}
                  {selectorVehiculo(candidato)}
                </div>
                {boton(candidato)}
                {activando === candidato.conductorId && (
                  <div className="flex w-full flex-col gap-2 sm:w-72">
                    <Field etiqueta="Motivo de la activación" obligatorio>
                      <Input
                        type="text"
                        compacto
                        value={motivoActivacion}
                        maxLength={200}
                        onChange={(e) => setMotivoActivacion(e.target.value)}
                      />
                    </Field>
                    <Button
                      variante="primary"
                      tamano="sm"
                      deshabilitado={trabajando}
                      motivoDeshabilitado={
                        motivoActivacion.trim() === "" ? "Escriba el motivo de la activación." : null
                      }
                      onClick={() => activarYAsignar(candidato)}
                    >
                      Confirmar activación
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      </>
      )}

      {actual && (
        <ConfirmDialog
          abierto={confirmandoQuitar}
          variante="peligro"
          titulo={`¿Quitar la asignación de ${identificadorParaDaf(operativo)}?`}
          mensaje={`${actual.nombre} deja de cubrirlo y el operativo vuelve a quedar sin conductor.${
            invitados.length > 0
              ? ` ${invitados.length === 1 ? "1 operativo que comparte esta unidad quedará" : `${invitados.length} operativos que comparten esta unidad quedarán`} sin conductor: ${invitados.join(", ")}.`
              : ""
          }`}
          textoSecundario="No quitar"
          textoPrincipal="Sí, quitar"
          tituloError="No se pudo quitar la asignación"
          onPrincipal={quitar}
          onSecundario={() => setConfirmandoQuitar(false)}
          onExito={() => {
            setConfirmandoQuitar(false);
            onHecho(
              [`${identificadorParaDaf(operativo)} vuelve a quedar sin conductor.`, ...avisosAlQuitar.current].join(
                " ",
              ),
            );
          }}
        />
      )}
    </Drawer>
  );
};

export default DrawerCandidatos;

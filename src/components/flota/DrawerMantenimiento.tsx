/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Mantenimiento de vehículos
 * Archivo: DrawerMantenimiento.tsx
 * Responsabilidad: «Programar mantenimiento» de un vehículo desde la pestaña Vehículos de Flota:
 *                  la parada nueva y las paradas que ya tiene. RN-DAF-05.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-31 · cajón estándar 2026-10-15 · pestaña Vehículos 2026-10-20
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * DESDE EL 2026-10-20 (plan «flota-mantenimiento-baja», D4) ES UN SOLO CAJÓN `md`, abierto desde la
 * fila del vehículo, que reemplaza a los dos de la página retirada («Ver paradas» y «Registrar
 * parada»):
 *
 *   · Sección «Parada»: Desde*, Hasta* (no anterior a Desde) y Motivo* (`MOTIVOS_PARADA`), con la
 *     ayuda «Durante la parada el vehículo no se ofrecerá en Planificar el día.».
 *   · «Cita en el taller (opcional)», plegada: taller, hora y zonal. Con hora, la cita crea la TAREA
 *     «Llevar a taller» para un conductor (Fase 5); por eso no se retiró.
 *   · Sección «Paradas programadas»: las del vehículo, con su estado y sus acciones (Marcar en
 *     taller / listo, Eliminar con confirmación).
 *
 * VALIDACIONES ANTES DE GUARDAR:
 *   · Un cruce con otra parada del mismo vehículo se dice en rojo («Se cruza con la parada del … al
 *     … (motivo)») y apaga Guardar: es el espejo del 409 `VEHICULO_OCUPADO`, que sigue de respaldo.
 *   · Si la placa ya tiene traslados asignados en el rango (`impactoMantenimiento`), un
 *     `MensajeModal` de advertencia los nombra: la parada NO los retira y se reasignan en «Planificar
 *     el día» (el mismo criterio que la ausencia de un conductor). «Programar igual» la guarda.
 *
 * COMPARTIDO CON «VEHÍCULOS DE HOY» (2026-12-03, decisión A): «Taller» en Planificar abre ESTE cajón
 * encima del modal (`sobreModal`, kicker «Planificar el día · Vehículos de hoy», Desde y Hasta con la
 * jornada). Con `onProgramado` quien lo abre da su propio aviso (la reasignación del conductor) en vez
 * de «Mantenimiento programado». Sin `zonales`, las carga él. Un solo registro de taller: el de Flota.
 *
 * «PARADAS PROGRAMADAS» (2026-12-03, `ordenarParadas`): las abiertas por fecha, las próximas primero;
 * las que ya pasaron sin cerrar llevan «Sin cerrar» y solo «Marcar listo» / «Eliminar»; la que cubre la
 * jornada (`fechaJornada`) va resaltada con «Cubre la jornada»; las LISTO, en «Historial», plegado.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Drawer` con una `Card` por sección, el motivo y la zonal
 * en `Select` del DS dentro de `Field`, botones `ui/Button` y las dos confirmaciones (traslados
 * asignados y eliminar la parada) con `mensaje.confirmar`. La hora del traslado se lee «8:00 AM».
 *
 * LAS FECHAS SON `DateTextInput` (cadena AAAA-MM-DD), NO `DateInput`: aquél convierte a `Date` y en
 * Quito —UTC−5— eso desplaza la fecha un día. Regla 12 de CLAUDE.md.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Field, Formik } from "formik";
import { useCallback, useEffect, useRef, useState, type FC } from "react";

import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import CampoDs from "../ui/Field.tsx";
import Drawer, { type EstadoPie } from "../ui/Drawer.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import Input from "../ui/Input.tsx";
import Select from "../ui/Select.tsx";
import Skeleton from "../ui/Skeleton.tsx";
import TimePicker from "../ui/TimePicker.tsx";
import Card from "../ui/Card.tsx";
import EnfocarPrimerError from "../forms/EnfocarPrimerError.tsx";
import { esquemaMantenimiento } from "../../config/validationSchemas.ts";
import type { TramoAfectadoPorParada } from "../../interfaces/Flota.ts";
import type {
  EstadoMantenimiento,
  MantenimientoVehiculo,
  Vehiculo,
} from "../../interfaces/Transporte.ts";
import { CatalogoCuadroService } from "../../services/catalogoCuadro.service.ts";
import { PlanificacionService } from "../../services/planificacion.service.ts";
import { TransporteService } from "../../services/transporte.service.ts";
import { fechaLarga } from "../../utils/ausencias.util.ts";
import { formatHora12 } from "../../utils/horario.util.ts";
import { presentarError } from "../../utils/errorApi.util.ts";
import { textoPorCompletar } from "../../utils/estadoPieDrawer.util.ts";
import {
  hoyEnGuayaquil,
  MOTIVOS_PARADA,
  NOMBRE_ESTADO_PARADA,
  normalizarPlaca,
  ordenarParadas,
  paradaQueSeCruza,
  textoCruceParada,
} from "../../utils/flota.util.ts";
import { mensaje, toast } from "../../utils/mensaje.ts";

export type ValoresMantenimiento = {
  desde: string;
  hasta: string;
  motivo: string;
  taller: string;
  hora: string;
  /** Zonal del taller: con hora, destino de la TAREA «Llevar a taller» (Fase 5). */
  zonalTallerId: string;
};

/** Aviso de la tarea que generará la cita: el texto exacto que se ve en el cajón. */
export const AVISO_TAREA_TALLER =
  "Se creará la tarea “Llevar a taller” en la planificación de ese día.";

export const AYUDA_PARADA = "Durante la parada el vehículo no se ofrecerá en Planificar el día.";

/** El id del formulario: el pie del cajón (fuera del `<form>`) lo envía con `formId`. */
const ID_FORMULARIO = "form-mantenimiento";

/**
 * Transiciones admitidas (Fase 5): PROGRAMADO → EN_TALLER o LISTO; EN_TALLER → LISTO o vuelve a
 * PROGRAMADO; LISTO es final. El servidor las vuelve a validar.
 */
const TRANSICIONES: Record<EstadoMantenimiento, { a: EstadoMantenimiento; texto: string }[]> = {
  PROGRAMADO: [
    { a: "EN_TALLER", texto: "Marcar en taller" },
    { a: "LISTO", texto: "Marcar listo" },
  ],
  EN_TALLER: [
    { a: "LISTO", texto: "Marcar listo" },
    { a: "PROGRAMADO", texto: "Volver a programado" },
  ],
  LISTO: [],
};

/** «OCPMO-001-21-OCT-2026 · 21/10/2026 de 8:00 AM a 4:30 PM». */
const textoTramo = (tramo: TramoAfectadoPorParada): string =>
  `${tramo.identificador} · ${fechaLarga(tramo.fecha)} de ${formatHora12(tramo.horaInicio)} a ${formatHora12(tramo.horaFin)}`;

/** Lo que se programó, para quien abrió el cajón (`onProgramado`). */
export type ParadaProgramada = { desde: string; hasta: string; motivo: string };

type DrawerMantenimientoProps = {
  /** Lo que el cajón usa del vehículo: Flota pasa su ficha; Planificar, el vehículo del día. */
  vehiculo: Pick<Vehiculo, "id" | "placa" | "tipo">;
  /** Con lo que nace «Desde» (y «Hasta», si no viene `hastaInicial`): la fecha de «Estado el día» o la jornada. */
  desdeInicial: string;
  hastaInicial?: string;
  /** Sin ellas, el cajón las carga (Planificar no las tiene a mano). */
  zonales?: { id: number; nombre: string }[];
  /** El antetítulo; por omisión, el de la pantalla actual. */
  kicker?: string;
  /** La jornada de Planificar: resalta la parada que la cubre. */
  fechaJornada?: string;
  /** Encima del modal desde el que se abrió (`Drawer sobreModal`). */
  sobreModal?: boolean;
  /** Programada la parada: reemplaza a «Mantenimiento programado» y a `onCambio` (avisa y relee quien abrió). */
  onProgramado?: (parada: ParadaProgramada) => void;
  /** Tras guardar, cambiar el estado o eliminar: la página relee disponibilidad, calendario y KPIs. */
  onCambio: () => void;
  onCerrar: () => void;
};

const DrawerMantenimiento: FC<DrawerMantenimientoProps> = ({
  vehiculo,
  desdeInicial,
  hastaInicial,
  zonales: zonalesDados,
  kicker,
  fechaJornada,
  sobreModal = false,
  onProgramado,
  onCambio,
  onCerrar,
}) => {
  const placa = normalizarPlaca(vehiculo.placa);
  const [zonalesCargadas, setZonalesCargadas] = useState<{ id: number; nombre: string }[]>([]);
  const zonales = zonalesDados ?? zonalesCargadas;
  const [verHistorial, setVerHistorial] = useState(false);
  const resaltada = useRef<HTMLLIElement>(null);
  const [paradas, setParadas] = useState<MantenimientoVehiculo[] | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [conCita, setConCita] = useState(false);

  const cargarParadas = useCallback(async () => {
    try {
      setParadas(await TransporteService.listarMantenimientos(vehiculo.id));
    } catch {
      setParadas([]);
    }
  }, [vehiculo.id]);

  useEffect(() => {
    void cargarParadas();
  }, [cargarParadas]);

  // La parada que cubre la jornada se trae a la vista al cargar.
  useEffect(() => {
    resaltada.current?.scrollIntoView?.({ block: "nearest" });
  }, [paradas]);

  // Sin zonales dadas (Planificar), se cargan aquí; si el catálogo falla, la cita va sin zonal.
  useEffect(() => {
    if (zonalesDados) return;
    void CatalogoCuadroService.listarZonales()
      .then((lista) => setZonalesCargadas(lista.map((zonal) => ({ id: zonal.id, nombre: zonal.nombre }))))
      .catch(() => setZonalesCargadas([]));
  }, [zonalesDados]);

  const guardar = async (valores: ValoresMantenimiento) => {
    setGuardando(true);
    setErrorServidor(null);
    try {
      await TransporteService.registrarMantenimiento(vehiculo.id, {
        desde: valores.desde,
        hasta: valores.hasta,
        motivo: valores.motivo,
        // Los opcionales se omiten en blanco: una cadena vacía guardaría un taller que se llama «».
        taller: valores.taller.trim() || undefined,
        hora: valores.hora.trim() || undefined,
        zonalTallerId: valores.zonalTallerId === "" ? undefined : Number(valores.zonalTallerId),
      });
      // Con `onProgramado`, quien abrió da el aviso y relee (una sola vez); si no, lo de siempre.
      if (onProgramado) onProgramado({ desde: valores.desde, hasta: valores.hasta, motivo: valores.motivo });
      else {
        toast.exito(`Mantenimiento de ${placa} programado`);
        onCambio();
      }
      onCerrar();
    } catch (fallo: unknown) {
      setErrorServidor(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  };

  /** Antes de guardar, ¿la placa ya tiene traslados en el rango? Si sí, se pregunta. */
  const revisarYGuardar = async (valores: ValoresMantenimiento) => {
    setGuardando(true);
    setErrorServidor(null);
    let tramos: TramoAfectadoPorParada[] = [];
    try {
      tramos = await TransporteService.impactoMantenimiento(vehiculo.id, valores.desde, valores.hasta);
    } catch (fallo: unknown) {
      setGuardando(false);
      setErrorServidor(presentarError(fallo).mensaje);
      return;
    }
    setGuardando(false);
    if (tramos.length > 0) {
      // La parada no retira los traslados: se pregunta antes y «Programar igual» la guarda.
      void mensaje.confirmar({
        variante: "advertencia",
        titulo: `¿Programar la parada de ${placa}?`,
        mensaje: (
          <div className="flex flex-col gap-2">
            <p>
              {tramos.length === 1
                ? "Tiene 1 traslado asignado en esas fechas."
                : `Tiene ${tramos.length} traslados asignados en esas fechas.`}{" "}
              La parada no los retira: reasígnelos en «Planificar el día».
            </p>
            <ul className="list-disc pl-5 text-sm">
              {tramos.map((tramo) => (
                <li key={`${tramo.operativoId}-${tramo.fecha}-${tramo.horaInicio}`}>{textoTramo(tramo)}</li>
              ))}
            </ul>
          </div>
        ),
        textoPrincipal: "Programar igual",
        tituloError: "No se pudo programar el mantenimiento",
        onPrincipal: () => guardar(valores),
      });
      return;
    }
    await guardar(valores);
  };

  const cambiarEstado = async (parada: MantenimientoVehiculo, estado: EstadoMantenimiento) => {
    setGuardando(true);
    try {
      await PlanificacionService.cambiarEstadoMantenimiento(vehiculo.id, parada.id, estado);
      await cargarParadas();
      onCambio();
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo cambiar el estado de la parada" });
    } finally {
      setGuardando(false);
    }
  };

  /** Si el servidor lo rechaza, lanza: el error queda en el modal de la confirmación. */
  const eliminar = async (parada: MantenimientoVehiculo) => {
    await TransporteService.retirarMantenimiento(vehiculo.id, parada.id);
    toast.exito(`La parada de ${placa} se eliminó.`);
    await cargarParadas();
    onCambio();
  };

  /** «¿Eliminar la parada?» con `mensaje.confirmar`: el rechazo del servidor queda en el modal. */
  const pedirEliminar = (parada: MantenimientoVehiculo) => {
    void mensaje.confirmar({
      variante: "peligro",
      titulo: "¿Eliminar la parada?",
      mensaje: `La parada del ${fechaLarga(parada.desde)} al ${fechaLarga(parada.hasta)} se eliminará y el vehículo volverá a ofrecerse en esas fechas.`,
      textoPrincipal: "Sí, eliminar",
      tituloError: "No se pudo eliminar la parada",
      onPrincipal: () => eliminar(parada),
    });
  };

  const ordenadas = ordenarParadas(paradas ?? [], hoyEnGuayaquil(), fechaJornada ?? null);

  /** Una parada con su estado y sus acciones; la abierta, con «Sin cerrar» o «Cubre la jornada». */
  const filaParada = (
    parada: MantenimientoVehiculo,
    marcas: { sinCerrar: boolean; cubreJornada: boolean } = { sinCerrar: false, cubreJornada: false },
  ) => {
    const estado = parada.estado ?? "PROGRAMADO";
    // Pasada y sin cerrar: solo se cierra o se elimina (no tiene sentido llevarla al taller).
    const transiciones = marcas.sinCerrar
      ? TRANSICIONES[estado].filter((t) => t.a === "LISTO")
      : TRANSICIONES[estado];
    return (
      <li
        key={parada.id}
        ref={marcas.cubreJornada ? resaltada : undefined}
        data-parada={parada.id}
        data-cubre-jornada={marcas.cubreJornada || undefined}
        data-sin-cerrar={marcas.sinCerrar || undefined}
        className={`flex flex-col gap-1.5 rounded-field border px-3 py-2 ${marcas.cubreJornada ? "border-warning bg-warning/10" : "border-base-300"}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-app-strong">
            {fechaLarga(parada.desde)} al {fechaLarga(parada.hasta)}
          </span>
          <StatusBadge estado={NOMBRE_ESTADO_PARADA[estado]} />
          {marcas.sinCerrar && <Badge variante="warning">Sin cerrar</Badge>}
          {marcas.cubreJornada && <Badge variante="info">Cubre la jornada</Badge>}
        </div>
        <span className="text-xs text-app-muted">
          {[parada.motivo, parada.taller, parada.hora].filter(Boolean).join(" · ") || "Sin motivo registrado"}
        </span>
        <div className="flex flex-wrap justify-end gap-1.5">
          {transiciones.map((t) => (
            <Button
              key={t.a}
              variante="outline"
              tamano="sm"
              deshabilitado={guardando}
              onClick={() => void cambiarEstado(parada, t.a)}
            >
              {t.texto}
            </Button>
          ))}
          <Button
            variante="softError"
            tamano="sm"
            icono="eliminar"
            deshabilitado={guardando}
            aria-label={`Eliminar la parada del ${parada.desde} al ${parada.hasta}`}
            onClick={() => pedirEliminar(parada)}
          >
            Eliminar
          </Button>
        </div>
      </li>
    );
  };

  const iniciales: ValoresMantenimiento = {
    desde: desdeInicial,
    hasta: hastaInicial ?? desdeInicial,
    motivo: "",
    taller: "",
    hora: "",
    zonalTallerId: "",
  };

  return (
    <>
      <Formik<ValoresMantenimiento>
        initialValues={iniciales}
        validationSchema={esquemaMantenimiento}
        onSubmit={(valores) => void revisarYGuardar(valores)}
      >
        {({ values, errors, touched, dirty, submitCount, handleSubmit, setFieldValue }) => {
          const faltan = [
            values.desde ? null : "desde",
            values.hasta ? null : "hasta",
            values.motivo ? null : "motivo",
          ].filter((campo): campo is string => campo !== null);
          const cruce =
            values.desde && values.hasta && values.hasta >= values.desde
              ? paradaQueSeCruza(paradas ?? [], values.desde, values.hasta)
              : null;
          const textoCruce = cruce ? textoCruceParada(cruce) : null;
          const conErrores = Object.keys(errors).length > 0;

          const estadoPie: EstadoPie =
            faltan.length > 0
              ? submitCount > 0
                ? { tono: "error", texto: `Falta: ${faltan.join(", ")}` }
                : { tono: "pendiente", texto: textoPorCompletar(faltan.length) }
              : textoCruce
                ? { tono: "error", texto: "La parada se cruza con otra" }
                : submitCount > 0 && conErrores
                  ? { tono: "error", texto: "Revise los campos marcados" }
                  : { tono: "listo", texto: "Listo para programar" };

          return (
            <Drawer
              abierto
              ancho="md"
              titulo="Programar mantenimiento"
              kicker={kicker}
              sobreModal={sobreModal}
              subtitulo={
                <>
                  <span className="app-id">{placa}</span>
                  {vehiculo.tipo ? ` · ${vehiculo.tipo}` : ""}
                </>
              }
              onCerrar={onCerrar}
              sucio={dirty}
              guardando={guardando}
              formId={ID_FORMULARIO}
              textoGuardar="Programar"
              estadoPie={estadoPie}
              motivoGuardar={textoCruce}
              guardarPendiente={faltan.length > 0}
              errorServidor={errorServidor}
            >
              <form
                id={ID_FORMULARIO}
                className="flex flex-col gap-4"
                noValidate
                onSubmit={(evento) => {
                  evento.preventDefault();
                  if (textoCruce) return;
                  handleSubmit();
                }}
              >
                <EnfocarPrimerError />
                <Card rejilla titulo="Parada" descripcion={AYUDA_PARADA} obligatoria>
                  <CampoDs etiqueta="Desde" obligatorio error={touched.desde ? (errors.desde ?? null) : null}>
                    <Field as={Input} type="date" name="desde" />
                  </CampoDs>
                  <CampoDs etiqueta="Hasta" obligatorio error={touched.hasta ? (errors.hasta ?? null) : null}>
                    <Field as={Input} type="date" name="hasta" />
                  </CampoDs>
                  {textoCruce && (
                    <p
                      role="alert"
                      className="text-sm text-error-texto md:col-span-2"
                    >
                      {textoCruce}
                    </p>
                  )}
                  <CampoDs
                    etiqueta="Motivo"
                    requerido
                    ancha
                    error={submitCount > 0 ? (errors.motivo ?? null) : null}
                  >
                    <Field as={Select} compacto name="motivo" aria-label="Motivo">
                      <option value="">Elija el motivo…</option>
                      {MOTIVOS_PARADA.map((motivo) => (
                        <option key={motivo} value={motivo}>
                          {motivo}
                        </option>
                      ))}
                    </Field>
                  </CampoDs>
                </Card>

                <Card rejilla
                  titulo="Cita en el taller (opcional)"
                  descripcion="El taller, la hora y su zonal se pueden completar después."
                  accion={
                    <Button
                      variante="ghost"
                      tamano="sm"
                      aria-expanded={conCita}
                      onClick={() => setConCita((antes) => !antes)}
                    >
                      {conCita ? "Ocultar" : "Agregar cita"}
                    </Button>
                  }
                >
                  {conCita && (
                    <>
                      <CampoDs etiqueta="Taller" error={touched.taller ? (errors.taller ?? null) : null}>
                        <Field as={Input} name="taller" placeholder="AMBACAR" />
                      </CampoDs>
                      <TimePicker
                        etiqueta="Hora de la cita"
                        valor={values.hora}
                        onCambio={(hora) => void setFieldValue("hora", hora)}
                        error={touched.hora ? (errors.hora ?? null) : null}
                      />
                      <CampoDs
                        etiqueta="Zonal del taller"
                        ancha
                        ayuda="Con hora de la cita, se crea la tarea «Llevar a taller» para asignarla a un conductor."
                      >
                        <Field as={Select} compacto name="zonalTallerId" aria-label="Zonal del taller">
                          <option value="">Sin zonal</option>
                          {zonales.map((zonal) => (
                            <option key={zonal.id} value={zonal.id}>
                              {zonal.nombre}
                            </option>
                          ))}
                        </Field>
                      </CampoDs>
                      {values.hora.trim() !== "" && (
                        <Alert variante="info" className="md:col-span-2">
                          {AVISO_TAREA_TALLER}
                        </Alert>
                      )}
                    </>
                  )}
                </Card>

                <Card titulo="Paradas programadas">
                  {paradas === null ? (
                    <Skeleton filas={2} />
                  ) : paradas.length === 0 ? (
                    <p className="text-sm text-app-muted">Este vehículo no tiene paradas registradas.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {ordenadas.abiertas.length === 0 ? (
                        <p className="text-sm text-app-muted">No tiene paradas abiertas.</p>
                      ) : (
                        <ul className="flex flex-col gap-2" aria-label={`Paradas de ${placa}`}>
                          {ordenadas.abiertas.map((abierta) => filaParada(abierta.parada, abierta))}
                        </ul>
                      )}
                      {ordenadas.historial.length > 0 && (
                        <div className="flex flex-col gap-2">
                          <Button
                            variante="ghost"
                            tamano="sm"
                            className="self-start"
                            aria-expanded={verHistorial}
                            onClick={() => setVerHistorial((antes) => !antes)}
                          >
                            Historial ({ordenadas.historial.length})
                          </Button>
                          {verHistorial && (
                            <ul className="flex flex-col gap-2" aria-label={`Historial de ${placa}`}>
                              {ordenadas.historial.map((parada) => filaParada(parada))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              </form>
            </Drawer>
          );
        }}
      </Formik>

    </>
  );
};

export default DrawerMantenimiento;

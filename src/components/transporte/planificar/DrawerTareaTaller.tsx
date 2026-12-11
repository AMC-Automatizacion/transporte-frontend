/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: DrawerTareaTaller.tsx
 * Responsabilidad: Asignar o quitar el conductor de una tarea de taller («Llevar a taller») del
 *                  paso 2.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-16
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * CAJÓN ESTÁNDAR (mensajes estándar, 2026-10-16). Era un `MarcoModal` dentro de `PasoAsignar`, y su
 * error se pintaba en la tarjeta del paso, DETRÁS del modal abierto. Ahora es un `DrawerLateral`
 * `md` con el error sobre su propio pie:
 *
 *   · Sin conductor → formulario de un campo (el conductor), «Asignar» con el estado del pie
 *     estándar y descarte si ya se eligió alguno.
 *   · Con conductor → consulta: «Asignada a …» y «Quitar asignación», que confirma con
 *     `MensajeModal` peligro; si el servidor rechaza, el error queda en ese modal.
 *
 * DESIGN SYSTEM (2026-11-26): `ui/Drawer` con su `Card`, el campo en `Field` + `Select` y la franja
 * en 24 horas con «H» (`formatHorarioOperativo`, DS v4).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useState, type FC } from "react";

import Button from "../../ui/Button.tsx";
import Card from "../../ui/Card.tsx";
import ConfirmDialog from "../../ui/ConfirmDialog.tsx";
import Drawer from "../../ui/Drawer.tsx";
import Field from "../../ui/Field.tsx";
import Select from "../../ui/Select.tsx";
import type { ConductorPlanificado, TramoPlanificado } from "../../../interfaces/Planificacion.ts";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";
import { estadoPieDrawer } from "../../../utils/estadoPieDrawer.util.ts";
import { formatHorarioOperativo } from "../../../utils/horarioOperativo.util.ts";

type DrawerTareaTallerProps = {
  tarea: TramoPlanificado;
  /** Los conductores que se pueden elegir (los visibles en la línea). */
  conductores: ConductorPlanificado[];
  /** Con la ventana cerrada, el motivo; asignar y quitar quedan apagados. */
  bloqueo?: string;
  onCerrar: () => void;
  /** Tras asignar o quitar: la pantalla avisa y vuelve a leer la jornada. */
  onHecho: (mensaje: string) => void;
};

const DrawerTareaTaller: FC<DrawerTareaTallerProps> = ({
  tarea,
  conductores,
  bloqueo,
  onCerrar,
  onHecho,
}) => {
  const [conductorId, setConductorId] = useState<number | "">("");
  const [intentado, setIntentado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmandoQuitar, setConfirmandoQuitar] = useState(false);

  const asignada = tarea.conductorId !== null;
  const falta = conductorId === "" ? ["conductor"] : [];

  const asignar = async () => {
    setIntentado(true);
    if (conductorId === "") return;
    setGuardando(true);
    setError(null);
    try {
      await PlanificacionService.asignarTarea(tarea.id, conductorId);
      onHecho("Tarea de taller asignada.");
    } catch (fallo: unknown) {
      setError(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  };

  const comun = {
    abierto: true,
    titulo: tarea.descripcion ?? "Llevar a taller",
    subtitulo: `Tarea de taller · ${formatHorarioOperativo(tarea.horaInicio, tarea.horaFin)}`,
    ancho: "md" as const,
    onCerrar,
    errorServidor: error,
  };

  if (asignada) {
    return (
      <Drawer {...comun} modo="lectura">
        <Card
          titulo="Conductor"
          rejilla={false}
          accion={
            <Button
              variante="softError"
              tamano="sm"
              motivoDeshabilitado={bloqueo}
              onClick={() => setConfirmandoQuitar(true)}
            >
              Quitar asignación
            </Button>
          }
        >
          <p className="text-sm text-app-strong">Asignada a {tarea.conductor}.</p>
        </Card>

        <ConfirmDialog
          abierto={confirmandoQuitar}
          variante="peligro"
          titulo="¿Quitar el conductor de la tarea?"
          mensaje={`${tarea.conductor ?? "El conductor"} deja la tarea y vuelve a quedar pendiente de asignar.`}
          textoSecundario="No quitar"
          textoPrincipal="Sí, quitar"
          tituloError="No se pudo quitar el conductor"
          onPrincipal={() => PlanificacionService.quitar(tarea.id)}
          onSecundario={() => setConfirmandoQuitar(false)}
          onExito={() => {
            setConfirmandoQuitar(false);
            onHecho("Se quitó el conductor de la tarea.");
          }}
        />
      </Drawer>
    );
  }

  return (
    <Drawer
      {...comun}
      sucio={conductorId !== ""}
      guardando={guardando}
      textoGuardar="Asignar"
      onGuardar={() => void asignar()}
      motivoGuardar={bloqueo}
      guardarPendiente={conductorId === ""}
      estadoPie={estadoPieDrawer({
        esEdicion: false,
        hayCambios: conductorId !== "",
        intentado,
        faltan: falta,
        textoListo: "Listo para asignar",
      })}
    >
      <Card titulo="Conductor" rejilla={false}>
        <Field
          etiqueta="Conductor"
          obligatorio
          error={intentado && conductorId === "" ? "Elija un conductor." : null}
        >
          <Select
            value={conductorId}
            onChange={(e) => setConductorId(e.target.value === "" ? "" : Number(e.target.value))}
          >
            <option value="">Elija…</option>
            {conductores.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </Select>
        </Field>
      </Card>
    </Drawer>
  );
};

export default DrawerTareaTaller;

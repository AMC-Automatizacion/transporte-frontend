/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Operación diaria del vehículo (Fase 5)
 * Archivo: DrawerOperacionVehiculo.tsx
 * Responsabilidad: Checklist diario del conductor (Art. 9), lectura de kilometraje y vale de
 *                  combustible de un vehículo en la jornada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Tres registros independientes, cada uno con su botón: que falle uno no borra lo escrito en los
 * otros. Los montos del vale son los dos que existen ($10 y $20); el servidor también los limita.
 * Los mensajes del servidor se muestran tal cual (regla 7): p. ej. un kilometraje menor al último.
 *
 * CAJÓN EN LECTURA (2026-10-15; Design System desde el 2026-11-26): `ui/Drawer` `md` en modo
 * LECTURA —el pie solo tiene [Cerrar]: cada registro guarda con su propio botón—, una `Card` por
 * registro y la placa en el subtítulo. Un cajón de lectura no pregunta «¿Descartar cambios?» al
 * cerrar: cada registro se guarda por separado y lo que no se registró no es un cambio pendiente
 * del cajón. El monto del vale es un `SegmentedControl`.
 */

import { useState, type FC, type FormEvent } from "react";

import Iconos from "../../common/Iconos.tsx";
import Alert from "../../ui/Alert.tsx";
import Button from "../../ui/Button.tsx";
import Card from "../../ui/Card.tsx";
import Checkbox from "../../ui/Checkbox.tsx";
import Drawer from "../../ui/Drawer.tsx";
import Field from "../../ui/Field.tsx";
import Input from "../../ui/Input.tsx";
import SegmentedControl from "../../ui/SegmentedControl.tsx";
import Textarea from "../../ui/Textarea.tsx";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";

type DrawerOperacionVehiculoProps = {
  fecha: string;
  vehiculoId: number;
  placa: string;
  conductorId: number;
  conductor: string;
  avisoCombustible: boolean;
  onCerrar: () => void;
};

/** Los rubros del checklist diario (Art. 9 del Reglamento de Control de Vehículos). */
const RUBROS_CHECKLIST: { clave: string; nombre: string }[] = [
  { clave: "luces", nombre: "Luces" },
  { clave: "frenos", nombre: "Frenos" },
  { clave: "llantas", nombre: "Llantas" },
  { clave: "niveles", nombre: "Niveles (aceite, agua, líquido de frenos)" },
  { clave: "documentos", nombre: "Documentos (matrícula, SOAT, orden)" },
];

type Estado = { texto: string; error: boolean } | null;

/** Los tres registros del cajón. */
type Registro = "checklist" | "km" | "vale";

const DrawerOperacionVehiculo: FC<DrawerOperacionVehiculoProps> = ({
  fecha,
  vehiculoId,
  placa,
  conductorId,
  conductor,
  avisoCombustible,
  onCerrar,
}) => {
  const [items, setItems] = useState<Record<string, boolean>>(
    Object.fromEntries(RUBROS_CHECKLIST.map((r) => [r.clave, false])),
  );
  const [observacion, setObservacion] = useState("");
  const [kmSalida, setKmSalida] = useState("");
  const [km, setKm] = useState("");
  const [monto, setMonto] = useState<10 | 20>(10);
  const [numeroVale, setNumeroVale] = useState("");
  const [estados, setEstados] = useState<Partial<Record<Registro, Estado>>>({});
  const [enviando, setEnviando] = useState<Registro | null>(null);

  const ejecutar = async (clave: Registro, accion: () => Promise<void>, ok: string) => {
    setEnviando(clave);
    setEstados((p) => ({ ...p, [clave]: null }));
    try {
      await accion();
      setEstados((p) => ({ ...p, [clave]: { texto: ok, error: false } }));
    } catch (fallo: unknown) {
      setEstados((p) => ({
        ...p,
        [clave]: { texto: presentarError(fallo).mensaje, error: true },
      }));
    } finally {
      setEnviando(null);
    }
  };

  const enviarChecklist = (e: FormEvent) => {
    e.preventDefault();
    void ejecutar(
      "checklist",
      () =>
        PlanificacionService.registrarChecklist({
          fecha,
          vehiculoId,
          conductorId,
          items,
          ...(observacion.trim() ? { observacion: observacion.trim() } : {}),
          ...(kmSalida !== "" ? { kilometrajeSalida: Number(kmSalida) } : {}),
        }),
      "Checklist registrado.",
    );
  };

  const enviarKm = (e: FormEvent) => {
    e.preventDefault();
    if (km === "") return;
    void ejecutar(
      "km",
      () =>
        PlanificacionService.registrarKilometraje({
          fecha,
          vehiculoId,
          conductorId,
          kilometraje: Number(km),
        }),
      "Kilometraje registrado.",
    );
  };

  const enviarVale = (e: FormEvent) => {
    e.preventDefault();
    void ejecutar(
      "vale",
      () =>
        PlanificacionService.registrarVale({
          fecha,
          conductorId,
          vehiculoId,
          monto,
          ...(numeroVale.trim() ? { numero: numeroVale.trim() } : {}),
        }),
      `Vale de $${monto} registrado.`,
    );
  };

  const mensaje = (clave: Registro) => {
    const estado = estados[clave];
    if (!estado) return null;
    return (
      <p
        className={`text-xs ${estado.error ? "text-error-texto" : "text-exito-texto"}`}
        role={estado.error ? "alert" : "status"}
      >
        {estado.texto}
      </p>
    );
  };

  return (
    <Drawer
      abierto
      ancho="md"
      modo="lectura"
      titulo="Operación del vehículo"
      subtitulo={
        <>
          <span className="app-id">{placa}</span> · {conductor} · {fecha}
        </>
      }
      onCerrar={onCerrar}
    >
      {avisoCombustible && (
        <Alert variante="warning">
          <Iconos nombre="combustible" /> Dejar con combustible para el siguiente turno.
        </Alert>
      )}

      <Card
        titulo="Checklist diario"
        descripcion="Art. 9 del Reglamento de Control de Vehículos."
        rejilla={false}
      >
        <form className="flex flex-col gap-3" onSubmit={enviarChecklist}>
          <div className="flex flex-col gap-2">
            {RUBROS_CHECKLIST.map((r) => (
              <Checkbox
                key={r.clave}
                etiqueta={r.nombre}
                checked={items[r.clave]}
                onChange={(e) => setItems((p) => ({ ...p, [r.clave]: e.target.checked }))}
              />
            ))}
          </div>
          <Field etiqueta="Kilometraje de salida">
            <Input type="number" min={0} value={kmSalida} onChange={(e) => setKmSalida(e.target.value)} />
          </Field>
          <Field etiqueta="Observación">
            <Textarea value={observacion} onChange={(e) => setObservacion(e.target.value)} />
          </Field>
          <Button
            type="submit"
            variante="soft"
            className="self-start"
            cargando={enviando === "checklist"}
            deshabilitado={enviando !== null}
          >
            Registrar checklist
          </Button>
          {mensaje("checklist")}
        </form>
      </Card>

      <Card titulo="Kilometraje" rejilla={false}>
        <form className="flex flex-col gap-3" onSubmit={enviarKm}>
          <Field etiqueta="Lectura del odómetro">
            <Input type="number" min={0} value={km} onChange={(e) => setKm(e.target.value)} />
          </Field>
          <Button
            type="submit"
            variante="soft"
            className="self-start"
            cargando={enviando === "km"}
            deshabilitado={enviando !== null}
            motivoDeshabilitado={km === "" ? "Escriba la lectura del odómetro." : null}
          >
            Registrar kilometraje
          </Button>
          {mensaje("km")}
        </form>
      </Card>

      <Card titulo="Vale de combustible" rejilla={false}>
        <form className="flex flex-col gap-3" onSubmit={enviarVale}>
          <SegmentedControl
            id={`monto-vale-${vehiculoId}`}
            etiqueta="Monto del vale"
            opciones={[
              { valor: "10", nombre: "$10" },
              { valor: "20", nombre: "$20" },
            ]}
            valor={String(monto)}
            onCambiar={(valor) => setMonto(valor === "20" ? 20 : 10)}
          />
          <Field etiqueta="Número del vale (opcional)">
            <Input type="text" value={numeroVale} onChange={(e) => setNumeroVale(e.target.value)} />
          </Field>
          <Button
            type="submit"
            variante="soft"
            className="self-start"
            cargando={enviando === "vale"}
            deshabilitado={enviando !== null}
          >
            Registrar vale
          </Button>
          {mensaje("vale")}
        </form>
      </Card>
    </Drawer>
  );
};

export default DrawerOperacionVehiculo;

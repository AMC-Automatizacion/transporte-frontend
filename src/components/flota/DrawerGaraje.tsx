/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: DrawerGaraje.tsx
 * Responsabilidad: El cajón de alta y edición de un garaje autorizado: nombre y zonal.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA AL ALTA EN LÍNEA Y AL COMBO DE ZONAL DENTRO DE LA TABLA. El combo cambiaba el dato al
 * elegir, sin «Guardar» ni confirmación; ahora la zonal se cambia aquí, como todo lo demás.
 *
 * TODO GARAJE NACE AUTORIZADO (D2): no hay casilla de «autorizado». Su única baja es «Dar de
 * baja», que apaga las dos cosas. El nombre repetido se avisa en vivo, sin distinguir tildes ni
 * mayúsculas y contando los dados de baja: es el mismo 409 `NOMBRE_DUPLICADO` del servidor.
 *
 * EL NOMBRE SE GUARDA TAL CUAL SE ESCRIBE (A3, 2026-10-15), sin espacios sobrantes: el servidor
 * dejó de pasarlo a mayúsculas, y los existentes ya estaban como «Eloy Alfaro».
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Drawer` con su `Card` y `Field` con `Input` y
 * `Select` del DS; `CampoCajon` se retiró.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useId, useMemo, useState, type FC } from "react";

import Field from "../ui/Field.tsx";
import Input from "../ui/Input.tsx";
import Select from "../ui/Select.tsx";
import Drawer from "../ui/Drawer.tsx";
import Card from "../ui/Card.tsx";
import type { UbicacionFlota } from "../../interfaces/Transporte.ts";
import {
  erroresGaraje,
  estadoDelPie,
  nombreGarajeRepetido,
  obligatoriosVaciosGaraje,
  pendientesGaraje,
  valoresGaraje,
  type ValoresGaraje,
} from "../../utils/formularioFlota.util.ts";

type DrawerGarajeProps = {
  garaje: UbicacionFlota | null;
  /** «Asignar zonal» (2026-11-24): abre con el selector de zonal enfocado. */
  enfocarZonal?: boolean;
  /** Todos los garajes (con los de baja), para el nombre repetido. */
  garajes: UbicacionFlota[];
  zonales: { id: number; nombre: string }[];
  guardando: boolean;
  errorServidor: string | null;
  onGuardar: (valores: ValoresGaraje) => void;
  onCerrar: () => void;
};

const DrawerGaraje: FC<DrawerGarajeProps> = ({
  garaje,
  enfocarZonal = false,
  garajes,
  zonales,
  guardando,
  errorServidor,
  onGuardar,
  onCerrar,
}) => {
  const idBase = useId();
  const esAlta = garaje === null;
  const iniciales = useMemo(() => valoresGaraje(garaje), [garaje]);
  const [valores, setValores] = useState<ValoresGaraje>(iniciales);
  const [intentado, setIntentado] = useState(false);

  const errores = erroresGaraje(valores, garaje, garajes);
  const pendientes = pendientesGaraje(errores);
  const hayCambios = JSON.stringify(valores) !== JSON.stringify(iniciales);
  const repetido = nombreGarajeRepetido(valores.nombre, garajes, garaje?.id ?? null);

  // «Asignar zonal»: el foco va al selector cuando el cajón ya se pintó.
  useEffect(() => {
    if (!enfocarZonal) return;
    const espera = window.setTimeout(() => document.getElementById(`${idBase}-zonal`)?.focus(), 50);
    return () => window.clearTimeout(espera);
  }, [enfocarZonal, idBase]);

  const errorNombre = repetido ? (errores.nombre ?? null) : intentado ? (errores.nombre ?? null) : null;

  const guardar = () => {
    setIntentado(true);
    if (pendientes.length > 0 || guardando) return;
    if (!esAlta && !hayCambios) return;
    onGuardar(valores);
  };

  // La zonal actual aunque ya no esté en el catálogo, para no perderla al abrir.
  const opciones =
    garaje?.zonal && !zonales.some((zonal) => zonal.id === garaje.zonal?.id)
      ? [...zonales, garaje.zonal]
      : zonales;

  const sinCambios = !esAlta && !hayCambios;

  return (
    <Drawer
      abierto
      ancho="md"
      kicker="Flota · garaje autorizado"
      titulo={esAlta ? "Nuevo garaje autorizado" : "Editar garaje"}
      subtitulo="Dónde puede quedar un vehículo al terminar la jornada (Art. 8)."
      onCerrar={onCerrar}
      sucio={hayCambios}
      guardando={guardando}
      onGuardar={guardar}
      estadoPie={estadoDelPie(intentado, pendientes, obligatoriosVaciosGaraje(valores), !esAlta, hayCambios)}
      motivoGuardar={sinCambios ? "Sin cambios" : null}
      guardarPendiente={pendientes.length > 0}
      errorServidor={errorServidor}
    >
      <Card rejilla titulo="Garaje">
        <Field
          vincular={false}
          id={`${idBase}-nombre`}
          etiqueta="Nombre del garaje"
          obligatorio
          error={errorNombre}
        >
          <Input
            id={`${idBase}-nombre`}
            placeholder="Eloy Alfaro"
            value={valores.nombre}
            aria-invalid={Boolean(errorNombre)}
            onChange={(evento) =>
              setValores((antes) => ({ ...antes, nombre: evento.target.value }))
            }
          />
        </Field>
        <Field
          vincular={false}
          id={`${idBase}-zonal`}
          etiqueta="Zonal del cuadro"
          ayuda="Con zonal, se sugiere automáticamente al planificar el día."
        >
          <Select
            id={`${idBase}-zonal`}
            value={valores.zonalId}
            onChange={(evento) =>
              setValores((antes) => ({ ...antes, zonalId: evento.target.value }))
            }
          >
            <option value="">Sin zonal</option>
            {opciones.map((zonal) => (
              <option
                key={zonal.id}
                value={String(zonal.id)}
              >
                {zonal.nombre}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          vincular={false}
          id={`${idBase}-direccion`}
          etiqueta="Dirección"
          error={intentado ? (errores.direccion ?? null) : null}
        >
          <Input
            id={`${idBase}-direccion`}
            placeholder="Av. Maldonado y Ajaví"
            maxLength={200}
            value={valores.direccion}
            onChange={(evento) =>
              setValores((antes) => ({ ...antes, direccion: evento.target.value }))
            }
          />
        </Field>
        <Field
          vincular={false}
          id={`${idBase}-capacidad`}
          etiqueta="Capacidad"
          ayuda="Cuántos vehículos caben. La tabla dice «X de N hoy»."
          error={intentado ? (errores.capacidad ?? null) : null}
        >
          <Input
            id={`${idBase}-capacidad`}
            inputMode="numeric"
            placeholder="8"
            maxLength={3}
            value={valores.capacidad}
            onChange={(evento) =>
              setValores((antes) => ({ ...antes, capacidad: evento.target.value.replace(/\D/g, "") }))
            }
          />
        </Field>
      </Card>
    </Drawer>
  );
};

export default DrawerGaraje;

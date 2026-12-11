/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: SeccionControles.tsx
 * Responsabilidad: El catálogo vivo de los controles de `components/ui` en todos sus estados.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Solo en desarrollo (la monta `DesignSystemPage`, ruta `/dev/design-system`). Muestra cada
 * control normal, activo, apagado con su motivo, con error, vacío y cargando. Los datos son
 * inventados; nada consulta el servidor.
 */

import { useState, type FC, type ReactNode } from "react";

import Alert from "../../components/ui/Alert.tsx";
import Badge from "../../components/ui/Badge.tsx";
import Button from "../../components/ui/Button.tsx";
import Checkbox from "../../components/ui/Checkbox.tsx";
import ChipPlazo from "../../components/ui/ChipPlazo.tsx";
import EmptyState from "../../components/ui/EmptyState.tsx";
import Field from "../../components/ui/Field.tsx";
import Input from "../../components/ui/Input.tsx";
import KpiCard from "../../components/ui/KpiCard.tsx";
import ModalButton from "../../components/ui/ModalButton.tsx";
import SearchSelect from "../../components/ui/SearchSelect.tsx";
import NumberStepper from "../../components/ui/NumberStepper.tsx";
import Radio from "../../components/ui/Radio.tsx";
import SegmentedControl from "../../components/ui/SegmentedControl.tsx";
import Select from "../../components/ui/Select.tsx";
import Skeleton from "../../components/ui/Skeleton.tsx";
import StatusBadge from "../../components/ui/StatusBadge.tsx";
import Tabs from "../../components/ui/Tabs.tsx";
import Textarea from "../../components/ui/Textarea.tsx";
import TimePicker from "../../components/ui/TimePicker.tsx";
import Toggle from "../../components/ui/Toggle.tsx";
import Tooltip from "../../components/ui/Tooltip.tsx";
import type { VarianteBotonDs } from "../../components/ui/clasesBoton.ts";
import type { VarianteBadge } from "../../components/ui/estados.ts";

const VARIANTES_BOTON: VarianteBotonDs[] = [
  "primary",
  "outline",
  "soft",
  "ghost",
  "secondary",
  "error",
  "softError",
  "success",
];
const VARIANTES_BADGE: VarianteBadge[] = [
  "success",
  "warning",
  "info",
  "error",
  "primary",
  "outline",
  "ghost",
];
const ESTADOS = ["Aprobado", "Pendiente", "En revisión", "Rechazado", "Borrador", "Fuera de plazo"];

type Persona = { id: number; nombre: string; cargo: string };
const PERSONAS: Persona[] = [
  { id: 1, nombre: "Juan Pérez", cargo: "Inspector General" },
  { id: 2, nombre: "María Andrade Villacís", cargo: "Inspector Técnico" },
  { id: 3, nombre: "Ana Zamora", cargo: "Inspector General" },
];
const nombreCorto = (persona: Persona) => persona.nombre;
const nombreLargo = (persona: Persona) => `${persona.cargo} · ${persona.nombre}`;

type IdPestana = "vehiculos" | "garajes" | "historial";

/** Un bloque del catálogo: título en mayúsculas y la muestra debajo. */
const Bloque: FC<{ titulo: string; children: ReactNode }> = ({ titulo, children }) => (
  <section className="flex flex-col gap-3">
    <h3 className="ds-field-label">{titulo}</h3>
    <div className="flex flex-wrap items-start gap-3 rounded-card border border-dashed border-base-300 bg-base-100 p-4">
      {children}
    </div>
  </section>
);

const SeccionControles: FC = () => {
  const [kpi, setKpi] = useState("vehiculos");
  const [notificar, setNotificar] = useState(true);
  const [transporte, setTransporte] = useState(true);
  const [tipo, setTipo] = useState("completo");
  const [hora, setHora] = useState("13:30");
  const [cantidad, setCantidad] = useState(4);
  const [personas, setPersonas] = useState<number[]>([1, 2]);
  const [pestana, setPestana] = useState<IdPestana>("vehiculos");
  const [estado, setEstado] = useState("SALE");

  return (
    <div className="flex flex-col gap-6">
      <Bloque titulo="Botones · variantes (md y sm)">
        {VARIANTES_BOTON.map((variante) => (
          <Button key={variante} variante={variante}>
            {variante}
          </Button>
        ))}
        {VARIANTES_BOTON.map((variante) => (
          <Button key={`${variante}-sm`} variante={variante} tamano="sm">
            {variante}
          </Button>
        ))}
      </Bloque>

      <Bloque titulo="Botones · icono, apagado con motivo y cargando">
        <Button variante="soft" icono="editar" cuadrado etiqueta="Editar" />
        <Button variante="soft" tamano="sm" icono="editar" cuadrado etiqueta="Editar" />
        <Button variante="softError" tamano="sm" icono="eliminar" cuadrado etiqueta="Eliminar" />
        <Button variante="primary" tooltip="Guardar" motivoDeshabilitado="Sin cambios por guardar">
          Guardar
        </Button>
        <Button variante="primary" cargando>
          Guardando…
        </Button>
      </Bloque>

      <Bloque titulo="Botones de modal">
        <ModalButton accion="cancelar">Cancelar</ModalButton>
        <ModalButton accion="guardar">Guardar</ModalButton>
        <ModalButton accion="firmar" icono="firmar">
          Firmar
        </ModalButton>
        <ModalButton accion="eliminar">Eliminar</ModalButton>
        <ModalButton accion="secundario">Volver</ModalButton>
        <ModalButton accion="guardar" motivoDeshabilitado="Escriba el motivo.">
          Enviar
        </ModalButton>
      </Bloque>

      <Bloque titulo="Campos">
        <div className="grid w-full gap-4 md:grid-cols-3">
          <Field etiqueta="Zonal" obligatorio>
            <Select defaultValue="centro">
              <option value="centro">Centro</option>
              <option value="norte">Norte</option>
            </Select>
          </Field>
          <Field etiqueta="Lugar" obligatorio ayuda="Como lo dice el parte.">
            <Input placeholder="Ej. Parque El Ejido" />
          </Field>
          <Field etiqueta="Placa" error="Formato AAA-0000">
            <Input defaultValue="PMA33" />
          </Field>
          <TimePicker etiqueta="Hora" valor={hora} onCambio={setHora} />
          <Field etiqueta="Solo lectura">
            <Input defaultValue="AMC-2026-11-25" disabled />
          </Field>
          <Field etiqueta="Observaciones" ancha>
            <Textarea placeholder="Opcional" />
          </Field>
        </div>
      </Bloque>

      <Bloque titulo="Casilla, opción e interruptor">
        <Checkbox
          etiqueta="Requiere transporte"
          checked={transporte}
          onChange={(evento) => setTransporte(evento.target.checked)}
        />
        <Checkbox etiqueta="Sin permiso" motivoDeshabilitado="Solo el administrador" />
        <Radio
          etiqueta="Completo"
          name="tipo-catalogo"
          checked={tipo === "completo"}
          onChange={() => setTipo("completo")}
        />
        <Radio
          etiqueta="Solo traslado"
          name="tipo-catalogo"
          checked={tipo === "traslado"}
          onChange={() => setTipo("traslado")}
        />
        <Toggle
          etiqueta="Notificar"
          descripcion="Avisa a la DAF al guardar."
          checked={notificar}
          onChange={(evento) => setNotificar(evento.target.checked)}
        />
        <Toggle etiqueta="Patrulla" motivoDeshabilitado="Solo el administrador" />
      </Bloque>

      <Bloque titulo="Selección múltiple y contador">
        <div className="w-full max-w-md">
          <SearchSelect
            modo="multi"
            id="catalogo-personal"
            etiqueta="Personal asignado"
            opciones={PERSONAS}
            seleccionadas={personas}
            onCambio={setPersonas}
            etiquetaCorta={nombreCorto}
            etiquetaLarga={nombreLargo}
            unaLinea
          />
        </div>
        <div className="w-full max-w-md">
          <SearchSelect
            modo="multi"
            id="catalogo-personal-error"
            etiqueta="Con error"
            obligatorio
            opciones={PERSONAS}
            seleccionadas={[]}
            onCambio={() => undefined}
            etiquetaCorta={nombreCorto}
            etiquetaLarga={nombreLargo}
            error="Agregue al menos una persona."
            unaLinea
          />
        </div>
        <NumberStepper
          id="catalogo-cantidad"
          etiqueta="Cantidad"
          valor={cantidad}
          onCambio={setCantidad}
          maximo={10}
        />
        <NumberStepper
          id="catalogo-cantidad-apagado"
          etiqueta="Cantidad apagada"
          valor={1}
          onCambio={() => undefined}
          maximo={10}
          deshabilitado
        />
      </Bloque>

      <Bloque titulo="Pestañas y segmentado">
        <div className="w-full">
          <Tabs<IdPestana>
            etiqueta="Flota"
            activa={pestana}
            onElegir={setPestana}
            pestanas={[
              { id: "vehiculos", titulo: "Vehículos", cuenta: 24, etiquetaCuenta: "activos" },
              { id: "garajes", titulo: "Garajes", marca: "Cambios sin guardar" },
              { id: "historial", titulo: "Historial" },
            ]}
          />
          <div role="tabpanel" id={`panel-${pestana}`} aria-labelledby={`pestana-${pestana}`} className="p-3 text-sm text-ayuda">
            Contenido de la pestaña {pestana}.
          </div>
        </div>
        <SegmentedControl
          id="catalogo-estado"
          etiqueta="Estado"
          valor={estado}
          onCambiar={setEstado}
          opciones={[
            { valor: "SALE", nombre: "Sale" },
            { valor: "NO_SALE", nombre: "No sale" },
            { valor: "TALLER", nombre: "Taller", motivoDeshabilitado: "Requiere el permiso de mantenimiento" },
          ]}
        />
        <SegmentedControl
          id="catalogo-estado-error"
          etiqueta="Sin elegir"
          valor=""
          onCambiar={() => undefined}
          error="Elija una opción."
          opciones={[
            { valor: "A", nombre: "Activos" },
            { valor: "I", nombre: "Inactivos" },
          ]}
        />
      </Bloque>

      <Bloque titulo="Badges, estados y chip de plazo">
        {VARIANTES_BADGE.map((variante) => (
          <Badge key={variante} variante={variante}>
            {variante}
          </Badge>
        ))}
        {ESTADOS.map((nombre) => (
          <StatusBadge key={nombre} estado={nombre} />
        ))}
        <ChipPlazo estado="abierto" texto="Abierto hasta 1:49 PM" />
        <ChipPlazo estado="porCerrar" texto="Cierra 1:49 PM · quedan 28 min" />
        <ChipPlazo estado="cerrado" texto="Cerrado 1:49 PM" />
        <Tooltip texto="El tooltip del DS: arriba, y abajo si no cabe">
          <span tabIndex={0} className="ds-field-ayuda">
            Pase el ratón o enfoque aquí
          </span>
        </Tooltip>
      </Bloque>

      <Bloque titulo="Tarjetas KPI">
        <div className="grid w-full gap-3 md:grid-cols-4">
          <KpiCard etiqueta="Vehículos" valor={24} icono="flota" tono="primary" activa={kpi === "vehiculos"} accion="Ver vehículos" onClick={() => setKpi("vehiculos")} />
          <KpiCard etiqueta="Disponibles" valor={15} icono="check" tono="success" activa={kpi === "disponibles"} onClick={() => setKpi("disponibles")} />
          <KpiCard etiqueta="Asignados hoy" valor={6} icono="transporte" tono="info" activa={kpi === "asignados"} onClick={() => setKpi("asignados")} />
          <KpiCard etiqueta="En taller" valor={null} icono="mantenimiento" tono="warning" atencion onClick={() => setKpi("taller")} />
        </div>
      </Bloque>

      <Bloque titulo="Vacío y carga">
        <div className="w-full max-w-sm rounded-card border border-base-300">
          <EmptyState
            titulo="No hay resultados"
            texto="Pruebe con otros filtros."
            accion={{ texto: "Limpiar filtros", onClick: () => undefined }}
          />
        </div>
        <div className="w-full max-w-sm rounded-card border border-base-300 p-4">
          <Skeleton filas={4} />
        </div>
      </Bloque>

      <Bloque titulo="Alertas">
        <div className="grid w-full gap-2">
          <Alert variante="warning" titulo="2 conductores" accion={{ texto: "Corregir descansos", onClick: () => undefined }}>
            trabajan más de 6 días seguidos.
          </Alert>
          <Alert variante="info">DMQ se resuelve con la zonal del punto de encuentro.</Alert>
          <Alert variante="error" accion={{ texto: "Reintentar", onClick: () => undefined }}>
            No se pudo generar la matriz.
          </Alert>
          <Alert variante="success">Cuadro aprobado y enviado.</Alert>
          <Alert variante="info">La ventana de carga está cerrada.</Alert>
        </div>
      </Bloque>
    </div>
  );
};

export default SeccionControles;

/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de formularios
 * Archivo: DrawerFormulario.tsx
 * Responsabilidad: El cajón de alta y edición de un formulario, en cinco secciones sin número.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-13
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA AL MODAL `ModalCatalogo` + `CamposFormulario` (rediseño del 2026-10-13). Es el MISMO
 * componente para crear y para editar; lo que cambia es la cabecera, el pie y qué queda fijo.
 *
 *   1 · Identificación — número, código y prefijo; nombre en mayúsculas. Al editar, número y
 *       código quedan fijos (🔒), y el servidor también los rechaza. Los REPETIDOS se avisan en
 *       vivo; el resto de errores, solo después de intentar guardar.
 *   2 · Color — muestras de la paleta; el «•» marca las que ya usa otro formulario vigente. Un
 *       color repetido AVISA en ámbar, no bloquea.
 *   3 · Responsable y transporte — dueño, política de vehículo (tres opciones, ver
 *       `formularioAdmin.util.ts`) y transporte por defecto.
 *   4 · Áreas — SOLO LECTURA: se configuran en Catálogos del cuadro, su única puerta.
 *   5 · Comportamiento — las nueve banderas como interruptores, con su efecto real (comprobado
 *       en el código el 2026-10-13).
 *
 * CAJÓN ESTÁNDAR (2026-10-15): `ui/Drawer` `ancho="lg"` pone el pie con su estado, el foco
 * inicial y, al cerrar con cambios (aspa, Escape, velo o «Cancelar»), «¿Descartar cambios?». Las
 * secciones son `Card`, SIN NÚMERO; el número de esta cabecera solo ordena la lectura.
 *
 * DESIGN SYSTEM (2026-11-26, entrega 3d): campos con `Field` + `Input`/`Select`, casillas con
 * `Checkbox`, banderas con `Toggle` (antes `app-interruptor`), avisos con `Alert` y distintivos
 * con `Badge`. Las muestras de color y la vista previa llevan el color del servidor en `style` (D8).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useId, useMemo, useState, type FC } from "react";

import CuadroFormulario from "./CuadroFormulario.tsx";
import SeccionIdOperativo from "./SeccionIdOperativo.tsx";
import Iconos from "../common/Iconos.tsx";
import AreasAdmitidasSelector from "../cuadro/AreasAdmitidasSelector.tsx";
import Alert from "../ui/Alert.tsx";
import Card from "../ui/Card.tsx";
import Checkbox from "../ui/Checkbox.tsx";
import Drawer, { type EstadoPie } from "../ui/Drawer.tsx";
import Field from "../ui/Field.tsx";
import Input from "../ui/Input.tsx";
import Select from "../ui/Select.tsx";
import Toggle from "../ui/Toggle.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type {
  AreaPersonal,
  ColorPaleta,
  ConfiguracionIdOperativo,
  FormularioAdmin,
  PrefijoFormulario,
} from "../../interfaces/Formulario.ts";
import type { TipoTransporte } from "../../interfaces/Operativo.ts";
import { colorDeTextoSobre } from "../../utils/banner.util.ts";
import {
  areasCambiadas,
  cambiosDeEdicion,
  camposPendientes,
  colorEnUso,
  textoEjemploIdentificador,
  enMayusculas,
  erroresDe,
  motivoTransporteAdmin,
  repetidosDe,
  textoCamposPendientes,
  valoresIniciales,
  type BanderaFormulario,
  type OpcionPolitica,
  type ValoresFormularioAdmin,
} from "../../utils/formularioAdmin.util.ts";
import { NOMBRE_AREA, NOMBRE_DIRECCION } from "../../utils/personal.util.ts";
import { OPCIONES_TRANSPORTE } from "../../utils/tipoTransporte.util.ts";
import { errorDeConfiguracionId } from "../../utils/tipoOperativo.util.ts";

/** Sin configuración (servidor anterior o alta), el formulario numera con prefijo fijo. */
const ID_PREFIJO_FIJO: ConfiguracionIdOperativo = { modo: "PREFIJO_FIJO", tipos: [], regla: null };

/**
 * Campo fijo (número y código al editar, prefijo que numera por área): `readOnly` con texto
 * pleno sobre gris suave. `disabled` dejaba el valor pálido, como si no importara, y lo sacaba
 * del orden de tabulación: el valor se lee y se copia, solo no se cambia.
 */
const CAMPO_FIJO = "bg-base-200 text-app-strong cursor-default";

/** Departamentos que pueden ser DUEÑOS de un formulario (registran en él). */
const ROLES_DUENO: RolDepartamental[] = ["DMIP_OPERATIVOS", "DMIP_INSPECCIONES", "DMIT_INSTRUCTOR"];

/** Las tres opciones de la política de vehículo y su ayuda (decisión del 2026-10-13). */
const POLITICAS: { valor: OpcionPolitica; nombre: string; ayuda: string }[] = [
  {
  valor: "NO_APLICA",
  nombre: "No aplica",
  ayuda: "Estos operativos no piden vehículo a la DAF.",
  },
  {
  valor: "CONDICIONAL",
  nombre: "Condicional",
  ayuda: "La DAF asigna vehículo según el tipo de transporte de cada operativo.",
  },
  {
  valor: "SIEMPRE",
  nombre: "Siempre requiere vehículo",
  ayuda: "La DAF asigna vehículo según el tipo de transporte de cada operativo.",
  },
];

type DescripcionBandera = { nombre: BanderaFormulario; etiqueta: string; descripcion: string };

/** Las banderas agrupadas, con el efecto que tienen en el código (no el que se supone). */
const GRUPOS_BANDERAS: { titulo: string; banderas: DescripcionBandera[] }[] = [
  {
  titulo: "Tipo de operativo",
  banderas: [
    {
      nombre: "esPatrulla",
      etiqueta: "Es patrulla",
      descripcion:
        "Aplica el descanso tras patrullar: quien patrulló en los últimos días, personal o conductor, no se ofrece de nuevo.",
    },
    {
      nombre: "condicionanteNoct",
      etiqueta: "Condicionante nocturno",
      descripcion:
        "Si el operativo es nocturno, exige transporte de la DAF: no admite «Propios medios», y el transporte pendiente pasa a alerta crítica.",
    },
  ],
  },
  {
  titulo: "Campos del registro",
  banderas: [
    {
      nombre: "tipoControlMultiple",
      etiqueta: "Admite varios tipos de control",
      descripcion: "Un operativo puede llevar más de un tipo de control.",
    },
    {
      nombre: "capturaLibreTipo",
      etiqueta: "Tipo de control libre (adicionales)",
      descripcion: "Permite escribir un tipo que no está en el catálogo, con alerta de revisión.",
    },
    {
      nombre: "capturaLibrePunto",
      etiqueta: "Punto de encuentro libre (adicionales)",
      descripcion: "Permite escribir un punto que no está en el catálogo, con alerta de revisión.",
    },
    {
      nombre: "puntoManual",
      etiqueta: "Agregar punto al catálogo al registrar",
      descripcion:
        "Quien registra puede crear un punto nuevo en la zonal elegida, y queda en el catálogo de este formulario.",
    },
  ],
  },
  {
  titulo: "Personal",
  banderas: [
    {
      nombre: "filtraPersonalPorRol",
      etiqueta: "Filtra el personal por el rol que consulta",
      descripcion: "Solo se ofrece personal de las áreas del rol que registra.",
    },
    {
      nombre: "variosPorPersona",
      etiqueta: "Un operativo por persona (split)",
      descripcion: "Cada persona asignada genera su propio operativo, todos vinculados al mismo registro.",
    },
    {
      nombre: "cantidadPorPersona",
      etiqueta: "Ofrece fijar cantidad de operativos por persona",
      descripcion:
        "Muestra «Cantidad de operativos» para crear N copias por persona. Sin esta bandera solo se admite 1. Requiere «Un operativo por persona».",
    },
    {
      nombre: "elegirUnaArea",
      etiqueta: "Un solo tipo de personal por operativo",
      descripcion:
        "Al registrar se elige primero el tipo de personal (p. ej. Inspector General o Técnico) y solo se ofrecen personas de ese tipo.",
    },
    {
      nombre: "tramitePorIdentificador",
      etiqueta: "Trámite por identificador",
      descripcion:
        "Cada identificador de la zona lleva su trámite de Inspección o, sin él, memorando u oficio y motivo. Solo en los formularios que registran por zonas.",
    },
  ],
  },
];

type DrawerFormularioProps = {
  abierto: boolean;
  /** La fila que se edita; `null` es un alta. */
  fila: FormularioAdmin | null;
  /** Todos los formularios (activos e inactivos), para los repetidos y el color en uso. */
  formularios: FormularioAdmin[];
  paleta: ColorPaleta[];
  /** El número libre más bajo, que se sugiere en el alta. */
  numeroSugerido: number | null;
  /** Fichas activas por área, para el «N personas activas» del selector de áreas. */
  personasPorArea?: Partial<Record<AreaPersonal, number>>;
  guardando: boolean;
  /** El rechazo del servidor (409, 400), que se muestra sin cerrar el cajón. */
  errorServidor: string | null;
  /**
   * `idOperativo` (2026-11-18): la configuración del Id si CAMBIÓ en esta edición; `null` si no.
   * Se guarda aparte (`PUT …/:codigo/id-operativo`) y aplica a los operativos nuevos.
   */
  onGuardar: (valores: ValoresFormularioAdmin, idOperativo: ConfiguracionIdOperativo | null) => void;
  onCerrar: () => void;
};

/** La ayuda del código y el prefijo al editar. */
const AYUDA_FIJO = "Fijo: no se puede cambiar";

/** La etiqueta de un campo con el candado de lo que queda fijo tras crear. */
const EtiquetaCampo: FC<{ texto: string; bloqueado: boolean }> = ({ texto, bloqueado }) => (
  <>
    {texto}
    {bloqueado && (
      <span className="ml-1">
        <Iconos nombre="candado" />
        <span className="sr-only"> (fijo)</span>
      </span>
    )}
  </>
);

/** «IG (Inspector General - DMIP)», «OCAPMO (adicionales)». */
const describirPrefijo = (uno: PrefijoFormulario): string => {
  const partes = [uno.area ? NOMBRE_AREA[uno.area] : null, uno.adicional ? "adicionales" : null].filter(
  Boolean,
  );
  return partes.length > 0 ? `${uno.prefijo} (${partes.join(", ")})` : uno.prefijo;
};

const DrawerFormulario: FC<DrawerFormularioProps> = ({
  abierto,
  fila,
  formularios,
  paleta,
  numeroSugerido,
  personasPorArea,
  guardando,
  errorServidor,
  onGuardar,
  onCerrar,
}) => {
  const id = useId();
  const esAlta = fila === null;
  const base = useMemo(() => valoresIniciales(fila, numeroSugerido), [fila, numeroSugerido]);
  const [valores, setValores] = useState<ValoresFormularioAdmin>(base);
  const [intentado, setIntentado] = useState(false);
  /* ID OPERATIVO (2026-11-18): solo en la edición; su guardado va por su propio endpoint. */
  const idOperativoBase = fila?.idOperativo ?? ID_PREFIJO_FIJO;
  const [idOperativo, setIdOperativo] = useState<ConfiguracionIdOperativo>(idOperativoBase);
  const cambioIdOperativo =
    !esAlta && JSON.stringify(idOperativo) !== JSON.stringify(idOperativoBase);
  const errorIdOperativo = cambioIdOperativo ? errorDeConfiguracionId(idOperativo) : null;

  const prefijoEditable = esAlta || fila.prefijo !== null;
  const codigoPropio = fila?.codigo ?? null;

  const repetidos = repetidosDe(valores, formularios, codigoPropio, prefijoEditable);
  const errores = erroresDe(valores, prefijoEditable);
  const errorTransporte = motivoTransporteAdmin(valores);
  // Cuántos campos faltan (o están repetidos): el pie dice «N campos por completar».
  const pendientes =
    camposPendientes(errores, repetidos) + (errorIdOperativo ? 1 : 0) + (errorTransporte ? 1 : 0);
  const hayCambios = esAlta
  ? JSON.stringify(valores) !== JSON.stringify(base)
  : Object.keys(cambiosDeEdicion(fila, valores)).length > 0 ||
    cambioIdOperativo ||
    areasCambiadas(fila, valores);
  const colorRepetido = colorEnUso(valores.colorFondo, formularios, codigoPropio);

  if (!abierto) return null;

  const cambiar = <K extends keyof ValoresFormularioAdmin>(campo: K, valor: ValoresFormularioAdmin[K]) =>
  setValores((antes) => ({ ...antes, [campo]: valor }));

  // Apagar el split apaga también la cantidad: sin él no hay copias por persona.
  const alternarBandera = (bandera: BanderaFormulario, encendida: boolean) =>
  setValores((antes) => ({
    ...antes,
    [bandera]: encendida,
    ...(bandera === "variosPorPersona" && !encendida ? { cantidadPorPersona: false } : {}),
  }));

  const guardar = () => {
  setIntentado(true);
  if (pendientes > 0 || guardando) return;
  if (!esAlta && !hayCambios) return;
  onGuardar(valores, cambioIdOperativo ? idOperativo : null);
  };

  const errorDe = (campo: keyof typeof errores & keyof typeof repetidos): string | null =>
  repetidos[campo] ?? (intentado ? (errores[campo] ?? null) : null);

  // ─── Prefijos de solo lectura ───
  const general = fila?.prefijos.find(
  (uno) => uno.prefijo === fila.prefijo && uno.area === null && !uno.adicional,
  );
  const otrosPrefijos = (fila?.prefijos ?? []).filter((uno) => uno !== general);
  const ejemplo = textoEjemploIdentificador(valores.prefijo, new Date());
  const ayudaIdentificacion = !prefijoEditable
  ? `Número y código quedan fijos tras crear. Este formulario numera por área: ${otrosPrefijos
      .map(describirPrefijo)
      .join(", ")}.`
  : esAlta
    ? `El número y el código no podrán cambiarse después. ${ejemplo}`
    : `Número y código quedan fijos tras crear. ${ejemplo}`;

  const politica = POLITICAS.find((una) => una.valor === valores.politica) ?? POLITICAS[0];
  const numeroVisible = valores.numero.trim() || "?";

  // ─── Pie del cajón estándar ───
  // Antes de intentar, gris («N secciones por completar»); con errores tras intentar, rojo; el alta
  // completa, verde; la edición con cambios, «Cambios sin guardar». En edición sin cambios, «Sin
  // cambios pendientes» y «Guardar cambios» apagado.
  const sinCambiosEnEdicion = !esAlta && !hayCambios;
  const estado: EstadoPie =
  sinCambiosEnEdicion
    ? { tono: "sinCambios", texto: "Sin cambios pendientes" }
    : pendientes > 0
      ? { tono: intentado ? "error" : "pendiente", texto: textoCamposPendientes(pendientes) }
      : esAlta
        ? { tono: "listo", texto: "Listo para guardar" }
        : { tono: "cambios", texto: "Cambios sin guardar" };

  return (
    <Drawer
      abierto
      ancho="lg"
      titulo={esAlta ? "Nuevo formulario" : "Editar formulario"}
      subtitulo={
        <span className="inline-flex items-center gap-2">
          <CuadroFormulario
            numero={numeroVisible}
            colorFondo={valores.colorFondo}
          />
          {esAlta
            ? numeroSugerido === null
              ? "No quedan números libres del 1 al 99."
              : `Se agregará como formulario N.º ${numeroVisible}`
            : `${fila.numero}. ${fila.nombre} · ${fila.codigo}`}
        </span>
      }
      onCerrar={onCerrar}
      sucio={hayCambios}
      guardando={guardando}
      onGuardar={guardar}
      textoGuardar={esAlta ? "Crear formulario" : "Guardar cambios"}
      estadoPie={estado}
      motivoGuardar={sinCambiosEnEdicion ? "Sin cambios" : null}
      guardarPendiente={pendientes > 0}
      errorServidor={errorServidor}
    >
      <Card titulo="Identificación">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field
            htmlFor={`${id}-numero`}
            etiqueta={<EtiquetaCampo texto="Número" bloqueado={!esAlta} />}
            error={esAlta ? errorDe("numero") : null}
          >
            <Input
              id={`${id}-numero`}
              className={esAlta ? undefined : CAMPO_FIJO}
              inputMode="numeric"
              value={valores.numero}
              readOnly={!esAlta}
              aria-readonly={!esAlta}
              error={Boolean(esAlta && errorDe("numero"))}
              onChange={(evento) => cambiar("numero", evento.target.value.replace(/\D/g, ""))}
            />
          </Field>
          <Field
            htmlFor={`${id}-codigo`}
            etiqueta={<EtiquetaCampo texto="Código" bloqueado={!esAlta} />}
            obligatorio
            ayuda={esAlta ? undefined : AYUDA_FIJO}
            error={esAlta ? errorDe("codigo") : null}
          >
            <Input
              id={`${id}-codigo`}
              className={esAlta ? undefined : CAMPO_FIJO}
              placeholder="Ej. FIJOS"
              value={valores.codigo}
              readOnly={!esAlta}
              aria-readonly={!esAlta}
              error={Boolean(esAlta && errorDe("codigo"))}
              onChange={(evento) => cambiar("codigo", enMayusculas(evento.target.value))}
            />
          </Field>
          <Field
            htmlFor={`${id}-prefijo`}
            etiqueta={<EtiquetaCampo texto="Prefijo del identificador" bloqueado={!prefijoEditable} />}
            obligatorio={prefijoEditable}
            ayuda={esAlta ? undefined : AYUDA_FIJO}
            error={prefijoEditable ? errorDe("prefijo") : null}
          >
            <Input
              id={`${id}-prefijo`}
              className={prefijoEditable ? undefined : CAMPO_FIJO}
              placeholder="Ej. OCF"
              value={prefijoEditable ? valores.prefijo : (fila?.prefijoMostrado ?? "")}
              readOnly={!prefijoEditable}
              aria-readonly={!prefijoEditable}
              error={Boolean(prefijoEditable && errorDe("prefijo"))}
              onChange={(evento) => cambiar("prefijo", enMayusculas(evento.target.value))}
            />
          </Field>
        </div>
        <p className="text-xs text-ayuda">
          {!esAlta && (
            <span className="mr-1">
              <Iconos nombre="candado" />
            </span>
          )}
          {ayudaIdentificacion}
        </p>
        {prefijoEditable && otrosPrefijos.length > 0 && (
          <p className="text-xs text-ayuda">
            Además: {otrosPrefijos.map(describirPrefijo).join(", ")}. Se ven aquí, pero no se
            cambian desde esta pantalla.
          </p>
        )}
        <Field
          htmlFor={`${id}-nombre`}
          etiqueta="Nombre del formulario"
          obligatorio
          ayuda="Se guarda en mayúsculas. Así aparece en el cuadro y en las órdenes."
          error={intentado ? (errores.nombre ?? null) : null}
        >
          <Input
            id={`${id}-nombre`}
            placeholder="Ej. OPERATIVOS DE CONTROL FIJOS"
            value={valores.nombre}
            error={intentado && Boolean(errores.nombre)}
            onChange={(evento) => cambiar("nombre", enMayusculas(evento.target.value))}
          />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            htmlFor={`${id}-dueno`}
            etiqueta="Departamento dueño"
            obligatorio
            ayuda="Quién registra y responde por estos operativos."
            error={intentado ? (errores.rolDueno ?? null) : null}
          >
            <Select
              id={`${id}-dueno`}
              value={valores.rolDueno}
              error={intentado && Boolean(errores.rolDueno)}
              onChange={(evento) => cambiar("rolDueno", evento.target.value)}
            >
              <option value="">Seleccione…</option>
              {ROLES_DUENO.map((rol) => (
                <option
                  key={rol}
                  value={rol}
                >
                  {NOMBRE_DIRECCION[rol]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            htmlFor={`${id}-nombre-corto`}
            etiqueta="Nombre corto"
            ayuda="Se ve en «Recientes» del registro. Vacío usa el código."
          >
            <Input
              id={`${id}-nombre-corto`}
              maxLength={30}
              value={valores.nombreCorto}
              onChange={(evento) => cambiar("nombreCorto", evento.target.value)}
            />
          </Field>
        </div>
      <Card
        titulo="Color en el cuadro"
        abierta
        separada
        accion={<span className="text-xs text-ayuda">• = color ya usado por otro formulario</span>}
      >
        <p className="ds-field-label">
          Color en el cuadro <span className="text-xs font-normal normal-case text-ayuda">• = color ya usado por otro formulario</span>
        </p>
        <div
          className="grid grid-cols-6 gap-2 sm:grid-cols-8"
        >
          {paleta.map((color) => {
            const elegido = valores.colorFondo.toUpperCase() === color.fondo.toUpperCase();
            const usadoPor = colorEnUso(color.fondo, formularios, codigoPropio);
            const texto = colorDeTextoSobre(color.fondo);
            return (
              <button
                key={color.fondo}
                type="button"
                title={usadoPor ? `${color.nombre} · lo usa ${usadoPor.numero}. ${usadoPor.codigo}` : color.nombre}
                aria-label={usadoPor ? `${color.nombre} (ya lo usa ${usadoPor.numero}. ${usadoPor.codigo})` : color.nombre}
                aria-pressed={elegido}
                onClick={() =>
                  setValores((antes) => ({
                    ...antes,
                    colorFondo: color.fondo,
                    colorAcento: color.acento,
                    colorNombre: color.nombre,
                  }))
                }
                className={`flex h-ctl-md w-full items-center justify-center rounded-field border text-sm font-semibold ${
                  elegido ? "border-primary ring-2 ring-primary" : "border-base-300"
                }`}
                style={{ backgroundColor: color.fondo, color: texto }}
              >
                <span aria-hidden="true">{elegido ? "✓" : usadoPor ? "•" : ""}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ayuda">Vista previa:</span>
          <span
            className="inline-flex items-center rounded-badge border border-base-300 px-2.5 py-0.5 text-xs font-semibold"
            style={
              valores.colorFondo
                ? { backgroundColor: valores.colorFondo, color: colorDeTextoSobre(valores.colorFondo) }
                : undefined
            }
          >
            {numeroVisible}. {valores.nombre.trim() || "NOMBRE DEL FORMULARIO"}
          </span>
          <span className="text-ayuda">{valores.colorNombre || "Sin color elegido"}</span>
        </div>
        {colorRepetido && (
          <Alert variante="warning">
            Este color ya lo usa {colorRepetido.numero}. {colorRepetido.codigo}: conviene uno distinto.
          </Alert>
        )}
        {intentado && errores.colorFondo && <p className="ds-field-error">{errores.colorFondo}</p>}
      </Card>
      </Card>

      {/*
        ÁREAS DE PERSONAL ADMITIDAS (2026-12-01, plan `PLAN-formularios-areas.md`): el mismo selector
        de «Catálogos del cuadro», en modo campo. Obligatorias; al crear, ninguna marcada. En la
        edición se guardan por su propio recurso, después del formulario.
      */}
      <Card
        titulo="Áreas de personal admitidas"
        obligatoria
        conFalta={intentado && Boolean(errores.areas)}
      >
        <AreasAdmitidasSelector
          modo="campo"
          valor={valores.areas}
          guardadas={fila?.areas ?? []}
          personasPorArea={personasPorArea}
          deshabilitado={guardando}
          conError={intentado}
          onCambiar={(areas) => cambiar("areas", areas)}
        />
      </Card>

      <Card titulo="Comportamiento al registrar">
        <Field
          htmlFor={`${id}-politica`}
          etiqueta="Política de vehículo"
          ayuda={politica.ayuda}
        >
          <Select
            id={`${id}-politica`}
            value={valores.politica}
            onChange={(evento) => cambiar("politica", evento.target.value as OpcionPolitica)}
          >
            {POLITICAS.map((una) => (
              <option
                key={una.valor}
                value={una.valor}
              >
                {una.nombre}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          htmlFor={`${id}-transporte`}
          etiqueta="Transporte por defecto al registrar"
          ayuda="El funcionario puede cambiarlo en cada operativo."
        >
          <Select
            id={`${id}-transporte`}
            value={valores.tipoTransportePorDefecto}
            onChange={(evento) =>
              cambiar("tipoTransportePorDefecto", evento.target.value as TipoTransporte)
            }
          >
            {[...OPCIONES_TRANSPORTE]
              // «Propios medios» primero: es lo que propone un formulario nuevo.
              .sort((a, b) => Number(b.valor === "PROPIOS_MEDIOS") - Number(a.valor === "PROPIOS_MEDIOS"))
              .map((opcion) => (
                <option
                  key={opcion.valor}
                  value={opcion.valor}
                >
                  {opcion.nombre}
                </option>
              ))}
          </Select>
        </Field>
        {/* Matriz del registro configurable (2026-11-24, B5): permitidos y nombre corto. */}
        <fieldset className="flex min-w-0 flex-col gap-1.5" data-transportes-permitidos>
          <legend className="ds-field-label">Transportes permitidos</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {OPCIONES_TRANSPORTE.map((opcion) => (
              <Checkbox
                key={opcion.valor}
                etiqueta={opcion.nombre}
                checked={valores.transportesPermitidos.includes(opcion.valor)}
                onChange={(evento) =>
                  cambiar(
                    "transportesPermitidos",
                    evento.target.checked
                      ? [...valores.transportesPermitidos, opcion.valor]
                      : valores.transportesPermitidos.filter((tipo) => tipo !== opcion.valor),
                  )
                }
              />
            ))}
          </div>
          {errorTransporte ? (
            <p role="alert" className="ds-field-error">
              {errorTransporte}
            </p>
          ) : (
            <p className="ds-field-ayuda">
              Los demás se ven apagados en el registro y el servidor los rechaza.
            </p>
          )}
        </fieldset>
      {/*
        ID OPERATIVO (2026-11-18): «Prefijo fijo» o «Tipo elegible», con sus tipos y la regla del
        tipo por defecto. Solo al editar: un formulario nace con prefijo fijo.
      */}
      {!esAlta && (
        <SeccionIdOperativo
          codigoFormulario={fila.codigo}
          valor={idOperativo}
          onCambiar={setIdOperativo}
          prefijoFijo={fila.prefijoMostrado}
          numeraPorArea={
            fila.variosPorPersona ||
            Boolean(fila.cantidadPorZona) ||
            Boolean(fila.elegirUnaArea) ||
            fila.prefijos.some((uno) => uno.area !== null && !uno.adicional)
          }
          error={intentado || cambioIdOperativo ? errorIdOperativo : null}
          deshabilitado={guardando}
        />
      )}
        {GRUPOS_BANDERAS.map((grupo) => (
          <div
            key={grupo.titulo}
            role="group"
            aria-label={grupo.titulo}
            className="flex flex-col gap-2"
          >
            <p className="ds-field-label">{grupo.titulo}</p>
            {grupo.banderas
              // D1 (2026-12-10): el trámite por identificador solo en los que registran por zonas.
              .filter((bandera) => bandera.nombre !== "tramitePorIdentificador" || Boolean(fila?.cantidadPorZona))
              .map((bandera) => (
              <Toggle
                key={bandera.nombre}
                id={`${id}-${bandera.nombre}`}
                etiqueta={bandera.etiqueta}
                descripcion={bandera.descripcion}
                checked={valores[bandera.nombre]}
                // Sin el split no hay copias por persona: la cantidad queda apagada.
                deshabilitado={bandera.nombre === "cantidadPorPersona" && !valores.variosPorPersona}
                onChange={(evento) => alternarBandera(bandera.nombre, evento.target.checked)}
              />
            ))}
            {/* Tope de personas por operativo (2026-10-28): «Sin tope» en todos menos el 8 (1). */}
            {grupo.titulo === "Personal" && (
              <Field
                htmlFor={`${id}-maxPersonas`}
                etiqueta="Máximo de personas por operativo"
                ayuda="Con 1, cada operativo lleva una sola persona y el registro ofrece «Reemplazar»."
                className="max-w-xs"
              >
                <Select
                  id={`${id}-maxPersonas`}
                  compacto
                  value={valores.maxPersonas}
                  onChange={(evento) => cambiar("maxPersonas", evento.target.value)}
                >
                  <option value="">Sin tope</option>
                  {Array.from({ length: 10 }, (_, indice) => String(indice + 1)).map((valor) => (
                    <option key={valor} value={valor}>
                      {valor}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </div>
        ))}
      </Card>
    </Drawer>
  );
};

export default DrawerFormulario;

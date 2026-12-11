/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Alta desde el directorio de Auth central
 * Archivo: PasoFichaFuncionario.tsx
 * Responsabilidad: Paso 2 del alta — completar la ficha, dentro del cajón (sin modal propio).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-30
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SOLO LOS CAMPOS: el `<Formik>` y el pie los provee `DrawerFlujoAlta`. Lee los valores por
 * `useFormikContext`.
 *
 * POR SECCIONES DESDE EL 2026-10-08: Persona · Nombre en el cuadro · Vinculación · Contacto.
 *
 *   · Modo AUTH: la persona va en una tarjeta de solo lectura (iniciales, nombre de Auth, cédula,
 *     correo institucional y dependencia) con «Cambiar». El correo institucional se muestra en
 *     Contacto SOLO LECTURA con «🔒 Viene de Auth central; se corrige allá»: lo toma el SERVIDOR
 *     de Auth por la cédula (`origen: "AUTH"`), no lo que diga el navegador.
 *   · Modo MANUAL: sin Auth; cédula (obligatoria) y los dos correos son campos.
 *   · Modo EDICIÓN: la cédula en solo lectura; los correos editables.
 *   · Jornada laboral (2026-10-23, reemplaza al tipo de contrato): combo con las jornadas activas,
 *     SIN valor por defecto (RN-26 se decide mirando), con sus días y horas debajo.
 *   · Área obligatoria sin precargar; zonal («Sin zonal»), cargo y teléfono opcionales.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): cada sección es una `ui/Card` y cada campo un
 * `ui/Field` con `Input` o `Select`, atado a Formik por `useField` (`CampoTexto`, `CampoLista`).
 * El error solo se ve con el campo tocado —Formik los toca todos al intentar guardar— y se anuncia.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useField, useFormikContext } from "formik";
import type { FC } from "react";

import Alert from "../ui/Alert.tsx";
import Button from "../ui/Button.tsx";
import Card from "../ui/Card.tsx";
import Field from "../ui/Field.tsx";
import Input from "../ui/Input.tsx";
import SearchSelect from "../ui/SearchSelect.tsx";
import Select from "../ui/Select.tsx";
import Iconos from "../common/Iconos.tsx";
import type { AreaPersonal, Zonal } from "../../interfaces/Formulario.ts";
import { useJornadasLaborales } from "../../hooks/useJornadasLaborales.ts";
import { jornadasElegibles, textoJornada } from "../../utils/jornadaLaboral.util.ts";
import { NOMBRE_AREA } from "../../utils/personal.util.ts";

/**
 * Valores de la ficha en el cajón. `area` y `jornadaLaboralId` admiten "" = SIN elegir (no hay
 * valor por defecto). Yup los exige al guardar.
 */
export type ValoresFichaAlta = {
  cedula: string;
  apellidos: string;
  nombres: string;
  telefono: string;
  correoInstitucional: string;
  correoPersonal: string;
  cargo: string;
  area: AreaPersonal | "";
  /** Id de la jornada laboral como texto (valor del `<select>`); "" = sin elegir. */
  jornadaLaboralId: string;
  /** Id de la zonal como texto (clave del buscador); "" = sin zonal. */
  zonalId: string;
};

/**
 * Lo que Auth sabe de la persona elegida, para la tarjeta de solo lectura. El correo de Auth es el
 * INSTITUCIONAL (la cuenta AD); el personal no lo conoce Auth y se captura aparte.
 */
export type ResumenAuth = {
  nombre: string;
  cedula: string;
  correoInstitucional: string;
  dependencia?: string | null;
};

/** Iniciales para la tarjeta: primeras letras de las dos primeras palabras del nombre. */
const inicialesDe = (nombre: string): string =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra[0] ?? "")
    .join("")
    .toUpperCase();

type CampoFichaProps = {
  nombre: keyof ValoresFichaAlta;
  etiqueta: string;
  obligatorio?: boolean;
};

/** El mensaje de error del campo, solo si ya se tocó. */
const useErrorVisible = (nombre: keyof ValoresFichaAlta) => {
  const [campo, meta] = useField<string>(nombre);
  const error = meta.touched && meta.error ? meta.error : null;
  return { campo, error };
};

/** Un campo de texto de la ficha (`ui/Field` + `ui/Input`) atado a Formik. */
const CampoTexto: FC<
  CampoFichaProps & {
    tipo?: "text" | "email" | "tel";
    placeholder?: string;
    deshabilitado?: boolean;
  }
> = ({ nombre, etiqueta, obligatorio = false, tipo = "text", placeholder, deshabilitado = false }) => {
  const { campo, error } = useErrorVisible(nombre);
  return (
    <Field htmlFor={nombre} etiqueta={etiqueta} obligatorio={obligatorio} error={error} anunciarError>
      <Input
        {...campo}
        type={tipo}
        placeholder={placeholder}
        disabled={deshabilitado}
        error={Boolean(error)}
      />
    </Field>
  );
};

/** Una lista de la ficha (`ui/Field` + `ui/Select`) atada a Formik, con su opción vacía. */
const CampoLista: FC<
  CampoFichaProps & {
    opcionVacia: string;
    opciones: { valor: string; nombre: string }[];
  }
> = ({ nombre, etiqueta, obligatorio = false, opcionVacia, opciones }) => {
  const { campo, error } = useErrorVisible(nombre);
  return (
    <Field htmlFor={nombre} etiqueta={etiqueta} obligatorio={obligatorio} error={error} anunciarError>
      <Select {...campo} value={campo.value || ""} error={Boolean(error)}>
        <option value="">{opcionVacia}</option>
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.nombre}
          </option>
        ))}
      </Select>
    </Field>
  );
};

/** La zonal de la ficha con buscador (DS v4): vacía es «Sin zonal». */
const CampoZonal: FC<{ opciones: { valor: string; nombre: string }[] }> = ({ opciones }) => {
  const { campo, error } = useErrorVisible("zonalId");
  const { setFieldValue } = useFormikContext<ValoresFichaAlta>();
  return (
    <Field htmlFor="zonalId" etiqueta="Zonal (opcional)" error={error} anunciarError vincular={false}>
      <SearchSelect
        modo="single"
        id="zonalId"
        etiqueta="Zonales"
        opciones={opciones.map((opcion) => ({ clave: opcion.valor, texto: opcion.nombre }))}
        valor={campo.value || ""}
        onCambio={(clave) => void setFieldValue("zonalId", clave)}
        marcador="Sin zonal · buscar…"
        invalido={Boolean(error)}
      />
    </Field>
  );
};

type PasoFichaFuncionarioProps = {
  /** «auth»/«manual» son ALTA; «edicion» corrige una ficha existente (cédula en solo lectura). */
  modo: "auth" | "manual" | "edicion";
  resumen: ResumenAuth | null;
  areasQueGestiona: AreaPersonal[];
  zonales: Zonal[];
  /** «Cambiar» / volver al paso 1 a elegir otra persona (conserva lo escrito). */
  onCambiar: () => void;
};

const PasoFichaFuncionario: FC<PasoFichaFuncionarioProps> = ({
  modo,
  resumen,
  areasQueGestiona,
  zonales,
  onCambiar,
}) => {
  const { values } = useFormikContext<ValoresFichaAlta>();
  const { jornadas } = useJornadasLaborales();
  // La que ya tiene la ficha se sigue ofreciendo aunque se haya desactivado.
  const actualId = values.jornadaLaboralId ? Number(values.jornadaLaboralId) : null;
  const opcionesJornada = jornadasElegibles(jornadas, actualId);
  const elegida = jornadas.find((jornada) => jornada.id === actualId);
  // Igual con la zonal (2026-10-26): la desactivada solo se ofrece a quien ya la tiene, y se dice.
  const zonalActualId = values.zonalId ? Number(values.zonalId) : null;
  const opcionesZonal = zonales
    .filter((zonal) => zonal.activo !== false || zonal.id === zonalActualId)
    .map((zonal) => ({
      valor: String(zonal.id),
      nombre: zonal.activo === false ? `${zonal.nombre} (desactivada)` : zonal.nombre,
    }));

  return (
    <div className="flex flex-col gap-4">
      {modo === "auth" && resumen && (
        <Card titulo="Persona">
          <div className="flex items-center gap-3">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-badge bg-primary text-sm font-semibold text-primary-content"
              aria-hidden="true"
            >
              {inicialesDe(resumen.nombre)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">{resumen.nombre}</span>
              <span className="text-xs text-ayuda">
                <span className="app-id">{resumen.cedula}</span>
                {resumen.correoInstitucional ? ` · ${resumen.correoInstitucional}` : ""}
              </span>
              <span className="flex items-center gap-1 text-xs text-ayuda">
                <Iconos nombre="permisos" />
                {resumen.dependencia ? `${resumen.dependencia} · ` : ""}
                datos de Auth central, solo lectura
              </span>
            </div>
            <Button variante="ghost" tamano="sm" onClick={onCambiar}>
              Cambiar
            </Button>
          </div>
        </Card>
      )}

      {modo === "manual" && <Alert variante="warning">Registro sin Auth central.</Alert>}

      <Card titulo="Nombre en el cuadro">
        {modo === "manual" && <CampoTexto nombre="cedula" etiqueta="Cédula" obligatorio />}
        {modo === "edicion" && <CampoTexto nombre="cedula" etiqueta="Cédula" deshabilitado />}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <CampoTexto nombre="apellidos" etiqueta="Apellidos" obligatorio />
          <CampoTexto nombre="nombres" etiqueta="Nombres" obligatorio />
        </div>
        {modo === "auth" && (
          <span className="text-xs text-ayuda">
            Auth trae el nombre completo; el sistema lo dividió en apellidos y
            nombres. Revise que quedó bien.
          </span>
        )}
      </Card>

      <Card titulo="Vinculación">
        {/* Jornada laboral PRIMERO, sin valor por defecto (RN-26, 2026-10-23). */}
        <CampoLista
          nombre="jornadaLaboralId"
          etiqueta="Jornada laboral"
          obligatorio
          opcionVacia="Seleccione…"
          opciones={opcionesJornada.map((jornada) => ({
            valor: String(jornada.id),
            nombre: jornada.activo ? jornada.nombre : `${jornada.nombre} (desactivada)`,
          }))}
        />
        <p className="-mt-1 text-xs text-ayuda">
          {elegida
            ? `${textoJornada(elegida)}. Fuera de ella no se la convoca.`
            : "Define en qué días y horas se la puede convocar. Sin jornada no se la convoca."}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <CampoLista
            nombre="area"
            etiqueta="Área"
            obligatorio
            opcionVacia="Seleccione…"
            opciones={areasQueGestiona.map((area) => ({ valor: area, nombre: NOMBRE_AREA[area] }))}
          />
          {/*
            ZONAL PARA TODAS LAS ÁREAS (2026-10-08) y siempre visible: es la MISMA columna que
            escribe la matriz de cobertura. Vacía significa «Sin zonal».
          */}
          <CampoZonal opciones={opcionesZonal} />
        </div>
        <CampoTexto
          nombre="cargo"
          etiqueta="Cargo (opcional)"
          placeholder="Ej. Agente AMC, Inspector Notificador"
        />
      </Card>

      <Card titulo="Contacto">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {modo === "auth" ? (
            <Field
              htmlFor="correoInstitucionalAuth"
              etiqueta="Correo institucional"
              ayuda={
                <span className="flex items-center gap-1">
                  <Iconos nombre="permisos" />
                  Viene de Auth central; se corrige allá.
                </span>
              }
            >
              <Input value={values.correoInstitucional} readOnly />
            </Field>
          ) : (
            <CampoTexto
              nombre="correoInstitucional"
              etiqueta="Correo institucional (opcional)"
              tipo="email"
            />
          )}
          <CampoTexto
            nombre="correoPersonal"
            etiqueta="Correo personal (opcional)"
            tipo="email"
            placeholder="nombre@correo.com"
          />
        </div>
        <CampoTexto
          nombre="telefono"
          etiqueta="Teléfono (opcional)"
          tipo="tel"
          placeholder="09XXXXXXXX"
        />
      </Card>
    </div>
  );
};

export default PasoFichaFuncionario;

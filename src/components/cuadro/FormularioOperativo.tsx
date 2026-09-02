/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: FormularioOperativo.tsx
 * Responsabilidad: Capturar el operativo en disposición horizontal.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * DISPOSICIÓN HORIZONTAL, EN CUATRO COLUMNAS. FASE5 §4.1.
 *
 * La meta declarada por el Product Owner es **registrar un operativo en dos o tres
 * minutos**. Un formulario en una sola columna obliga a desplazarse para ver lo que ya se
 * escribió, y a 1440 px desperdicia dos tercios de la pantalla.
 *
 * La rejilla es `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`: a 375 px los
 * campos se apilan sin desbordamiento, y a 1440 px caben las cuatro columnas sin
 * desplazamiento horizontal.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * CADA CAMPO OCUPA LO QUE PIDE SU CONTENIDO. Repartido el 2026-08-26.
 *
 * Hasta entonces los siete campos ocupaban lo mismo, y el ancho de una caja no decía
 * nada sobre lo que cabía dentro. Al subir el contenedor a 110rem la columna pasó de
 * 296 a 373 px y el desajuste se volvió visible: **dos cajas de 373 px para `08:00` y
 * `18:00`**, y media rejilla vacía en las dos últimas filas.
 *
 * El reparto de ahora, a `xl`:
 *
 *   Horario · Zonal · Punto de encuentro · Tipo de control      ← cuándo y dónde
 *   Instituciones ×2 · Personal asignado ×2                     ← con qué apoyo, y quién
 *   Observaciones ×2                                            ← las notas
 *
 * A `lg` son tres columnas y a `sm` dos; los tramos se declaran por punto de ruptura
 * para que **ninguna fila quede a medias en ninguno de los tres**. Cambiar el orden de
 * un campo cambia el reparto: la rejilla se llena en el orden del DOM.
 *
 * ─────────────────────────────────────────────────────────────────────────────────
 * PERSONAL BAJÓ DE CUATRO COLUMNAS A DOS EL 2026-08-27, e Instituciones subió a su lado.
 * Ese mismo día se invirtió el orden de los dos: **instituciones a la izquierda**.
 *
 * Con el campo a fila entera, los candidatos se pintaban en tres columnas y las dos
 * últimas filas de la rejilla quedaban desequilibradas. Ahora comparten fila.
 *
 * **La lista interna baja a dos columnas con él, y eso no es cosmético.** A media fila
 * con tres columnas la celda queda en 291 px y el motivo que redacta el servidor pasa a
 * tres renglones —el defecto que D-3 corrigió—; con dos columnas mide 436 px y ocupa los
 * mismos dos renglones que ocupaba antes. Está medido en `SelectorPersonal`.
 *
 * **Observaciones se queda a media fila, y la rejilla termina con dos columnas libres.**
 * A fila entera su renglón pasaría de 229 caracteres; el 26-AGO ya se bajó de fila entera
 * a media porque 190 estaba «muy por encima de la medida en que se lee cómodo». El hueco
 * va al final, justo encima del pie de acción, y no parte ninguna fila por la mitad.
 * ─────────────────────────────────────────────────────────────────────────────────
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * QUÉ FALTA SE DICE ANTES DE PULSAR, Y DÓNDE FALLÓ SE SEÑALA DESPUÉS. D-10 y D-11,
 * 2026-08-26.
 *
 * Con siete campos repartidos en cuatro columnas, quien pulsaba «Registrar» y fallaba
 * no recibía más que un formulario que no se movía: los mensajes estaban ahí, en rojo,
 * pero **había que encontrarlos recorriendo la rejilla con la vista**. Y para un lector
 * de pantalla ni eso: el mensaje era un `<span>` de color, sin `role`, sin que el control
 * dijera estar inválido y sin que lo citara.
 *
 * Tres piezas, y ninguna toca las reglas de validación:
 *
 *   1. Cada control declara `aria-required`, `aria-invalid` y `aria-describedby` con el
 *      `id` de su mensaje, que va con `role="alert"`. El color deja de ser la única
 *      señal, que es lo que la regla 6 no admite.
 *   2. `ResumenDeEnvio` dice **en palabras** qué falta —«Falta horario, zonal, punto de
 *      encuentro»— antes de que se pulse nada, y junto al botón, no al final de la
 *      rejilla.
 *   3. `FocoAlPrimerError` lleva el cursor al primer campo inválido cuando el envío se
 *      detiene.
 *
 * EL RESUMEN LE PREGUNTA AL MISMO ESQUEMA, no a una lista paralela. `camposConFallo`
 * llama a `esquemaOperativo.validateSync`: si mañana un campo deja de ser obligatorio,
 * el resumen se entera solo. Una segunda lista de obligatorios acabaría discrepando de
 * la primera, y la que se lee en pantalla sería la equivocada.
 *
 * NO SE MIRA `errors` DE FORMIK PARA EL RESUMEN, y es deliberado: Formik no valida al
 * montar, así que hasta el primer cambio `errors` está vacío y el resumen anunciaría
 * «listo» sobre un formulario en blanco.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * FORMIK ES LA ÚNICA FUENTE DE VERDAD del formulario, incluidos los selectores en
 * cascada. Con la mitad de los valores en Formik y la otra mitad en estado propio de la
 * página, limpiar el formulario tras registrar habría que hacerlo dos veces, y la segunda
 * se olvida.
 */

import {
  Field,
  Form,
  Formik,
  useFormikContext,
  type FormikErrors,
  type FormikHelpers,
  type FormikProps,
} from "formik";
import { useEffect, useMemo, useRef, type FC, type Ref } from "react";
import { ValidationError } from "yup";

import { esquemaOperativo } from "../../config/validationSchemas.ts";
import type { CatalogosFormulario } from "../../interfaces/Formulario.ts";
import type { PersonaElegible } from "../../interfaces/Personal.ts";
import { TextAreaInput } from "../forms/FormikField.tsx";
import SelectorTokens from "../forms/SelectorTokens.tsx";
import {
  comoDuracion,
  cruzaMedianoche,
  duracionEnHoras,
  horasSeleccionables,
} from "../../utils/horario.util.ts";
import {
  OPCION_ADICIONALES,
  VALORES_INICIALES,
  type ValoresOperativo,
} from "../../utils/valoresOperativo.util.ts";
import SelectorPersonal, {
  type PersonaAgregada,
} from "./SelectorPersonal.tsx";
import SelectorZonalPunto from "./SelectorZonalPunto.tsx";

type Institucion = CatalogosFormulario["instituciones"][number];

/**
 * Los errores del formulario, más el del personal.
 *
 * `personal` NO ES UNA CLAVE DE `ValoresOperativo`, y no puede serlo: las personas
 * asignadas viven fuera de Formik. Formik admite que `validate` devuelva claves que no
 * están en los valores —las trata como cualquier otro error y bloquea el envío— pero su
 * tipo `FormikErrors<T>` solo conoce las de `T`.
 *
 * SE DECLARA AQUÍ EN LUGAR DE FORZAR EL ACCESO en los dos sitios que lo leen: un `as` con
 * un tipo con nombre dice **qué** se está afirmando; uno anónimo repetido dos veces solo
 * silencia al compilador.
 */
type ErroresDelOperativo = FormikErrors<ValoresOperativo> & {
  personal?: string;
};

/**
 * ETIQUETAS DEL SELECTOR DE INSTITUCIONES, FUERA DEL COMPONENTE A PROPÓSITO.
 *
 * `SelectorTokens` las lleva en las dependencias de su filtro memoizado. Declaradas en
 * línea serían funciones nuevas en cada pintado y el filtro se recalcularía siempre, que
 * es tanto como no haberlo memoizado.
 */
const siglaDeInstitucion = (institucion: Institucion): string =>
  institucion.sigla;

/**
 * En la semilla actual varias instituciones traen `sigla` y `nombre` iguales —«AMC · AMC»,
 * «Secretaría de Seguridad · Secretaría de Seguridad»—. Repetirlo no informa de nada y
 * duplica el ancho de la fila, así que cuando coinciden se escribe una sola vez.
 */
const nombreDeInstitucion = (institucion: Institucion): string =>
  institucion.sigla === institucion.nombre
    ? institucion.nombre
    : `${institucion.sigla} · ${institucion.nombre}`;

/**
 * LOS CAMPOS EN EL ORDEN DEL DOM, que es el orden en que se leen y en que los recorre
 * el tabulador. De él salen dos cosas: el orden del resumen y **cuál es «el primero» al
 * que va el foco**. Mover un campo en la rejilla obliga a moverlo aquí, o el foco
 * saltará a uno que está más abajo.
 *
 * `horaInicio` y `horaFin` comparten el nombre «horario» porque comparten etiqueta y
 * renglón de error: nombrarlos por separado diría «falta horario, horario».
 *
 * `formularioCodigo` no tiene control en esta pantalla —lo elige el selector de
 * formularios, fuera— y por eso no lleva `id`. Sigue en la lista porque si falla es lo
 * que hay que decir; sin él el resumen anunciaría «listo» ante un envío que se detiene.
 */
const CAMPOS_DEL_FORMULARIO: ReadonlyArray<{
  campo: keyof ValoresOperativo;
  nombre: string;
  id: string | null;
}> = [
  { campo: "formularioCodigo", nombre: "formulario", id: null },
  { campo: "horaInicio", nombre: "horario", id: "horaInicio" },
  { campo: "horaFin", nombre: "horario", id: "horaFin" },
  { campo: "zonalId", nombre: "zonal", id: "zonal" },
  { campo: "punto", nombre: "punto de encuentro", id: "punto" },
  {
    campo: "puntoLibre",
    nombre: "punto de encuentro adicional",
    id: "puntoLibre",
  },
  { campo: "tipoControl", nombre: "tipo de control", id: "tipoControl" },
  { campo: "tipoLibre", nombre: "tipo de control adicional", id: "tipoLibre" },
  { campo: "institucionesIds", nombre: "instituciones", id: "instituciones" },
  { campo: "observaciones", nombre: "observaciones", id: "observaciones" },
];

/**
 * Los campos que el esquema rechaza, preguntándole a él y no a una copia de sus reglas.
 *
 * `abortEarly: false` es lo que hace que devuelva **todos** los fallos y no solo el
 * primero: con el valor por omisión el resumen nombraría un campo cada vez, y harían
 * falta tres envíos para enterarse de los tres que faltan.
 */
const camposConFallo = (valores: ValoresOperativo): Set<string> => {
  try {
    esquemaOperativo.validateSync(valores, { abortEarly: false });
    return new Set();
  } catch (fallo) {
    // Lo que no sea un rechazo de validación es un defecto nuestro, y debe salir.
    if (!(fallo instanceof ValidationError)) throw fallo;

    // `inner` viene vacío cuando el rechazo es del objeto entero y no de un campo.
    const fallos = fallo.inner.length > 0 ? fallo.inner : [fallo];

    return new Set(
      fallos.map((uno) => uno.path ?? "").filter((ruta) => ruta !== ""),
    );
  }
};

/**
 * Qué falta para poder enviar, en palabras y junto al botón. D-11.
 *
 * El pie era `justify-end` con dos botones y nada más. Con siete campos en cuatro
 * columnas, quien pulsaba y fallaba tenía que buscar visualmente cuál se había quedado
 * atrás.
 *
 * VA EN `role="status"` Y NO EN `role="alert"`, y la diferencia importa: se lee mientras
 * se escribe y cambia con cada campo que se completa. Un `alert` interrumpiría al lector
 * de pantalla en mitad de la frase; `status` espera a que termine.
 *
 * EL COLOR NO ES LA SEÑAL (regla 6). La frase dice lo mismo en blanco y negro; el tono
 * solo la acompaña.
 */
const ResumenDeEnvio: FC<{ faltaPersonal: boolean }> = ({ faltaPersonal }) => {
  const { values } = useFormikContext<ValoresOperativo>();

  const faltantes = useMemo(() => {
    const fallidos = camposConFallo(values);
    const nombres: string[] = [];

    for (const { campo, nombre } of CAMPOS_DEL_FORMULARIO) {
      if (fallidos.has(campo) && !nombres.includes(nombre)) {
        nombres.push(nombre);
      }
    }

    /*
      EL PERSONAL ENTRA APARTE, Y ES LA ÚNICA EXCEPCIÓN A «EL RESUMEN LE PREGUNTA AL MISMO
      ESQUEMA». No puede salir de `camposConFallo` porque **no es un campo de Formik**: las
      personas asignadas viven en un estado de la página —y en modo edición, en el propio
      operativo—, no en `values`. Meterlas en Formik para poder validarlas ahí obligaría a
      reescribir el camino de asignación inmediata de P-02 y del modo aporte.

      VA AL FINAL DE LA FRASE a propósito: los campos de arriba se corrigen tecleando y
      éste exige elegir gente, que es el paso más largo.
    */
    if (faltaPersonal) nombres.push("personal asignado");

    return nombres;
  }, [values, faltaPersonal]);

  return (
    <p
      role="status"
      className={`text-sm ${
        faltantes.length > 0 ? "text-error" : "text-base-content/70"
      }`}
    >
      {faltantes.length > 0
        ? `Falta ${faltantes.join(", ")}`
        : "Listo para enviar: no falta ningún campo"}
    </p>
  );
};

/**
 * Al detenerse el envío, el cursor va al primer campo inválido.
 *
 * NO PINTA NADA: existe por su efecto. Se monta dentro de `<Formik>` porque necesita su
 * contexto, y devolver `null` es más honesto que colgarle el efecto a un componente que
 * sí dibuja algo.
 *
 * SE ACTÚA UNA VEZ POR INTENTO, y de ahí el `useRef`. `errors` está en las dependencias
 * —el lint lo exige, y con razón—, así que sin ese guardián el foco saltaría al primer
 * campo inválido **con cada tecla** pulsada después de un envío fallido, y corregir el
 * segundo campo sería imposible.
 *
 * Y SE ESPERA A QUE LA VALIDACIÓN TERMINE: Formik incrementa `submitCount` antes de
 * validar, así que mirar `errors` mientras `isValidating` es leer el resultado anterior.
 */
const FocoAlPrimerError: FC = () => {
  const { submitCount, isValidating, errors } =
    useFormikContext<ValoresOperativo>();
  const intentoAtendido = useRef(0);

  useEffect(() => {
    if (isValidating || submitCount === intentoAtendido.current) return;
    intentoAtendido.current = submitCount;

    const primero = CAMPOS_DEL_FORMULARIO.find(({ campo }) => errors[campo]);
    if (!primero?.id) return;

    document.getElementById(primero.id)?.focus();
  }, [submitCount, isValidating, errors]);

  return null;
};

type FormularioOperativoProps = {
  /**
   * Solo el código, no el formulario entero: es lo único que este componente necesita
   * —viaja en el cuerpo de la petición— y pedir el objeto completo obligaría a P-02 a
   * fabricar uno para editar, cuando lo que tiene es el operativo.
   */
  formularioCodigo: string;
  catalogos: CatalogosFormulario | null;
  puntos: CatalogosFormulario["puntos"];
  cargandoPuntos: boolean;
  onZonalElegida: (zonalId: number | null) => void;
  /**
   * Avisa del horario en cuanto se elige, para que la lista de personal se pida con él.
   *
   * SIN ESTO EL SERVIDOR NO PUEDE FILTRAR. `GET /personal/elegible` aplica las seis
   * reglas de descanso **solo si recibe el horario**; sin él únicamente puede descartar
   * por área y por ausencia. La pantalla lo pedía sin horario, así que ofrecía a gente
   * ya ocupada y el cruce solo aparecía al asignar, con el operativo ya creado.
   */
  onHorarioElegido: (horaInicio: string, horaFin: string) => void;

  candidatos: PersonaElegible[];
  cargandoPersonal: boolean;
  personalAgregado: PersonaAgregada[];
  onAgregarPersona: (persona: PersonaElegible) => void;
  onRetirarPersona: (funcionarioId: number) => void;
  avisoPersonal: string | null;
  /**
   * Que la asignación se guardó, dicho en palabras. Ver `SelectorPersonal.confirmacion`.
   *
   * OPCIONAL PORQUE NO APLICA AL ALTA. Al componer un operativo nuevo el personal viaja
   * con él al pulsar «Registrar»: no hay nada guardado que confirmar hasta entonces, y
   * decir que sí lo hay sería mentir sobre el estado del servidor.
   */
  confirmacionPersonal?: string | null;

  /**
   * Valores de partida. Sin ellos el formulario nace vacío, que es el registro (P-01);
   * con ellos, edita un operativo existente (P-02) con las mismas validaciones.
   */
  valoresIniciales?: ValoresOperativo;
  /** Texto del botón principal. «Registrar operativo» al crear; otro al editar. */
  textoAccion?: string;
  /** Acción secundaria, para cancelar la edición. Sin ella no se dibuja el botón. */
  onCancelar?: () => void;

  /** RN-56 y RN-58: la ventana cerrada o el cuadro cerrado bloquean la captura. */
  bloqueado: boolean;
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * TODO EN LECTURA MENOS EL PERSONAL. 2026-08-25, PER-06.
   *
   * Es el caso del departamento que **aporta** al formulario compartido: el DMIT en la
   * patrulla ECU y en la reacción nocturna. Puede poner y quitar su gente; el horario,
   * el punto, el tipo y las instituciones son del departamento dueño.
   *
   * ES OTRA VARA QUE `bloqueado`, y hay que mantenerlas separadas. `bloqueado` es
   * horario —la ventana cerró, el cuadro se cerró— y **también apaga el personal**; esto
   * es de permiso y **deja el personal vivo**. Fundirlas dejaría al DMIT sin poder
   * asignar, que es lo único que se le abrió.
   *
   * El botón de guardar **no se pinta**, no se pinta apagado: no hay nada que enviar,
   * porque el personal se guarda solo. Un botón apagado insinuaría que en otro momento
   * serviría, y aquí no serviría nunca.
   *
   * Es el mismo patrón de la regla 9 con la DAF en P-03: llega todo deshabilitado menos
   * lo que a ese perfil le toca.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  soloPersonal?: boolean;
  guardando: boolean;
  onGuardar: (
    valores: ValoresOperativo,
    ayudas: FormikHelpers<ValoresOperativo>,
  ) => void | Promise<void>;
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * PARA LEER LO TECLEADO SIN HABERLO ENVIADO. 2026-09-01.
   *
   * Lo pide P-01 desde que registrar y corregir comparten una sola instancia de este
   * formulario: al pulsar «Editar» hay que guardar el borrador de la captura antes de
   * que los valores del operativo ocupen los mismos campos, y devolverlo al salir. La
   * promesa de la cabecera de P-01 —«LO CAPTURADO NUNCA SE PIERDE»— depende de esto.
   *
   * ES UNA REFERENCIA, NO UN `onChange`. Avisar del valor en cada pulsación obligaría a
   * la página a guardar estado en cada tecla y a repintar el formulario entero con ella;
   * aquí solo se lee, y solo en el instante en que se cambia de modo.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  refFormik?: Ref<FormikProps<ValoresOperativo>>;
};

const FormularioOperativo: FC<FormularioOperativoProps> = ({
  formularioCodigo,
  catalogos,
  puntos,
  cargandoPuntos,
  onZonalElegida,
  onHorarioElegido,
  candidatos,
  cargandoPersonal,
  personalAgregado,
  onAgregarPersona,
  onRetirarPersona,
  avisoPersonal,
  confirmacionPersonal = null,
  valoresIniciales,
  textoAccion = "Registrar operativo",
  onCancelar,
  bloqueado,
  soloPersonal = false,
  guardando,
  onGuardar,
  refFormik,
}) => (
  <Formik<ValoresOperativo>
    innerRef={refFormik}
    initialValues={
      valoresIniciales ?? { ...VALORES_INICIALES, formularioCodigo }
    }
    enableReinitialize
    validationSchema={esquemaOperativo}
    /*
      ═══════════════════════════════════════════════════════════════════════════════
      EL PERSONAL ES OBLIGATORIO, Y SE VALIDA AQUÍ Y NO EN YUP. 2026-09-02.

      Lo pidió el negocio, y **es lo que `FASE5` §7 especificaba desde el diseño**: «Personal
      · al menos una persona · al enviar · `alert alert-error` sobre el bloque». Lo que se
      construyó fue lo contrario, y así quedó escrito en la regla 14 de `CLAUDE.md`. Se
      resuelve a favor del wireframe.

      NO PUEDE IR EN `esquemaOperativo` porque el personal **no es un campo de Formik**:
      vive en un estado de la página, y en modo edición en el propio operativo. `validate`
      sí lo alcanza, porque se declara aquí y cierra sobre la propiedad.

      FORMIK LO TRATA COMO CUALQUIER OTRO ERROR: mientras exista, `handleSubmit` no llama a
      `onGuardar`. No hace falta apagar el botón —y no se apaga—, que es el mismo criterio
      que ya sigue el resto del formulario: se pulsa, no sale, y se dice por qué.

      EN MODO APORTE NO APLICA. Allí no hay botón de guardar —el personal se escribe en cada
      clic— y exigir una lista que ya está guardada bloquearía un envío que no existe.
      ═══════════════════════════════════════════════════════════════════════════════
    */
    validate={() =>
      !soloPersonal && personalAgregado.length === 0
        ? {
            personal:
              "Asigne al menos una persona al operativo antes de registrarlo.",
          }
        : {}
    }
    onSubmit={onGuardar}
  >
    {({ values, setFieldValue, errors, touched, submitCount }) => {
      /*
        SOLO DESPUÉS DEL PRIMER ENVÍO, como el resto de los errores del formulario: quien
        abre la pantalla no tiene por qué encontrarse un aviso rojo sobre un bloque que
        todavía no ha tenido ocasión de llenar. `submitCount` es lo que distingue «aún no
        lo ha intentado» de «lo intentó y falta».
      */
      const errorPersonal = (errors as ErroresDelOperativo).personal;
      const faltaPersonal = submitCount > 0 && Boolean(errorPersonal);
      const duracion = duracionEnHoras(values.horaInicio, values.horaFin);

      /*
        UN SOLO MENSAJE PARA LOS DOS SELECTORES, resuelto aquí y no en tres sitios.
        Los dos comparten etiqueta, renglón de error e `id` de mensaje, así que los
        dos citan el mismo `horario-error` en su `aria-describedby`.

        El del inicio manda cuando fallan los dos: es el que se corrige primero.
      */
      const errorInicio =
        touched.horaInicio && errors.horaInicio ? errors.horaInicio : undefined;
      const errorFin =
        touched.horaFin && errors.horaFin ? errors.horaFin : undefined;
      const errorHorario = errorInicio ?? errorFin;

      return (
        <Form className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {/*
              ═══════════════════════════════════════════════════════════════════
              EL HORARIO ES UN RANGO, Y DESDE EL 2026-08-26 SE PINTA COMO UNO.

              Eran dos campos independientes, cada uno en su columna. A 1440 px no
              se notaba; al ensanchar el contenedor a 110rem cada columna pasó a
              373 px y quedaron **dos cajas de 373 px conteniendo cinco
              caracteres**: `08:00` y `18:00`. El ancho de una caja es una promesa
              sobre lo que cabe dentro, y ésas prometían un párrafo.

              Van juntos en UNA celda, separados por la palabra «a» — que es
              exactamente como el sistema escribe un horario en todas partes:
              «08H00 A 14H30» en la matriz, en la orden de servicio y en la tabla.

              LA ETIQUETA VISIBLE ES UNA, «Horario», pero cada select conserva su
              nombre accesible por `aria-label`. Un lector de pantalla sigue
              anunciando «Hora de inicio» y «Hora de fin», y las pruebas los
              siguen encontrando por ese texto.
              ═══════════════════════════════════════════════════════════════════
            */}
            <div className="form-control w-full">
              <label
                className="label"
                htmlFor="horaInicio"
              >
                <span className="label-text font-medium">
                  Horario<span className="text-error ml-1">*</span>
                </span>
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="horaInicio"
                  aria-label="Hora de inicio"
                  aria-required="true"
                  aria-invalid={errorInicio ? true : undefined}
                  aria-describedby={errorHorario ? "horario-error" : undefined}
                  className={`select select-bordered w-full ${
                    errorInicio ? "select-error" : ""
                  }`}
                  value={values.horaInicio}
                  disabled={bloqueado || soloPersonal}
                  onChange={(e) => {
                    void setFieldValue("horaInicio", e.target.value);
                    onHorarioElegido(e.target.value, values.horaFin);
                  }}
                >
                  <option value="">Inicio…</option>
                  {horasSeleccionables().map((hora) => (
                    <option
                      key={hora}
                      value={hora}
                    >
                      {hora}
                    </option>
                  ))}
                </select>

                <span
                  aria-hidden="true"
                  className="text-sm text-base-content/70"
                >
                  a
                </span>

                <select
                  id="horaFin"
                  aria-label="Hora de fin"
                  aria-required="true"
                  aria-invalid={errorFin ? true : undefined}
                  aria-describedby={errorHorario ? "horario-error" : undefined}
                  className={`select select-bordered w-full ${
                    errorFin ? "select-error" : ""
                  }`}
                  value={values.horaFin}
                  disabled={bloqueado || soloPersonal}
                  onChange={(e) => {
                    void setFieldValue("horaFin", e.target.value);
                    onHorarioElegido(values.horaInicio, e.target.value);
                  }}
                >
                  <option value="">Fin…</option>
                  {horasSeleccionables().map((hora) => (
                    <option
                      key={hora}
                      value={hora}
                    >
                      {hora}
                    </option>
                  ))}
                </select>
              </div>

              {/*
                UN SOLO RENGLÓN DE ERROR PARA LOS DOS. Dos renglones apilados
                empujaban el resto de la fila hacia abajo y descuadraban la rejilla
                entera por un campo de cinco caracteres.

                NO VA DENTRO DE UN `<label>`, que es lo que había: un mensaje de error
                no etiqueta nada, y anidarlo bajo la etiqueta del horario lo convertía
                en parte del nombre accesible del campo. Lleva `id` para que los dos
                selectores lo citen y `role="alert"` para que se anuncie al aparecer.
                Es el mismo tratamiento que ya daban `CampoEnvoltura` y `PieDeError`.
              */}
              {errorHorario && (
                <div className="label">
                  <span
                    id="horario-error"
                    role="alert"
                    className="label-text-alt text-error"
                  >
                    {errorHorario}
                  </span>
                </div>
              )}

              {/*
                ═══════════════════════════════════════════════════════════════════
                LA DURACIÓN ES UN CAMPO CALCULADO, Y DESDE EL 2026-08-26 SE VE COMO TAL.

                Regla 5 de CLAUDE.md: los campos calculados van como
                `badge badge-ghost badge-sm`. `CamposCalculados` ya lo hace con la semana,
                el identificador y la fecha **en esta misma pantalla**; la duración se
                pintaba como texto atenuado suelto, y eran dos tratamientos para la misma
                clase de dato a dos palmos uno de otro.

                ─────────────────────────────────────────────────────────────────────
                Y DICE CUÁNDO EL OPERATIVO TERMINA AL DÍA SIGUIENTE. D-4.

                `cruzaMedianoche` existe en `horario.util.ts` desde el 06-AGO y **no lo
                usaba ninguna pantalla**. Quien capturaba `22:00 → 06:00` leía «Duración:
                8 h» y ninguna señal de que esas ocho horas caen en dos días.

                La cabecera de ese archivo dice por qué importa: «un defecto en el cruce
                de medianoche no produce un error visible, produce un funcionario asignado
                a dieciséis horas seguidas».

                ES INFORMACIÓN, NO VALIDACIÓN. El cruce **se admite** —lo admite el
                servidor y hay prueba que lo protege—, así que esto no invalida el envío
                ni pinta un error: acompaña a la duración y se lee al elegir la hora.
                ═══════════════════════════════════════════════════════════════════
              */}
              {duracion > 0 && (
                <span className="badge badge-ghost badge-sm mt-1">
                  {comoDuracion(duracion)}
                  {cruzaMedianoche(values.horaInicio, values.horaFin) &&
                    " · termina al día siguiente"}
                </span>
              )}
            </div>

            <SelectorZonalPunto
              zonales={catalogos?.zonales ?? []}
              zonalSeleccionada={values.zonalId === "" ? null : values.zonalId}
              onZonalChange={(zonalId) => {
                void setFieldValue("zonalId", zonalId ?? "");
                // Cambiar de zonal invalida el punto elegido: pertenecía a la anterior
                // y el servidor lo rechazaría por INV-07.
                void setFieldValue("punto", "");
                void setFieldValue("puntoLibre", "");
                onZonalElegida(zonalId);
              }}
              puntos={puntos}
              cargandoPuntos={cargandoPuntos}
              puntoSeleccionado={values.punto}
              onPuntoChange={(valor) => {
                void setFieldValue("punto", valor);
                if (valor !== OPCION_ADICIONALES) {
                  void setFieldValue("puntoLibre", "");
                }
              }}
              puntoLibre={values.puntoLibre}
              onPuntoLibreChange={(texto) =>
                void setFieldValue("puntoLibre", texto)
              }
              tiposControl={catalogos?.tiposControl ?? []}
              tipoSeleccionado={values.tipoControl}
              onTipoChange={(valor) => {
                void setFieldValue("tipoControl", valor);
                if (valor !== OPCION_ADICIONALES) {
                  void setFieldValue("tipoLibre", "");
                }
              }}
              tipoLibre={values.tipoLibre}
              onTipoLibreChange={(texto) =>
                void setFieldValue("tipoLibre", texto)
              }
              capturaLibrePunto={catalogos?.capturaLibrePunto ?? false}
              capturaLibreTipo={catalogos?.capturaLibreTipo ?? false}
              deshabilitado={bloqueado || soloPersonal}
              /*
               * Un error se muestra cuando el campo se tocó, y al enviar Formik marca
               * como tocados todos: es el momento en que hacen falta. Mismo criterio
               * que `horaInicio` y `horaFin`, unas líneas más arriba.
               */
              errores={{
                zonal: touched.zonalId ? errors.zonalId : undefined,
                punto: touched.punto ? errors.punto : undefined,
                puntoLibre: touched.puntoLibre ? errors.puntoLibre : undefined,
                tipoControl: touched.tipoControl
                  ? errors.tipoControl
                  : undefined,
                tipoLibre: touched.tipoLibre ? errors.tipoLibre : undefined,
              }}
            />

            {/*
              VAL-09. Era un `<select multiple>` de 6 rem hasta el 2026-08-07: los nombres
              largos se partían dentro de la caja y añadir la quinta institución exigía
              Ctrl+clic. La validación y el valor que sube a Formik no cambiaron: sigue
              siendo `institucionesIds: number[]`.

              A LA IZQUIERDA DEL PERSONAL DESDE EL 2026-08-27, por decisión del negocio.

              Es un cambio de orden en el DOM, que es lo que llena la rejilla. Rompe la
              lectura por orden de tarea que traía el reparto —cuándo, dónde, qué, quién,
              con qué apoyo— y la cambia por otra: primero con quién se cuenta y después
              a quién se convoca. Queda anotado porque no es una preferencia estética:
              quien mueva estos bloques otra vez tiene que mover también los tramos.
            */}
            <div className="sm:col-span-2">
              <SelectorTokens
                id="instituciones"
                etiqueta="Instituciones"
                obligatorio
                opciones={catalogos?.instituciones ?? []}
                seleccionadas={values.institucionesIds}
                onCambio={(ids) => void setFieldValue("institucionesIds", ids)}
                etiquetaCorta={siglaDeInstitucion}
                etiquetaLarga={nombreDeInstitucion}
                marcador="Escriba para buscar una institución…"
                deshabilitado={bloqueado || soloPersonal}
                error={
                  touched.institucionesIds && errors.institucionesIds
                    ? String(errors.institucionesIds)
                    : null
                }
              />
            </div>

            {/*
              ═══════════════════════════════════════════════════════════════════
              MEDIA FILA DESDE EL 2026-08-27, Y A LA DERECHA DE INSTITUCIONES.

              Ocupó la fila entera entre el 26 y el 27 de agosto. El motivo de
              entonces —«a media fila el motivo del servidor se partía en tres
              renglones»— **era cierto solo con tres columnas internas**: se midió
              a 1904 px y con dos columnas ocupa los mismos dos renglones que
              ocupaba a fila entera. Por eso el campo puede estrecharse, y por eso
              `SelectorPersonal` baja a dos columnas en el mismo cambio: si se
              quedara en tres, el defecto sí volvería.

              SU TRAMO NO ES EL MISMO QUE EL DE INSTITUCIONES, y por eso no basta
              con intercambiar los bloques. A `lg` son tres columnas: instituciones
              cabe junto al tipo de control —1 + 2— y el personal necesita la fila
              entera detrás. Con los dos a `col-span-2` quedaría una celda huérfana.

              NO MIRA `soloPersonal`: es lo único que ese modo deja abierto. Sigue
              mirando `bloqueado`, porque la ventana y el cuadro cerrado sí lo
              frenan —también al departamento que aporta—.
              ═══════════════════════════════════════════════════════════════════
            */}
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-2">
              <SelectorPersonal
                candidatos={candidatos}
                cargando={cargandoPersonal}
                agregadas={personalAgregado}
                onAgregar={onAgregarPersona}
                onRetirar={onRetirarPersona}
                deshabilitado={bloqueado}
                /*
                  LA MISMA CONDICIÓN QUE `validate`, y por eso se escribe igual: el
                  asterisco y el rechazo del envío tienen que decir lo mismo. Con dos
                  expresiones distintas, el día que una cambie el formulario marcaría como
                  obligatorio algo que deja pasar, o al revés.
                */
                obligatorio={!soloPersonal}
                /*
                  DOS ORÍGENES, UNA SOLA RANURA, Y MANDA EL DEL SERVIDOR. El rechazo de una
                  persona concreta —cupo, descanso, área— lo redacta el servidor y describe
                  algo que acaba de pasar; «asigne al menos una» es local y describe algo
                  que falta. Si coincidieran, el del servidor es el que hay que atender:
                  llegó después y explica por qué la lista no creció.

                  `FASE5` §7 pide para este caso «`alert alert-error` sobre el bloque», que
                  es exactamente lo que `avisoRechazo` pinta desde que existe.
                */
                avisoRechazo={
                  avisoPersonal ?? (faltaPersonal ? (errorPersonal ?? null) : null)
                }
                confirmacion={confirmacionPersonal}
              />
            </div>

            {/*
              LAS NOTAS AL FINAL, y a media fila y no entera: a 1528 px una línea de
              texto libre pasa de 190 caracteres, muy por encima de la medida en que se
              lee cómodo. A dos columnas son unos 95, que es lo que quiere un campo de
              coordinaciones y novedades.
            */}
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-2">
              <Field
                name="observaciones"
                component={TextAreaInput}
                label="Observaciones"
                placeholder="Coordinaciones, novedades o detalles del operativo"
                disabled={bloqueado || soloPersonal}
              />
            </div>
          </div>

          {/*
            EL RESUMEN A LA IZQUIERDA DE LOS BOTONES. D-11.

            Se pinta solo cuando hay algo que enviar: en el modo «solo personal» el
            botón de guardar no existe —el personal se guarda por su cuenta— y un
            resumen de envío junto a un formulario que no se envía es ruido.
          */}
          <div
            className={`flex flex-wrap items-center gap-3 ${
              soloPersonal ? "justify-end" : "justify-between"
            }`}
          >
            {!soloPersonal && <ResumenDeEnvio faltaPersonal={faltaPersonal} />}

            <div className="flex gap-2">
              {onCancelar && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={onCancelar}
                  disabled={guardando}
                >
                  Cancelar
                </button>
              )}
              {!soloPersonal && (
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={bloqueado || guardando}
                >
                  {guardando ? "Guardando…" : textoAccion}
                </button>
              )}
            </div>
          </div>

          <FocoAlPrimerError />
        </Form>
      );
    }}
  </Formik>
);

export default FormularioOperativo;
